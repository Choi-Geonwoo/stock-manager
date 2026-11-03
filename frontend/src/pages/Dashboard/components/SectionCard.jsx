/**
 * 대시보드 차트 영역 컨테이너를 제공한다.
 */

export default function SectionCard({ title, children }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      {children}
    </div>
  );
}
