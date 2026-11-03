/**
 * 이번 달 국가별 배당 요약을 제공한다.
 */

import { formatCurrency } from "../../../utils/comUtils";

/** 대시보드 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function ThisMonthByNation({ items, emptyText = "이번달 배당 데이터 없음" }) {
  if (!items || items.length === 0) {
    return <div>{emptyText}</div>;
  }

  return (
    <div className="country-amount-list">
      {items.map((item) => (
        <div key={item.country} className="country-amount-item">
          <span>{item.country}</span>
          <div>
            <strong>{formatCurrency(item.amount, item.country)}</strong>
            {item.changeRate !== undefined && (
              <small className="amount-change-rate">
                {item.changeRate === null
                  ? "데이터 없음"
                  : `${item.changeRate >= 0 ? "+" : ""}${item.changeRate.toFixed(1)}%`}
              </small>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
