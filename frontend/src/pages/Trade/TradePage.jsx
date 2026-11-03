/**
 * Trade 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useTrade } from "../../hooks/trade/useTrade";
import TradeView from "./TradeView";

/** 거래 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function TradePage() {
  const trade = useTrade();

  return <TradeView {...trade} />;
}