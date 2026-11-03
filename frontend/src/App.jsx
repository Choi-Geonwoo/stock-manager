/**
 * 애플리케이션의 공통 레이아웃과 페이지 라우팅을 구성한다.
 */

import {
    BrowserRouter,
    Routes,
    Route
} from "react-router-dom";

import MenuBar from "./components/MenuBar";

import DashboardPage from "./pages/Dashboard/DashboardPage";
import BankPage from "./pages/Bank/BankPage";
import NationPage from "./pages/Nation/NationPage";
import StockPage from "./pages/Stock/StockPage";
import StockPricePage from "./pages/StockPrice/StockPricePage";
import TradePage from "./pages/Trade/TradePage";
import DividendPage from "./pages/Dividend/DividendPage";
import CalendarPage from "./pages/Calendar/CalendarPage";
import BalancePage from "./pages/Balance/BalancePage";
import ItemCategoryPage from "./pages/ItemCategory/ItemCategoryPage";
import UserInstitutionInputPage from "./pages/UserInstitutionInput/UserInstitutionInputPage";


/** 페이지 라우팅과 공통 애플리케이션 레이아웃을 렌더링한다. */
export default function App() {

    return (
        <BrowserRouter>

            <div className="app-layout">

                <MenuBar />

                <main className="app-content">

                    <Routes>
                        <Route
                            path="/"
                            element={<DashboardPage />}
                        />

                        <Route
                            path="/bank"
                            element={<BankPage />}
                        />

                        <Route
                            path="/nation"
                            element={<NationPage />}
                        />

                        <Route
                            path="/stock"
                            element={<StockPage />}
                        />

                        <Route
                            path="/스케줄"
                            element={<StockPricePage />}
                        />

                        <Route
                            path="/trade"
                            element={<TradePage />}
                        />

                        <Route
                            path="/dividend"
                            element={<DividendPage />}
                        />

                        <Route  
                            path="/calendar" 
                            element={<CalendarPage />} 
                        />

                        <Route
                            path="/balance"
                            element={<BalancePage />}
                        />
                        <Route
                            path="/item-category"
                            element={<ItemCategoryPage />}
                        />

                        <Route
                            path="/asset-input"
                            element={<UserInstitutionInputPage />}
                        />
                    </Routes>

                </main>

            </div>

        </BrowserRouter>
    );
}
































































