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

CREATE_STOCK_PRICE_SCHEDULE = """
CREATE TABLE IF NOT EXISTS stock_price_schedule (
    schedule_id SMALLINT PRIMARY KEY CHECK (schedule_id = 1),
    run_time TEXT NOT NULL DEFAULT '',
    last_run_date DATE,
    interval_seconds INTEGER,
    last_run_at TIMESTAMP,
    repeat BOOLEAN NOT NULL DEFAULT TRUE,
    schedule_type TEXT,
    interval_hours INTEGER,
    run_hour INTEGER,
    run_minute INTEGER
)
"""

MIGRATE_STOCK_PRICE_SCHEDULE = """
ALTER TABLE stock_price_schedule
    ADD COLUMN IF NOT EXISTS interval_seconds INTEGER,
    ADD COLUMN IF NOT EXISTS last_run_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS repeat BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS schedule_type TEXT,
    ADD COLUMN IF NOT EXISTS interval_hours INTEGER,
    ADD COLUMN IF NOT EXISTS run_hour INTEGER,
    ADD COLUMN IF NOT EXISTS run_minute INTEGER
"""

SELECT_STOCK_PRICE_SCHEDULE = """
SELECT interval_seconds, repeat, schedule_type, interval_hours, run_hour, run_minute
FROM stock_price_schedule
WHERE schedule_id = 1
"""

UPSERT_STOCK_PRICE_SCHEDULE = """
INSERT INTO stock_price_schedule (
    schedule_id, run_time, last_run_date, interval_seconds, last_run_at,
    repeat, schedule_type, interval_hours, run_hour, run_minute
)
VALUES (1, '', NULL, %s, %s, TRUE, %s, %s, %s, %s)
ON CONFLICT (schedule_id)
DO UPDATE SET interval_seconds = EXCLUDED.interval_seconds,
    last_run_at = EXCLUDED.last_run_at,
    last_run_date = NULL,
    repeat = TRUE,
    schedule_type = EXCLUDED.schedule_type,
    interval_hours = EXCLUDED.interval_hours,
    run_hour = EXCLUDED.run_hour,
    run_minute = EXCLUDED.run_minute
"""

DELETE_STOCK_PRICE_SCHEDULE = """
DELETE FROM stock_price_schedule
WHERE schedule_id = 1
"""

CLAIM_STOCK_PRICE_SCHEDULE_RUN = """
UPDATE stock_price_schedule
SET last_run_at = %s
WHERE schedule_id = 1
    AND schedule_type = %s
    AND (last_run_at IS NULL OR last_run_at < %s)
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
