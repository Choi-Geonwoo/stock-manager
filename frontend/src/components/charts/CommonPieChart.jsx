/**
 * 재사용 가능한 원형 차트 컴포넌트를 제공한다.
 */

import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip
} from "recharts";

const DEFAULT_COLORS = ["#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#f43f5e"];

/**
 * 데이터와 키 설정을 받아 공통 원형 차트를 렌더링한다.
 * @param {object} props 차트 제목, 데이터 및 색상 옵션
 */
export default function CommonPieChart({
    title,
    data,
    dataKey = "value",
    nameKey = "name",
    colors = DEFAULT_COLORS,
    height = 350
}) {
    return (
        <div className="m3-card">
            <h3>{title}</h3>

            <ResponsiveContainer
                width="100%"
                height={height}
            >
                <PieChart>
                    <Pie
                        data={data}
                        dataKey={dataKey}
                        nameKey={nameKey}
                        label={({ payload, percent }) =>
                            `${payload?.name ?? ""} ${(percent * 100).toFixed(1)}%`
                        }
                    >
                        {data.map((entry, index) => (
                            <Cell
                                key={`cell-${index}`}
                                fill={entry.fill ?? colors[index % colors.length]}
                            />
                        ))}
                    </Pie>
                    <Tooltip />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}