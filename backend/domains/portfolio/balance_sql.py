"""잔고 기능에서 사용하는 SQL 문장을 정의한다."""

SELECT_BALANCE = """
WITH trades AS (
    SELECT stcktea, bncd, byngyn, stckcnt, dlngamt,
        SUM(CASE WHEN byngyn = 'Y' THEN stckcnt
                 WHEN byngyn = 'N' THEN -stckcnt ELSE 0 END)
            OVER (PARTITION BY stcktea, bncd) AS account_balance,
        COALESCE(SUM(stckcnt) FILTER (WHERE byngyn = 'Y' AND stckcnt > 0)
            OVER (
                PARTITION BY stcktea, bncd
                ORDER BY dlngymd DESC NULLS LAST, regday DESC NULLS LAST,
                    stckdlngdsctn_no DESC
                ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
            ), 0) AS newer_buys
    FROM stckdlngdsctn
    WHERE delyn = 'N'
), remaining_lots AS (
    SELECT *,
        CASE WHEN byngyn = 'Y' AND stckcnt > 0
            THEN GREATEST(LEAST(account_balance - newer_buys, stckcnt), 0)
            ELSE 0 END AS remaining
    FROM trades
), holdings AS (
    SELECT stcktea,
        COALESCE(SUM(stckcnt) FILTER (WHERE byngyn = 'Y'), 0) AS buy_cnt,
        COALESCE(SUM(stckcnt) FILTER (WHERE byngyn = 'N'), 0) AS sell_cnt,
        COALESCE(SUM(stckcnt) FILTER (WHERE byngyn = 'Y'), 0)
            - COALESCE(SUM(stckcnt) FILTER (WHERE byngyn = 'N'), 0) AS balance,
        SUM(remaining) AS priced_quantity,
        SUM(remaining * dlngamt::numeric / NULLIF(stckcnt, 0))
            FILTER (WHERE remaining > 0) AS cost_basis,
        COUNT(*) FILTER (WHERE remaining > 0 AND (dlngamt IS NULL OR dlngamt < 0))
            AS missing_costs
    FROM remaining_lots
    GROUP BY stcktea
), deficits AS (
    SELECT t.stcktea,
        json_agg(json_build_object(
            'bank', COALESCE(b.bnnm, t.bncd, '기관 미상'),
            'quantity', -t.account_balance
        ) ORDER BY t.bncd) AS account_deficits
    FROM (
        SELECT DISTINCT stcktea, bncd, account_balance
        FROM trades
        WHERE account_balance < 0
    ) t
    LEFT JOIN bninfr b ON b.bncd = t.bncd AND b.delyn = 'N'
    GROUP BY t.stcktea
), dividends AS (
    SELECT stcktea, ROUND(AVG(dlngamt), 2) AS avg_dlngamt,
        SUM(dlngamt) AS sum_dlngamt
    FROM alctndlngdsctn
    WHERE delyn = 'N'
    GROUP BY stcktea
)
SELECT n.ntnnm, s.ntncd, s.stcktea, s.stcknm,
    h.buy_cnt, h.sell_cnt, h.balance, x.account_deficits,
    p.price AS current_price, p.currency, p.fetched_at AS price_fetched_at,
    CASE WHEN h.priced_quantity = h.balance AND h.missing_costs = 0
        THEN h.cost_basis END AS cost_basis,
    h.balance * p.price AS market_value,
    CASE WHEN p.currency = 'KRW' THEN h.balance * p.price
        ELSE h.balance * p.price * fx.rate END AS market_value_krw,
    fx.fetched_at AS exchange_rate_fetched_at,
    COALESCE(d.avg_dlngamt, 0) AS avg_dlngamt,
    COALESCE(d.sum_dlngamt, 0) AS sum_dlngamt
FROM holdings h
JOIN stckinfo s ON s.stcktea = h.stcktea AND s.delyn = 'N'
LEFT JOIN ntninfo n ON n.ntncd = s.ntncd
LEFT JOIN dividends d ON d.stcktea = h.stcktea
LEFT JOIN deficits x ON x.stcktea = h.stcktea
LEFT JOIN LATERAL (
    SELECT price, currency, fetched_at
    FROM stock_market_price
    WHERE ntncd = s.ntncd AND stcktea = s.stcktea
    ORDER BY fetched_at DESC, stock_market_price_no DESC
    LIMIT 1
) p ON TRUE
LEFT JOIN LATERAL (
    SELECT rate, fetched_at
    FROM exchange_rate
    WHERE base_currency = p.currency AND p.currency <> 'KRW'
        AND target_currency = 'KRW' AND rate > 0
    ORDER BY fetched_at DESC, exchange_rate_no DESC
    LIMIT 1
) fx ON TRUE
WHERE h.balance > 0
ORDER BY CASE WHEN n.ntnnm = '미국' THEN 1 END, n.ntnnm, s.stcknm, s.stcktea
"""
