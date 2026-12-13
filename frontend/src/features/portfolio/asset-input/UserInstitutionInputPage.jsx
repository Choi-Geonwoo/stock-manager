import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useUserInstitutionInput } from "./useUserInstitutionInput";
import UserInstitutionInputView from "./UserInstitutionInputView";
import AssetSummary from "./AssetSummary";
import "./user-institution-input.css";

function AssetDetail({ year, period }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const input = useUserInstitutionInput(year, period);
  const go = (nextYear, nextPeriod) => {
    const month = nextPeriod === "all" ? "all" : nextPeriod.padStart(2, "0");
    navigate(`/asset-input/${nextYear}/${month}`, { replace: true, state });
  };
  const back = () => {
    if (input.hasDrafts && !window.confirm("저장하지 않은 변경 사항을 버리고 목록으로 돌아갈까요?")) return;
    const params = new URLSearchParams(state?.filter);
    if (input.lastSavedMonth) {
      params.set("year", input.lastSavedMonth.slice(0, 4));
      params.set("source", "saved");
    }
    navigate({ pathname: "/asset-input", search: params.toString() }, { replace: true });
  };

  return <UserInstitutionInputView {...input}
    setSelectedPeriod={value => go(year, value)}
    onBack={back}
    originalTotal={period !== "all" && !input.snapshots.some(item =>
      item.base_date === input.startDate || item.base_date === input.endDate)
      ? state?.originals?.[input.selectedMonth] : null}
  />;
}

export default function UserInstitutionInputPage() {
  const { year, period = "01" } = useParams();
  if (year && (!/^[1-9]\d{3}$/.test(year) || !/^(0[1-9]|1[0-2]|all)$/.test(period))) {
    return <Navigate to="/asset-input" replace />;
  }
  return year ? <AssetDetail year={year} period={period} /> : <AssetSummary />;
}
