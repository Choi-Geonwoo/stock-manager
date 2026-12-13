import { formatCurrency, formatDate } from "../../../utils/comUtils";

export default function RecentDividendList({ rows }) {
  const recent = [...rows]
    .sort((a, b) => formatDate(b.dlngymd).localeCompare(formatDate(a.dlngymd)))
    .slice(0, 5);

  if (!recent.length) return <p>등록된 배당 내역이 없습니다.</p>;

  return (
    <>
      <p>최근 {recent.length}건 · 거래일 기준</p>
      <ol className="dashboard-list">
        {recent.map(row => (
          <li key={row.alctndlngdsctn_no}>
            <time dateTime={formatDate(row.dlngymd)}>{formatDate(row.dlngymd)}</time>
            <div className="payment-name">
              <span title={row.stcknm}>{row.stcknm || row.stcktea}</span>
              <small>{row.bnnm}</small>
            </div>
            <strong>{formatCurrency(row.dlngamt, row.ntnnm || row.ntncd || row.currency)}</strong>
          </li>
        ))}
      </ol>
    </>
  );
}
