"""OpenDART 정기보고서의 배당·주요 재무정보를 조회한다."""

import json
import os
import re
import xml.etree.ElementTree as ET
from datetime import datetime
from functools import lru_cache
from io import BytesIO
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zipfile import BadZipFile, ZipFile

from fastapi import HTTPException

OPEN_DART_API_URL = "https://opendart.fss.or.kr/api"
OPEN_DART_CORP_CODE_URL = f"{OPEN_DART_API_URL}/corpCode.xml"
REPORT_CODES = {"11011", "11012", "11013", "11014"}


def _api_key() -> str:
    """백엔드 환경변수에서 OpenDART 인증키를 읽는다."""
    api_key = os.getenv("API_KEY_OPEN_DART", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="OpenDART 인증키가 설정되지 않았습니다. API_KEY_OPEN_DART를 확인하세요.",
        )
    return api_key


def _raise_dart_error(payload: dict) -> None:
    """OpenDART 응답 코드를 HTTP 오류로 변환한다."""
    status = str(payload.get("status", ""))
    message = payload.get("message") or "OpenDART 요청을 처리하지 못했습니다."
    if status == "013":
        return
    if status == "020":
        raise HTTPException(status_code=429, detail="OpenDART API 호출 한도를 초과했습니다.")
    if status in {"010", "011", "012"}:
        raise HTTPException(status_code=503, detail="OpenDART 인증키를 확인하세요.")
    if status == "800":
        raise HTTPException(status_code=503, detail="OpenDART 서비스가 일시 중지되었습니다.")
    raise HTTPException(status_code=502, detail=f"OpenDART 응답 오류 ({status}): {message}")


def _read_url(url: str) -> bytes:
    """외부 OpenDART 요청을 실행하고 오류에서 URL·인증키를 감춘다."""
    request = Request(url, headers={"User-Agent": "stock-manager/1.0"})
    try:
        with urlopen(request, timeout=20) as response:
            return response.read()
    except HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"OpenDART 요청에 실패했습니다 (HTTP {error.code}).",
        ) from error
    except URLError as error:
        raise HTTPException(status_code=502, detail="OpenDART 서버에 연결할 수 없습니다.") from error


def _parse_corp_code_archive(content: bytes) -> dict[str, dict[str, str]]:
    """OpenDART 기업 고유번호 ZIP에서 상장 종목코드 매핑을 생성한다."""
    try:
        with ZipFile(BytesIO(content)) as archive:
            xml_name = next(
                (name for name in archive.namelist() if name.lower().endswith(".xml")),
                None,
            )
            if not xml_name:
                raise HTTPException(status_code=502, detail="OpenDART 기업 코드 파일이 비어 있습니다.")
            root = ET.fromstring(archive.read(xml_name))
    except BadZipFile as error:
        try:
            payload = json.loads(content)
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise HTTPException(
                status_code=502,
                detail="OpenDART 기업 코드 응답 형식이 올바르지 않습니다.",
            ) from error
        _raise_dart_error(payload)
        raise HTTPException(
            status_code=502,
            detail="OpenDART 기업 코드 응답 형식이 올바르지 않습니다.",
        ) from error
    except ET.ParseError as error:
        raise HTTPException(
            status_code=502,
            detail="OpenDART 기업 코드 XML을 읽을 수 없습니다.",
        ) from error

    companies: dict[str, dict[str, str]] = {}
    for company in root.findall("list"):
        stock_code = (company.findtext("stock_code") or "").strip()
        corp_code = (company.findtext("corp_code") or "").strip()
        corp_name = (company.findtext("corp_name") or "").strip()
        if re.fullmatch(r"\d{6}", stock_code) and corp_code:
            companies.setdefault(
                stock_code,
                {"corp_code": corp_code, "corp_name": corp_name},
            )
    return companies


@lru_cache(maxsize=1)
def _load_corp_codes() -> dict[str, dict[str, str]]:
    """기업 코드 목록을 프로세스 메모리에 캐시한다."""
    api_key = _api_key()
    url = f"{OPEN_DART_CORP_CODE_URL}?{urlencode({'crtfc_key': api_key})}"
    return _parse_corp_code_archive(_read_url(url))


def _normalize_stock_code(stock_code: str) -> str:
    """국내 티커의 거래소 접미사를 제거하고 6자리 형식인지 검증한다."""
    normalized = re.sub(r"\.(KS|KQ)$", "", stock_code.strip().upper())
    if not re.fullmatch(r"\d{6}", normalized):
        raise HTTPException(
            status_code=422,
            detail="OpenDART 조회에는 6자리 국내 종목코드가 필요합니다.",
        )
    return normalized


def _fetch_json(endpoint: str, params: dict[str, str], api_key: str) -> list[dict]:
    """OpenDART JSON API를 호출해 목록 데이터를 반환한다."""
    request_params = {"crtfc_key": api_key, **params}
    url = f"{OPEN_DART_API_URL}/{endpoint}?{urlencode(request_params)}"
    content = _read_url(url)
    try:
        payload = json.loads(content)
    except (json.JSONDecodeError, UnicodeDecodeError) as error:
        raise HTTPException(
            status_code=502,
            detail="OpenDART 응답을 JSON으로 읽을 수 없습니다.",
        ) from error

    if not isinstance(payload, dict):
        raise HTTPException(status_code=502, detail="OpenDART 응답 형식이 올바르지 않습니다.")
    if payload.get("status") != "000":
        _raise_dart_error(payload)
        return []

    rows = payload.get("list", [])
    if not isinstance(rows, list):
        raise HTTPException(status_code=502, detail="OpenDART 목록 응답 형식이 올바르지 않습니다.")
    return rows


def fetch_dart_financials(stock_code: str, year: int, report_code: str) -> dict:
    """종목코드로 OpenDART 배당·주요 재무정보를 함께 조회한다."""
    api_key = _api_key()
    normalized_stock_code = _normalize_stock_code(stock_code)
    company = _load_corp_codes().get(normalized_stock_code)
    if not company:
        raise HTTPException(
            status_code=404,
            detail=f"OpenDART에서 종목코드 {normalized_stock_code}에 해당하는 회사를 찾을 수 없습니다.",
        )

    params = {
        "corp_code": company["corp_code"],
        "bsns_year": str(year),
        "reprt_code": report_code,
    }
    dividends = _fetch_json("alotMatter.json", params, api_key)
    financials = _fetch_json("fnlttSinglAcnt.json", params, api_key)
    return {
        "company": {
            "stock_code": normalized_stock_code,
            "corp_code": company["corp_code"],
            "corp_name": company["corp_name"],
        },
        "year": year,
        "reprt_code": report_code,
        "dividends": dividends,
        "financials": financials,
    }


def get_dart_financials(
    stock_code: str,
    year: int | None = None,
    reprt_code: str = "11011",
):
    """보고서 기준으로 배당 및 주요 재무 계정을 조회한다."""
    active_year = year or datetime.now().year - 1
    if not 2015 <= active_year <= datetime.now().year:
        raise HTTPException(status_code=422, detail="사업연도는 2015년부터 현재 연도까지 조회할 수 있습니다.")
    if reprt_code not in REPORT_CODES:
        raise HTTPException(status_code=422, detail="지원하지 않는 보고서 코드입니다.")
    return fetch_dart_financials(stock_code, active_year, reprt_code)
