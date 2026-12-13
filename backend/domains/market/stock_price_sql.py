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
    schedule_id INTEGER PRIMARY KEY,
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
    ADD COLUMN IF NOT EXISTS run_minute INTEGER,
    ADD COLUMN IF NOT EXISTS enabled BOOLEAN NOT NULL DEFAULT TRUE,
    DROP CONSTRAINT IF EXISTS stock_price_schedule_schedule_id_check;

-- 기존 단일 설정 API가 사용하는 1번은 예약한다.
CREATE SEQUENCE IF NOT EXISTS stock_price_schedule_id_seq START WITH 2;
ALTER TABLE stock_price_schedule ALTER COLUMN schedule_id
    SET DEFAULT nextval('stock_price_schedule_id_seq');
CREATE UNIQUE INDEX IF NOT EXISTS stock_price_schedule_unique_time
    ON stock_price_schedule (schedule_type, COALESCE(interval_hours, run_hour), run_minute)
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
    enabled = TRUE,
    last_run_date = NULL,
    repeat = TRUE,
    schedule_type = EXCLUDED.schedule_type,
    interval_hours = EXCLUDED.interval_hours,
    run_hour = EXCLUDED.run_hour,
    run_minute = EXCLUDED.run_minute
"""

SCHEDULE_COLUMNS = "schedule_id, schedule_type, interval_hours, run_hour, run_minute, enabled, last_run_at"

LIST_STOCK_PRICE_SCHEDULES = f"""
SELECT {SCHEDULE_COLUMNS}
FROM stock_price_schedule
WHERE schedule_type IS NOT NULL
ORDER BY schedule_id
"""

INSERT_STOCK_PRICE_SCHEDULE = f"""
INSERT INTO stock_price_schedule
    (run_time, schedule_type, interval_hours, interval_seconds, run_hour, run_minute, enabled)
VALUES ('', %s, %s, %s, %s, %s, %s)
RETURNING {SCHEDULE_COLUMNS}
"""

UPDATE_STOCK_PRICE_SCHEDULE = f"""
UPDATE stock_price_schedule
SET schedule_type = %s, interval_hours = %s, interval_seconds = %s,
    run_hour = %s, run_minute = %s, enabled = %s
WHERE schedule_id = %s
RETURNING {SCHEDULE_COLUMNS}
"""

DELETE_STOCK_PRICE_SCHEDULE = """
DELETE FROM stock_price_schedule WHERE schedule_id = %s
"""

CLAIM_STOCK_PRICE_SCHEDULE_RUN = """
UPDATE stock_price_schedule
SET last_run_at = %(slot)s
WHERE enabled AND schedule_id = ANY(%(ids)s)
    AND run_minute = %(minute)s
    AND ((schedule_type = 'DAILY' AND run_hour = %(hour)s)
        OR (schedule_type = 'HOURLY_INTERVAL' AND MOD(%(hour)s, NULLIF(interval_hours, 0)) = 0))
    AND (last_run_at IS NULL OR last_run_at < %(slot)s)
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
