/**
 * 대시보드 차트 영역 컨테이너를 제공한다.
 */

export default function SectionCard({ title, description, children }) {
  return (
    <div className="card">
      <div className="section-card-heading">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
