/**
 * Dividend 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useDividend } from "../../hooks/dividend/useDividend";
import DividendView from "./DividendView";

/** 배당 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function DividendPage() {
  const dividend = useDividend();

  return <DividendView {...dividend} />;
}