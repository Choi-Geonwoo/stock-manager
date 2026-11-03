/**
 * Balance 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import useBalance from "../../hooks/balance/useBalance";
import BalanceView from "./BalanceView";

/** 잔고 화면에 필요한 UI 또는 상태 기능을 제공한다. */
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