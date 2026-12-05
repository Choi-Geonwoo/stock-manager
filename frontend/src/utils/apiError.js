/**
 * Axios와 백엔드 응답의 오류 메시지를 공통 형식으로 추출한다.
 */

export function getApiErrorMessage(error, fallback = "요청 처리 중 오류가 발생했습니다.") {
  return (
    error?.response?.data?.message
    || error?.response?.data?.detail
    || error?.message
    || fallback
  );
}

export function getApiErrorStatus(error) {
  return error?.response?.status ?? null;
}
