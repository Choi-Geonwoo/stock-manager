"""주가 기능에서 사용하는 SQL 문장을 정의한다."""

CREATE_STOCK_MARKET_PRICE = """
CREATE TABLE IF NOT EXISTS stock_market_price (
    stock_market_price_no TEXT PRIMARY KEY,
    ntncd TEXT NOT NULL,
    stcktea TEXT NOT NULL,
    price NUMERIC(20, 6) NOT NULL,
    previous_close NUMERIC(20, 6),
    currency TEXT NOT NULL,
    fetched_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)
"""

INSERT_STOCK_MARKET_PRICE = """
INSERT INTO stock_market_price
(stock_market_price_no, ntncd, stcktea, price, previous_close, currency, fetched_at)
VALUES (%s, %s, %s, %s, %s, %s, %s)
"""

SELECT_STOCK_MARKET_PRICES = """
SELECT
        p.stock_market_price_no,
        n.ntnnm,
        p.fetched_at,
        s.stcknm,
        p.price,
        p.previous_close,
        p.currency
FROM stock_market_price p
JOIN stckinfo s
    ON p.ntncd = s.ntncd
    AND p.stcktea = s.stcktea
LEFT JOIN ntninfo n
    ON s.ntncd = n.ntncd
WHERE s.delyn = 'N'
    AND s.useyn = 'Y'
    AND p.fetched_at >= COALESCE(NULLIF(%s, '')::date, '0001-01-01'::date)
    AND p.fetched_at < COALESCE(
        NULLIF(%s, '')::date + interval '1 day',
        'infinity'::timestamp
    )
    AND (%s = '' OR s.ntncd = %s)
    AND (%s = '' OR s.stcknm ILIKE '%%' || %s || '%%')
ORDER BY p.fetched_at DESC, s.stcknm
LIMIT %s
OFFSET %s
"""

COUNT_STOCK_MARKET_PRICES = """
SELECT COUNT(*)
FROM stock_market_price p
JOIN stckinfo s
    ON p.ntncd = s.ntncd
    AND p.stcktea = s.stcktea
WHERE s.delyn = 'N'
    AND s.useyn = 'Y'
    AND p.fetched_at >= COALESCE(NULLIF(%s, '')::date, '0001-01-01'::date)
    AND p.fetched_at < COALESCE(
        NULLIF(%s, '')::date + interval '1 day',
        'infinity'::timestamp
    )
    AND (%s = '' OR s.ntncd = %s)
    AND (%s = '' OR s.stcknm ILIKE '%%' || %s || '%%')
"""

SELECT_STOCKS_FOR_PRICE_SYNC = """
SELECT ntncd, stcktea
FROM stckinfo
WHERE delyn = 'N'
    AND useyn = 'Y'
ORDER BY stcktea
"""

CREATE_EXCHANGE_RATE = """
CREATE TABLE IF NOT EXISTS exchange_rate (
    exchange_rate_no TEXT PRIMARY KEY,
    base_currency TEXT NOT NULL,
    target_currency TEXT NOT NULL,
    rate NUMERIC(20, 8) NOT NULL,
    fetched_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)
"""

INSERT_EXCHANGE_RATE = """
INSERT INTO exchange_rate
(exchange_rate_no, base_currency, target_currency, rate, fetched_at)
VALUES (%s, %s, %s, %s, %s)
"""

SELECT_LATEST_EXCHANGE_RATE = """
SELECT rate, fetched_at
FROM exchange_rate
WHERE base_currency = %s
    AND target_currency = %s
ORDER BY fetched_at DESC
LIMIT 1
"""

SELECT_EXCHANGE_RATE_HISTORY = """
SELECT exchange_rate_no, base_currency, target_currency, rate, fetched_at
FROM exchange_rate
WHERE base_currency = %s
    AND target_currency = %s
    AND fetched_at >= COALESCE(NULLIF(%s, '')::date, '0001-01-01'::date)
    AND fetched_at < COALESCE(
        NULLIF(%s, '')::date + interval '1 day',
        'infinity'::timestamp
    )
ORDER BY fetched_at DESC
LIMIT %s
OFFSET %s
"""

COUNT_EXCHANGE_RATE_HISTORY = """
SELECT COUNT(*)
FROM exchange_rate
WHERE base_currency = %s
    AND target_currency = %s
    AND fetched_at >= COALESCE(NULLIF(%s, '')::date, '0001-01-01'::date)
    AND fetched_at < COALESCE(
        NULLIF(%s, '')::date + interval '1 day',
        'infinity'::timestamp
    )
"""
