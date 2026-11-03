"""외부 시세 API에서 현재가와 전일 종가를 조회한다."""

import json
import urllib.parse
import urllib.request


def fetch_stock_quote(ticker: str, nation_code: str):
    """Yahoo Finance chart API에서 최근 가격과 전일 종가를 조회합니다."""
    ticker = ticker.strip().upper()
    is_korean = nation_code.strip().upper() in {"KR", "KOR", "한국", "대한민국"}
    symbols = [f"{ticker}.KS", f"{ticker}.KQ", ticker] if is_korean else [ticker]
    last_error = "시세를 찾을 수 없습니다."

    for symbol in symbols:
        try:
            query = urllib.parse.urlencode({"range": "5d", "interval": "1d"})
            url = (
                "https://query1.finance.yahoo.com/v8/finance/chart/"
                f"{urllib.parse.quote(symbol)}?{query}"
            )
            request = urllib.request.Request(
                url,
                headers={"User-Agent": "stock-manager/1.0"},
            )
            with urllib.request.urlopen(request, timeout=10) as response:
                payload = json.loads(response.read().decode("utf-8"))

            chart = payload.get("chart", {})
            result = (chart.get("result") or [None])[0]
            if not result:
                last_error = (chart.get("error") or {}).get("description", last_error)
                continue

            meta = result.get("meta", {})
            price = meta.get("regularMarketPrice")
            previous_close = meta.get("previousClose")
            closes = (result.get("indicators", {}).get("quote") or [{}])[0].get("close", [])
            closes = [value for value in closes if value is not None]
            if price is None:
                price = closes[-1] if closes else None
            if previous_close is None and len(closes) > 1:
                previous_close = closes[-2]

            if price is not None:
                return {
                    "price": float(price),
                    "previous_close": float(previous_close) if previous_close is not None else None,
                    "currency": meta.get("currency") or ("KRW" if is_korean else "USD"),
                    "symbol": symbol,
                }, None
        except Exception as error:
            last_error = str(error)

    return None, last_error
