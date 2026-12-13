type Props = {
  current: number
  baseline?: number
}

const signed = new Intl.NumberFormat("ko-KR", { signDisplay: "exceptZero" })
const percentage = new Intl.NumberFormat("ko-KR", {
  style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2,
  signDisplay: "exceptZero",
})

export default function AssetChange({ current, baseline }: Props) {
  if (baseline == null) return null
  const delta = current - baseline
  const rate = baseline === 0 ? "증감률 없음" : percentage.format(delta / baseline)
  return (
    <span className="asset-change" data-direction={Math.sign(delta)}>
      {signed.format(delta)}원 · {rate}
    </span>
  )
}
