/**
 * 재사용 가능한 막대 차트 컴포넌트를 제공한다.
 */

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    Cell
} from "recharts";

/**
 * 데이터와 키 설정을 받아 공통 막대 차트를 렌더링한다.
 * @param {object} props 차트 제목, 데이터 및 표시 옵션
 */
export default function CommonBarChart({
    title,
    data,
    xKey = "name",
    dataKey = "value",
    color = "#4f46e5",
    height = 350,
    barSize = 30
}) {
    return (
        <div className="m3-card">
            <h3>{title}</h3>

            <ResponsiveContainer width="100%" height={height}>
                <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis 
                        dataKey={xKey} 
                        tick={{ fontSize: 12 }} 
                        interval="preserveStartEnd" 
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip cursor={{ fill: '#f3f4f6' }} />
                    <Bar 
                        dataKey={dataKey} 
                        fill={color} 
                        barSize={barSize}
                        radius={[4, 4, 0, 0]}
                    >
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill || color} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}