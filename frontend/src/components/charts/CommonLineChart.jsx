/**
 * 재사용 가능한 선형 차트 컴포넌트를 제공한다.
 */

import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid
} from "recharts";

/**
 * 전달받은 데이터와 키 설정으로 공통 선형 차트를 렌더링한다.
 * @param {object} props 차트 제목, 데이터, 축 키와 표시 옵션
 */
export default function CommonLineChart({
    title,
    data,
    xKey = "name",
    dataKey = "value",
    color = "#10b981",
    height = 350,
    showDots = true
}) {
    return (
        <div className="m3-card">
            <h3>{title}</h3>

            <ResponsiveContainer width="100%" height={height}>
                <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis 
                        dataKey={xKey}
                        tick={{ fontSize: 12 }}
                        interval="preserveStartEnd"
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line
                        type="monotone"
                        dataKey={dataKey}
                        stroke={color}
                        strokeWidth={2}
                        dot={showDots}
                        activeDot={{ r: 6 }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}