"""API 요청과 응답에 사용하는 데이터 스키마를 정의한다."""

import re
from datetime import date, datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel


def validate_transaction_date(value: str) -> str:
    """거래·배당 일자는 연도 4자리와 실제 달력 날짜만 허용한다."""
    if not re.fullmatch(r"[0-9]{4}([-/]?)[0-9]{2}\1[0-9]{2}", value):
        raise ValueError("연도는 4자리, 월과 일은 각각 2자리로 입력하세요.")
    digits = value.replace("-", "").replace("/", "")
    try:
        return date(int(digits[:4]), int(digits[4:6]), int(digits[6:])).isoformat()
    except ValueError:
        raise ValueError("유효한 날짜를 입력하세요.") from None


TransactionDate = Annotated[str, AfterValidator(validate_transaction_date)]


# 은행·증권
class BankCreate(BaseModel):
    """은행·증권 등록 요청에 사용하는 필드."""
    bncd: str
    bnnm: str
    useyn: str = "Y"


class BankResponse(BaseModel):
    """은행·증권 조회 응답에 포함되는 필드."""
    bninfr_no: str
    bncd: str
    bnnm: str
    useyn: str


# 국가
class NationCreate(BaseModel):
    """국가 등록 요청에 사용하는 필드."""
    ntncd: str
    ntnnm: str
    useyn: str


class NationResponse(BaseModel):
    """국가 조회 응답에 포함되는 필드."""
    ntninfo_no: str
    ntncd: str
    ntnnm: str
    useyn: str


# 주식
class StockCreate(BaseModel):
    """종목 등록 요청에 사용하는 필드."""
    ntncd: str
    stcktea: str
    stcknm: str
    alctn: str
    useyn: str


class StockUpdate(StockCreate):
    """종목 수정 요청에 사용하는 필드."""


class StockResponse(BaseModel):
    """종목 조회 응답에 포함되는 필드."""
    stckinfo_no: str
    ntncd: str
    stcktea: str
    stcknm: str
    alctn: str
    useyn: str


# 거래
class TradeCreate(BaseModel):
    """거래 내역 등록 요청에 사용하는 필드."""
    dlngymd: TransactionDate
    bncd: str
    stcktea: str
    dlngamt: str
    clsf: str
    byngyn: str
    stckcnt: str
    ntnnm: str


class TradeUpdate(TradeCreate):
    """거래 내역 수정 요청에 사용하는 필드."""
    trade_no: str


class TradeResponse(BaseModel):
    """거래 내역 조회 응답에 포함되는 필드."""
    trade_no: str
    dlngymd: str

    bncd: str
    bnnm: str

    stcktea: str
    stcknm: str

    dlngamt: str
    clsf: str
    byngyn: str
    stckcnt: str
    ntnnm: str


# 배당
class DividendCreate(BaseModel):
    """배당 내역 등록 요청에 사용하는 필드."""
    bncd: str
    stcktea: str
    dlngymd: TransactionDate
    dlngamt: str
    dvdnd: str
    filenm: str


class DividendResponse(BaseModel):
    """배당 내역 조회 응답에 포함되는 필드."""
    alctndlngdsctn_no: str

    bncd: str
    bnnm: str

    stcktea: str
    stcknm: str

    dlngymd: str
    dlngamt: str
    dvdnd: str

    filenm: str
    bnnm: str
    ntnnm: str


class DividendUpdate(BaseModel):
    """배당 내역 수정 요청에 사용하는 필드."""
    alctndlngdsctn_no: str

    bncd: str
    stcktea: str
    dlngymd: TransactionDate
    dlngamt: str = ""
    dvdnd: str = ""
    filenm: str = ""
    bnnm: str = ""
    ntnnm: str = ""


# 항목/상품 카테고리
class ItemCategoryCreate(BaseModel):
    """항목/상품 카테고리 등록 요청에 사용하는 필드."""
    cat_nm: str
    useyn: str = "Y"


class ItemCategoryUpdate(ItemCategoryCreate):
    """항목/상품 카테고리 수정 요청에 사용하는 필드."""


class ItemCategoryResponse(BaseModel):
    """항목/상품 카테고리 조회 응답에 포함되는 필드."""
    itemCat_no: str
    cat_cd: str
    cat_nm: str
    useyn: str
    regday: datetime | None = None


# 자산 입력 (사용자 기관별 입력)
class UserInstitutionInputCreate(BaseModel):
    """자산 입력 등록 요청에 사용하는 필드."""
    bninfr_no: str
    item_cat_no: str
    input_value: str
    base_date: date | None = None
    display_order: int = 0


class UserInstitutionInputUpdate(BaseModel):
    """자산 입력 수정 요청에 사용하는 필드."""
    bninfr_no: str
    item_cat_no: str
    input_value: str
    base_date: date | None = None
    display_order: int = 0


class UserInstitutionInputBatchItem(UserInstitutionInputCreate):
    """자산 입력 일괄 저장 항목."""
    input_no: str | None = None


class UserInstitutionInputResponse(BaseModel):
    """자산 입력 조회 응답에 포함되는 필드."""
    input_no: str
    bninfr_no: str
    bnnm: str
    item_cat_no: str
    category_name: str
    input_value: str
    base_date: date | None = None
    display_order: int
    regday: datetime | None = None
    mdfcnday: datetime | None = None
