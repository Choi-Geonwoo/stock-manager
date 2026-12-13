export default function KpiCard({ title, children, icon: Icon }) {
  return (
    <div className="metric">
      <dt>{Icon && <Icon size={16} aria-hidden />}{title}</dt>
      <dd>{children}</dd>
    </div>
  );
}
