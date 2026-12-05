/**
 * 대시보드 핵심 지표 표시 카드를 제공한다.
 */

export default function KpiCard({ title, children, icon: Icon, tone = "blue" }) {
  return (
    <div className={`kpi-card kpi-card--${tone}`}>
      <div className="kpi-card-heading">
        <h4>{title}</h4>
        {Icon && (
          <span className="kpi-card-icon" aria-hidden="true">
            <Icon size={18} strokeWidth={2} />
          </span>
        )}
      </div>
      <div className="kpi-card-content">{children}</div>
    </div>
  );
}
