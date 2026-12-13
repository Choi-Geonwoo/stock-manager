import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useReducedMotion } from "motion/react"
import { formatCurrency } from "../../../utils/comUtils"

type Props = {
  data: Record<string, string | number>[]
  cumulative: boolean
  stocks: boolean
}

const compact = new Intl.NumberFormat("ko-KR", { notation: "compact" })
const axis = { tickLine: false, axisLine: false, fontSize: 11 }

export default function DividendTrend({ data, cumulative, stocks }: Props) {
  const reduce = useReducedMotion()
  const monthly = !stocks && !cumulative
  const series = [
    { name: "한국 (KRW)", key: monthly ? "krw" : "korea", color: "var(--accent)" },
    { name: "미국 (USD)", key: monthly ? "usd" : "usa", color: "var(--success)" },
  ]
  return (
    <div className="trend">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ComposedChart data={data} margin={{ top: 14, left: 0, right: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis {...axis} dataKey={stocks ? "name" : "month"} tickMargin={10}
            minTickGap={16} height={46} tickFormatter={v => monthly ? Number(String(v).slice(-2)) + "월" : v} />
          <YAxis {...axis} yAxisId={0} width={46} tickFormatter={compact.format} />
          <YAxis {...axis} yAxisId={1} width={42} orientation="right" tickFormatter={compact.format} />
          <Tooltip formatter={(value, name) => [
            formatCurrency(Number(value), name === series[0].name ? "한국" : "미국"), name
          ]} />
          <Legend iconType="circle" iconSize={8} />
          {series.map(({ key, name, color }, index) => {
            const props = { name, yAxisId: index, dataKey: key, isAnimationActive: !reduce, animationDuration: 260 }
            return cumulative
              ? <Line key={key} {...props} stroke={color} strokeWidth={2.5} dot={{ r: 3 }} />
              : <Bar key={key} {...props} fill={color} maxBarSize={28} radius={[3,3,0,0]} />
          })}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
