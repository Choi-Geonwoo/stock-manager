/**
 * 배당 달력 화면의 상태와 사용자 동작을 관리한다.
 */

import { useEffect, useMemo, useState } from "react";
import { calendarService } from "../../api/calendar/calendarApi";
import { formatCurrency } from "../../utils/comUtils";

/** 배당 달력 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export function useCalendar() {
  const [dividends, setDividends] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [current, setCurrent] = useState(new Date());
  const [showMonthTotal, setShowMonthTotal] = useState(true);

  const year = current.getFullYear();
  const month = current.getMonth();

  const yyyymm = `${year}${String(month + 1).padStart(2, "0")}`;

  // ==========================
  // 데이터 조회
  // ==========================
  useEffect(() => {
    load();
  }, [yyyymm]);

  /** 배당 달력 데이터를 조회하거나 불러온다. */
  const load = async () => {
    try {
      const res = await calendarService.getCalendar(yyyymm);

      const list = Array.isArray(res.data.data)
        ? res.data.data
        : [];

      setDividends(
        list.map((item) => ({
          ...item,
          dlngymd: formatApiDate(item.dlngymd),
        }))
      );

      setSelectedDate("");
    } catch (err) {
      console.error("캘린더 조회 실패", err);
      setDividends([]);
    }
  };

  // ==========================
  // 날짜 변환
  // ==========================
  /** 배당 달력 값을 화면 표시 형식으로 변환한다. */
  const formatApiDate = (value) => {
    if (!value) return "";

    const str = String(value);

    if (/^\d{8}$/.test(str)) {
      return `${str.slice(0, 4)}-${str.slice(4, 6)}-${str.slice(6, 8)}`;
    }

    return str;
  };

  /** 배당 달력 값을 화면 표시 형식으로 변환한다. */
  const formatDateStr = (day) => {
    if (!day) return "";

    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  // ==========================
  // 달력 셀
  // ==========================
  const firstDay = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();

  const cells = [];

  for (let i = 0; i < firstDay; i++) {
    cells.push(null);
  }

  for (let i = 1; i <= lastDate; i++) {
    cells.push(i);
  }

  // ==========================
  // 해당 날짜 배당
  // ==========================
  /** 배당 달력 데이터를 조회하거나 불러온다. */
  const getDividend = (day) => {
    const date = formatDateStr(day);

    return dividends.filter(
      (item) => item.dlngymd === date
    );
  };

  // ==========================
  // 선택 날짜
  // ==========================
  const selectedDividends = useMemo(() => {
    return dividends.filter(
      (item) => item.dlngymd === selectedDate
    );
  }, [dividends, selectedDate]);

  // ==========================
  // 월 전체
  // ==========================
  const currentMonthDividends = useMemo(() => {
    return dividends;
  }, [dividends]);

  return {
    year,
    month,
    cells,

    current,
    setCurrent,

    selectedDate,
    setSelectedDate,

    showMonthTotal,
    setShowMonthTotal,

    getDividend,
    formatDateStr,

    selectedDividends,
    currentMonthDividends,

    formatCurrency,
  };
}