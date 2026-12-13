import { useState } from "react"
import { Monitor, Moon, Sun } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

const choices = [
  ["light", "라이트", Sun],
  ["dark", "다크", Moon],
  ["system", "시스템 설정", Monitor],
] as const

export default function ThemePicker() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || "system")
  const reduce = useReducedMotion()
  return (
    <div role="group" aria-label="화면 테마" className="theme-picker flex items-center">
      {choices.map(([value, label, Icon]) => (
        <button key={value} type="button" aria-label={label} title={label}
          aria-pressed={theme === value}
          onClick={() => {
            setTheme(value)
            document.documentElement.dataset.theme = value
            try { localStorage.setItem("theme", value) } catch { /* Session only */ }
          }}>
          {theme === value && <motion.span layoutId="theme-selection"
            transition={{duration: reduce ? 0 : 0.16}} />}
          <Icon size={16} className="relative" aria-hidden />
        </button>
      ))}
    </div>
  )
}
