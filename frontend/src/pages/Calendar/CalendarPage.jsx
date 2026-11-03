/**
 * Calendar 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useCalendar } from "../../hooks/calendar/useCalendar";
import CalendarView from "./CalendarView";

/** 배당 달력 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function CalendarPage() {
  const calendar = useCalendar();

  return <CalendarView {...calendar} />;
}