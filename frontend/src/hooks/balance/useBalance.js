/**
 * 잔고 화면의 상태와 사용자 동작을 관리한다.
 */

import { useEffect, useState } from "react";
import { balanceApi } from "../../api/balance/balanceApi";
import { dividendsService } from "../../api/dividend/dividendApi";
import { tradeService } from "../../api/trade/tradeApi";
import { normalizeList } from "../../utils/comUtils";

/** 잔고 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function useBalance() {

    const [balanceList, setBalanceList] = useState([]);
    const [dividendRecoveryByStock, setDividendRecoveryByStock] = useState([]);
    const [loading, setLoading] = useState(false);

    /** 잔고 데이터를 조회하거나 불러온다. */
    const getBalanceList = async () => {

        setLoading(true);

        try {

            const [balanceResponse, dividendResponse, tradeResponse] = await Promise.all([
                balanceApi.getBalanceList(),
                dividendsService.getDividends(1, 9999),
                tradeService.getTrades(1, 9999),
            ]);

            setBalanceList(balanceResponse.data);

            const balanceRows = normalizeList(balanceResponse?.data);
            const dividendTotals = normalizeList(dividendResponse?.data).reduce((totals, row) => {
                const stockName = row.stcknm || row.stcktea || "기타";
                const key = `${row.ntnnm || "기타"}::${stockName}`;
                totals[key] = (totals[key] || 0) + Number(row.dvdnd || 0);
                return totals;
            }, {});
            const investmentTotals = normalizeList(tradeResponse?.data).reduce((totals, row) => {
                if (String(row.byngyn || "").toUpperCase() !== "Y") {
                    return totals;
                }

                const country = row.ntnnm || "기타";
                const stockName = row.stcknm || row.stcktea || "기타";
                const key = `${country}::${stockName}`;
                if (!totals[key]) {
                    totals[key] = [];
                }
                totals[key].push({
                    amount: Number(row.dlngamt || 0),
                    count: Number(row.stckcnt || 0),
                    date: String(row.dlngymd || "").replace(/[^0-9]/g, ""),
                });
                return totals;
            }, {});

            setDividendRecoveryByStock(
                Object.entries(investmentTotals)
                    .map(([key, purchase]) => {
                        const [country, stockName] = key.split("::");
                        const balanceRow = balanceRows.find(
                            (row) => row.ntnnm === country && row.stcknm === stockName
                        );
                        const currentBalance = Number(balanceRow?.balance || 0);
                        const investment = purchase
                            .slice()
                            .sort((left, right) => right.date.localeCompare(left.date))
                            .reduce(
                                (remaining, trade) => {
                                    if (remaining.quantity <= 0 || trade.count <= 0) {
                                        return remaining;
                                    }

                                    const quantity = Math.min(remaining.quantity, trade.count);
                                    const unitAmount = trade.amount / trade.count;
                                    remaining.amount += unitAmount * quantity;
                                    remaining.quantity -= quantity;
                                    return remaining;
                                },
                                { amount: 0, quantity: currentBalance }
                            ).amount;

                        return {
                            country,
                            stockName,
                            amount: dividendTotals[key] || 0,
                            investment,
                        };
                    })
                    .filter(({ investment }) => investment > 0)
            );

        } catch (error) {

            console.error(error);

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        getBalanceList();

    }, []);

    return {
        loading,
        balanceList,
        dividendRecoveryByStock,
        getBalanceList
    };

}