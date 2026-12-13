/**
 * 공통 값 정규화와 날짜·통화 표시 기능을 제공한다.
 */

const currencyConfigs = [
    {
        code: "KRW",
        locale: "ko-KR",
        symbol: "₩",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
        aliases: ["한국", "대한민국", "korea", "southkorea", "korearepublicof", "republicofkorea", "rok", "kr", "kor", "krw", "₩", "원"],
    },
    {
        code: "USD",
        locale: "en-US",
        symbol: "$",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
        aliases: ["미국", "unitedstates", "unitedstatesofamerica", "america", "us", "usa", "usd", "$", "달러"],
    },
    {
        code: "JPY",
        locale: "ja-JP",
        symbol: "¥",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
        aliases: ["일본", "japan", "jp", "jpn", "jpy", "¥", "엔"],
    },
    {
        code: "EUR",
        locale: "de-DE",
        symbol: "€",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
        aliases: ["유럽", "europe", "eurozone", "eu", "eur", "€", "유로"],
    },
    {
        code: "GBP",
        locale: "en-GB",
        symbol: "£",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
        aliases: ["영국", "unitedkingdom", "greatbritain", "britain", "uk", "gb", "gbr", "gbp", "£", "파운드"],
    },
];

const normalizeCurrencyKey = (value) =>
    String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9가-힣₩$¥€£]/g, "");

const getCurrencyConfig = (nation) => {
    const normalized = normalizeCurrencyKey(nation);
    return currencyConfigs.find((config) =>
        config.aliases.some((alias) => normalizeCurrencyKey(alias) === normalized)
    );
};

/** 국가명 또는 국가 코드에 해당하는 통화 코드를 반환한다. */
export function getCurrencyCodeByNation(nation) {
    return getCurrencyConfig(nation)?.code ?? null;
}

/** 저장된 시각을 원본 시간대 기준으로 초까지 표시한다. */
export function formatRecordedAt(value) {
    return value ? String(value).replace("T", " ").slice(0, 19) : "미조회";
}

export const formatCurrency = (value, nation) => {
    const amount = Number(value || 0);
    const config = getCurrencyConfig(nation);

    if (!config) return amount.toLocaleString();

    return new Intl.NumberFormat(config.locale, {
        style: "currency",
        currency: config.code,
        minimumFractionDigits: config.minimumFractionDigits,
        maximumFractionDigits: config.maximumFractionDigits,
    }).format(amount);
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

/**
 * 환율을 적용하여 KRW 통화로 포맷한다.
 * nation이 한국이면 그대로 KRW로 표시하고,
 * 해외 국가이면 amount에 exchangeRate를 곱한 후 KRW로 표시한다.
 */
export const formatCurrencyToKRW = (value, nation, exchangeRate = 1) => {
  const amount = Number(value || 0);
  const isKorean = getCurrencyCodeByNation(nation) === "KRW";
  const krwAmount = isKorean ? amount : amount * Number(exchangeRate || 1);

  return new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 0,
  }).format(krwAmount);
};

/** 국가 코드에 해당하는 통화 기호를 반환한다. */
export function getCurrencySymbol(countryName = "") {
  return getCurrencyConfig(countryName)?.symbol ?? "₩";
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
