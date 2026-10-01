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
