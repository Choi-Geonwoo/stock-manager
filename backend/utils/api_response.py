"""API 성공·오류 응답의 공통 형식을 제공한다."""


def success(message: str, **extra):
    """성공 응답을 공통 필드로 생성한다."""
    return {"result": "success", "message": message, **extra}


def error(message: str, **extra):
    """오류 응답을 공통 필드로 생성한다."""
    return {"result": "error", "message": message, **extra}
