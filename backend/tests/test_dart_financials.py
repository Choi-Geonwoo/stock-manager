"""OpenDART 배당·재무 조회 흐름을 검증한다."""

import json
import os
import unittest
from io import BytesIO
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse
from zipfile import ZipFile

from fastapi import HTTPException

from domains.market import dart_financials_service as dart_financials


class FakeResponse:
    """urlopen 응답의 읽기·컨텍스트 관리자 인터페이스를 제공한다."""

    def __init__(self, content):
        self.content = content

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return None

    def read(self):
        return self.content


def make_corp_code_archive():
    """삼성전자 테스트용 기업 코드 ZIP을 생성한다."""
    content = BytesIO()
    with ZipFile(content, "w") as archive:
        archive.writestr(
            "CORPCODE.xml",
            (
                "<result><list><corp_code>00126380</corp_code>"
                "<corp_name>테스트회사</corp_name><stock_code>005930</stock_code>"
                "</list></result>"
            ),
        )
    return content.getvalue()


class DartFinancialsTests(unittest.TestCase):
    """OpenDART 응답과 키·종목코드 오류 처리를 확인한다."""

    def setUp(self):
        dart_financials._load_corp_codes.cache_clear()

    def tearDown(self):
        dart_financials._load_corp_codes.cache_clear()

    def test_fetches_dividend_and_major_accounts_for_stock_code(self):
        requested_urls = []
        api_responses = {
            "alotMatter.json": [{"se": "현금배당", "thstrm": "1,000"}],
            "fnlttSinglAcnt.json": [{"account_nm": "매출액", "thstrm_amount": "100"}],
        }

        def fake_urlopen(request, timeout):
            self.assertEqual(timeout, 20)
            url = request.full_url
            requested_urls.append(url)
            if url.startswith(dart_financials.OPEN_DART_CORP_CODE_URL):
                return FakeResponse(make_corp_code_archive())

            endpoint = urlparse(url).path.rsplit("/", 1)[-1]
            return FakeResponse(
                json.dumps(
                    {"status": "000", "list": api_responses[endpoint]}
                ).encode("utf-8")
            )

        with (
            patch.dict(os.environ, {"API_KEY_OPEN_DART": "test-key"}),
            patch("domains.market.dart_financials_service.urlopen", side_effect=fake_urlopen),
        ):
            result = dart_financials.fetch_dart_financials("005930.KS", 2025, "11011")

        self.assertEqual(result["company"]["corp_code"], "00126380")
        self.assertEqual(result["dividends"], api_responses["alotMatter.json"])
        self.assertEqual(result["financials"], api_responses["fnlttSinglAcnt.json"])
        for url in requested_urls[1:]:
            params = parse_qs(urlparse(url).query)
            self.assertEqual(params["corp_code"], ["00126380"])
            self.assertEqual(params["bsns_year"], ["2025"])
            self.assertEqual(params["reprt_code"], ["11011"])

    def test_missing_api_key_returns_configuration_error(self):
        with (
            patch.dict(os.environ, {"API_KEY_OPEN_DART": ""}),
            patch("domains.market.dart_financials_service.urlopen") as urlopen_mock,
        ):
            with self.assertRaises(HTTPException) as raised:
                dart_financials.fetch_dart_financials("005930", 2025, "11011")

        self.assertEqual(raised.exception.status_code, 503)
        urlopen_mock.assert_not_called()

    def test_non_korean_ticker_is_rejected_before_external_request(self):
        with (
            patch.dict(os.environ, {"API_KEY_OPEN_DART": "test-key"}),
            patch("domains.market.dart_financials_service.urlopen") as urlopen_mock,
        ):
            with self.assertRaises(HTTPException) as raised:
                dart_financials.fetch_dart_financials("AAPL", 2025, "11011")

        self.assertEqual(raised.exception.status_code, 422)
        urlopen_mock.assert_not_called()

    def test_no_data_response_returns_an_empty_list(self):
        with patch(
            "domains.market.dart_financials_service._read_url",
            return_value=json.dumps(
                {"status": "013", "message": "조회된 데이타가 없습니다."}
            ).encode("utf-8"),
        ):
            result = dart_financials._fetch_json(
                "alotMatter.json",
                {"corp_code": "00126380", "bsns_year": "2025", "reprt_code": "11011"},
                "test-key",
            )

        self.assertEqual(result, [])


if __name__ == "__main__":
    unittest.main()
