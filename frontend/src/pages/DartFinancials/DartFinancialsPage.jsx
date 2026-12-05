/**
 * OpenDART 배당·재무정보 페이지를 구성한다.
 */

import { useDartFinancials } from "../../hooks/dart-financials/useDartFinancials";
import DartFinancialsView from "./DartFinancialsView";

/** OpenDART 배당·재무정보 화면을 렌더링한다. */
export default function DartFinancialsPage() {
  const financials = useDartFinancials();

  return <DartFinancialsView {...financials} />;
}
