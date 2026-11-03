/**
 * Bank 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useBank } from "../../hooks/bank/useBank";
import BankView from "./BankView";

/** 은행·증권 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function BankPage() {
  const bank = useBank();

  return <BankView {...bank} />;
}