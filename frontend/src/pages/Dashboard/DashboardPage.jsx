/**
 * Dashboard 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useDashboard } from "../../hooks/dashboard/useDashboard";
import DashboardView from "./DashboardView";

/** 대시보드 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function DashboardPage() {
  const dashboard = useDashboard();

  return <DashboardView {...dashboard} />;
}