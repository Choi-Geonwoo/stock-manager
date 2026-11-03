/**
 * Stock 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useStock } from "../../hooks/stock/useStock";
import StockView from "./StockView";

/** 주식 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function StockPage() {
  const stock = useStock();

  return <StockView {...stock} />;
}