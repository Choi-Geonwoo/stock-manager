import { formatCurrency } from "../../../utils/comUtils";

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
