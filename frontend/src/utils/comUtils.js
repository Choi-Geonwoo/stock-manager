/**
 * 공통 값 정규화와 날짜·통화 표시 기능을 제공한다.
 */

export const formatCurrency = (value, nation) => {
    const amount = Number(value || 0);
  const normalizedNation = String(nation || "").replace(/\s+/g, "").toUpperCase();

  switch (normalizedNation) {
    case "한국":
    case "KR":
    case "KOR":
            return new Intl.NumberFormat("ko-KR", {
                style: "currency",
                currency: "KRW",
                maximumFractionDigits: 0,
            }).format(amount);

        case "미국":
        case "US":
        case "USA":
            return new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                minimumFractionDigits: 0, // 정수면 소수점 표시 안 함
                maximumFractionDigits: 2, // 소수점 있으면 최대 2자리
            }).format(amount);

        case "일본":
        case "JP":
            return new Intl.NumberFormat("ja-JP", {
                style: "currency",
                currency: "JPY",
                maximumFractionDigits: 0,
            }).format(amount);

        case "유럽":
        case "EU":
            return new Intl.NumberFormat("de-DE", {
                style: "currency",
                currency: "EUR",
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
            }).format(amount);

        default:
            return amount.toLocaleString();
    }
};



/** 공통 값을 화면 표시 형식으로 변환한다. */
export function normalizeList(responseData) {
  if (Array.isArray(responseData)) {
    return responseData;
  }

  if (Array.isArray(responseData?.data)) {
    return responseData.data;
  }

  return [];
}

/** 공통 값을 화면 표시 형식으로 변환한다. */
export function formatCurrency_old(value) {
  return Number(value || 0).toLocaleString();
}

/**
 * 환율을 적용하여 KRW 통화로 포맷한다.
 * nation이 한국이면 그대로 KRW로 표시하고,
 * 해외 국가이면 amount에 exchangeRate를 곱한 후 KRW로 표시한다.
 */
export const formatCurrencyToKRW = (value, nation, exchangeRate = 1) => {
  const amount = Number(value || 0);
  const normalizedNation = String(nation || "").replace(/\s+/g, "").toUpperCase();

  const isKorean = normalizedNation === "한국" || normalizedNation === "KR" || normalizedNation === "KOR";
  const krwAmount = isKorean ? amount : amount * Number(exchangeRate || 1);

  return new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 0,
  }).format(krwAmount);
};

/** 국가 코드에 해당하는 통화 기호를 반환한다. */
export function getCurrencySymbol(countryName = "") {
  const normalized = String(countryName).replace(/\s+/g, "").toLowerCase();

  if (
    normalized.includes("미국") ||
    normalized.includes("usa") ||
    normalized.includes("us")
  ) {
    return "$";
  }

  if (
    normalized.includes("한국") ||
    normalized.includes("korea") ||
    normalized.includes("kr")
  ) {
    return "₩";
  }

  if (
    normalized.includes("일본") ||
    normalized.includes("japan") ||
    normalized.includes("jp")
  ) {
    return "¥";
  }

  if (
    normalized.includes("영국") ||
    normalized.includes("uk") ||
    normalized.includes("britain")
  ) {
    return "£";
  }

  if (
    normalized.includes("유럽") ||
    normalized.includes("euro") ||
    normalized.includes("eu")
  ) {
    return "€";
  }

  return "₩";
}

/** 날짜에서 연월 키를 생성한다. */
export function getMonthKey(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

/** 배당 날짜에서 월 집계 키를 생성한다. */
export function getDividendMonthKey(value = "") {
  const digits = String(value).replace(/[^0-9]/g, "");

  if (digits.length >= 6) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}`;
  }

  return "";
}

/** 공통 값을 화면 표시 형식으로 변환한다. */
export function formatDate(value) {
  const digits = String(value || "").replace(/[^0-9]/g, "");

  if (digits.length !== 8) {
    return value || "";
  }

  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
}

/** 브라우저 로컬 날짜를 입력 형식 문자열로 반환한다. */
export function getTodayDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
