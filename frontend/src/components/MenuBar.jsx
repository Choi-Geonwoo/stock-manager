import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  ArrowLeftRight,
  Banknote,
  CalendarDays,
  CalendarRange,
  ChartNoAxesCombined,
  ClipboardPenLine,
  FileText,
  Globe2,
  LayoutDashboard,
  Menu,
  Tags,
  Wallet,
  X,
} from "lucide-react";

const menuGroups = [
  {
    label: "요약",
    items: [{ path: "/", label: "대시보드", icon: LayoutDashboard }],
  },
  {
    label: "자산 관리",
    items: [
      { path: "/asset-input", label: "자산 입력", icon: ClipboardPenLine },
      { path: "/bank", label: "은행·증권", icon: Banknote },
      { path: "/balance", label: "잔고", icon: Wallet },
      { path: "/item-category", label: "항목 카테고리", icon: Tags },
    ],
  },
  {
    label: "투자",
    items: [
      { path: "/stock", label: "주식", icon: ChartNoAxesCombined },
      { path: "/trade", label: "거래 내역", icon: ArrowLeftRight },
      { path: "/dividend", label: "배당금", icon: Wallet },
      { path: "/dart-financials", label: "공시 재무·배당", icon: FileText },
    ],
  },
  {
    label: "시장 정보",
    items: [
      { path: "/nation", label: "국가", icon: Globe2 },
      { path: "/stock-schedule", label: "주가 스케줄", icon: CalendarRange },
      { path: "/calendar", label: "캘린더", icon: CalendarDays },
    ],
  },
];

export default function MenuBar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <aside className={`menu${mobileOpen ? " mobile-open" : ""}`}>
      <div className="menu-brand">
        <span className="menu-brand-mark" aria-hidden="true">
          <ChartNoAxesCombined size={21} strokeWidth={2.2} />
        </span>
        <div>
          <h1>Stock Manager</h1>
          <p>MY PORTFOLIO</p>
        </div>
        <button
          className="menu-toggle"
          type="button"
          aria-label={mobileOpen ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={mobileOpen}
          aria-controls="primary-navigation"
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <nav
        className="menu-navigation"
        id="primary-navigation"
        aria-label="주 메뉴"
      >
        {menuGroups.map((group) => (
          <section className="menu-group" key={group.label}>
            <h2 className="menu-section-title">{group.label}</h2>
            <ul className="menu-list">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.path === "/"}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `menu-item${isActive ? " active" : ""}`
                      }
                    >
                      <Icon className="menu-item-icon" aria-hidden="true" />
                      <span>{item.label}</span>
                      <span className="menu-item-indicator" aria-hidden="true" />
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className="menu-footer">
        <span className="menu-footer-mark" aria-hidden="true">
          <ChartNoAxesCombined size={15} />
        </span>
        <div>
          <p>STOCK MANAGER</p>
          <span>Portfolio workspace</span>
        </div>
      </div>
    </aside>
  );
}

