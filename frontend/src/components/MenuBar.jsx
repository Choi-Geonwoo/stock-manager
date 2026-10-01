import { NavLink } from "react-router-dom";

export default function MenuBar() {

    const menus = [
        { path: "/", name: "대시보드" },
        { path: "/balance", name: "잔고 관리" },
        { path: "/bank", name: "은행·증권 관리" },
        { path: "/nation", name: "국가 관리" },
        { path: "/stock", name: "주식 관리" },
        { path: "/stock-price", name: "주가 조회" },
        { path: "/trade", name: "거래 내역" },
        { path: "/dividend", name: "배당 내역" },
        { path: "/calendar", name: "배당 달력" }
    ];

    return (
        <div className="menu">

            <h2>Stock Manager</h2>

            {
                menus.map(menu => (
                    <NavLink
                        key={menu.path}
                        to={menu.path}
                        end={menu.path === "/"}
                        className={({ isActive }) =>
                            `menu-item${isActive ? " active" : ""}`
                        }
                    >
                        {menu.name}
                    </NavLink>
                ))
            }

        </div>
    );
}