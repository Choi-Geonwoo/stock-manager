import { NavLink } from "react-router-dom";
import {
  ArrowLeftRight,
  Banknote,
  CalendarDays,
  CalendarRange,
  ChartNoAxesCombined,
  ClipboardPenLine,
  Globe2,
  LayoutDashboard,
  Tags,
  Wallet,
} from "lucide-react";

const menuItems = [
  { path: "/", label: "대시보드", icon: LayoutDashboard },
  { path: "/bank", label: "은행/증권", icon: Banknote },
  { path: "/nation", label: "국가", icon: Globe2 },
  { path: "/stock", label: "주식", icon: ChartNoAxesCombined },
  { path: "/스케줄", label: "스케줄", icon: CalendarRange },
  { path: "/trade", label: "거래", icon: ArrowLeftRight },
  { path: "/dividend", label: "배당금", icon: Wallet },
  { path: "/calendar", label: "캘린더", icon: CalendarDays },
  { path: "/balance", label: "잔고", icon: Wallet },
  { path: "/item-category", label: "항목카테고리", icon: Tags },
  { path: "/asset-input", label: "자산입력", icon: ClipboardPenLine },
];

export default function MenuBar() {
  return (
    <aside className="menu">
      <div className="menu-brand">
        <span className="menu-brand-mark" aria-hidden="true">
          <ChartNoAxesCombined size={21} strokeWidth={2.2} />
        </span>
        <div>
          <h1>Stock Manager</h1>
          <p>MY PORTFOLIO</p>
        </div>
      </div>

      <nav className="menu-navigation" aria-label="주 메뉴">
        <p className="menu-section-title">WORKSPACE</p>
        <ul className="menu-list">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.path === "/"}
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
