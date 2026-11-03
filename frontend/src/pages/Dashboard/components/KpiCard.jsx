/**
 * 대시보드 핵심 지표 표시 카드를 제공한다.
 */

export default function KpiCard({ title, children }) {
  return (
    <div className="kpi-card">
      <h4>{title}</h4>
      {children}
    </div>
  );
}
