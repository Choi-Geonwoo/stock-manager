/**
 * Nation 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useNation } from "../../hooks/nation/useNation";
import NationView from "./NationView";

/** 국가 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function NationPage() {
  const nation = useNation();

  return <NationView {...nation} />;
}