import useBalance from "../../hooks/balance/useBalance";
import BalanceView from "./BalanceView";

export default function BalancePage() {

    const {
        loading,
        balanceList,
        dividendRecoveryByStock,
    } = useBalance();

    return (
        <div className="admin-page-layout">

            <h2>잔고 관리</h2>
            <div className="m3-card result-section">

            <BalanceView
                loading={loading}
                balanceList={balanceList}
                dividendRecoveryByStock={dividendRecoveryByStock}
            />

            </div>
        </div>
    );
}