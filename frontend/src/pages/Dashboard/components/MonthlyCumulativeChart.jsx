/**
 * 월별 누적 배당 차트를 제공한다.
 */

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/** 대시보드 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function MonthlyCumulativeChart({ data }) {
  return (
    <div style={{ width: "100%", height: 350, minWidth: 0 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="value" fill="#3b82f6" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
