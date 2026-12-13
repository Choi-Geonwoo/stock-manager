import { useState } from "react";
import { formatCurrency } from "../../../utils/comUtils";

export default function HoldingWeights({ holdings, total, missing }) {
  const [expanded, setExpanded] = useState(false);
  if (!holdings.length && !missing) return <p>보유 중인 종목이 없습니다.</p>;
  if (!(total > 0)) return <p>원화 평가액이 없어 비중을 계산할 수 없습니다.</p>;

  const ranked = [...holdings].sort((a, b) => b.market_value_krw - a.market_value_krw);
  const visible = expanded ? ranked : ranked.slice(0, 5);

  return (
    <>
      <p>원화 평가액 기준{missing > 0 && " · 시세·환율 미조회 " + missing + "종목 제외"}</p>
      <ol className="dashboard-list">
        {visible.map(row => {
          const weight = row.market_value_krw / total * 100;
          return (
            <li key={row.stcktea}>
              <div className="holding-name">
                <span title={row.stcknm}>{row.stcknm || row.stcktea}</span>
                <div className="holding-bar" aria-hidden="true">
                  <div style={{ width: weight + "%" }} />
                </div>
              </div>
              <span>{formatCurrency(row.market_value_krw, "KRW")}</span>
              <strong>{weight.toFixed(1)}%</strong>
            </li>
          );
        })}
      </ol>
      {ranked.length > 5 && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "상위 5개만 보기" : ranked.length + "개 종목 전체 보기"}
        </button>
      )}
    </>
  );
}
