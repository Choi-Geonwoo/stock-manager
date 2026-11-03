"""날짜 문자열과 식별 키 변환 기능을 제공한다."""

from datetime import datetime

class DateTimeUtil:
    """날짜 문자열과 고유 키 생성을 위한 정적 유틸리티."""

    @staticmethod
    def datetime_to_str(dt: datetime, fmt: str = "%Y%m%d_%H%M%S_%f") -> str:
        """datetime 값을 지정한 형식의 문자열로 변환한다."""
        return dt.strftime(fmt)

    @classmethod
    def generate_custom_key(cls) -> str:
        """현재 시각을 기반으로 고유 식별자 문자열을 생성한다."""
        return cls.datetime_to_str(datetime.now())