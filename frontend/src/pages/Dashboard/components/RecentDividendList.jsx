/**
 * 최근 배당 내역 목록을 제공한다.
 */

import { formatCurrency, formatDate } from "../../../utils/comUtils";

/** 대시보드 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function RecentDividendList({ rows }) {
  if (rows.length === 0) {
    return <div>배당 데이터 없음</div>;
  }

  return rows
    .slice(-5)
    .reverse()
    .map((row) => (
      <div key={row.alctndlngdsctn_no} className="recent-row">
        <div>{formatDate(row.dlngymd)}</div>
        <div>{row.stcktea}</div>
        <div>{formatCurrency(row.dvdnd, row.ntnnm || row.ntncd || row.currency)}</div>
      </div>
    ));
}
