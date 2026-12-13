import { lazy, Suspense } from "react";
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import MenuBar from "./components/MenuBar";

const DashboardPage = lazy(() => import("./pages/Dashboard/DashboardPage"));
const BankPage = lazy(() => import("./pages/Bank/BankPage"));
const NationPage = lazy(() => import("./pages/Nation/NationPage"));
const StockPage = lazy(() => import("./pages/Stock/StockPage"));
const StockPricePage = lazy(() => import("./pages/StockPrice/StockPricePage"));
const TradePage = lazy(() => import("./pages/Trade/TradePage"));
const DividendPage = lazy(() => import("./pages/Dividend/DividendPage"));
const DartFinancialsPage = lazy(() => import("./pages/DartFinancials/DartFinancialsPage"));
const CalendarPage = lazy(() => import("./pages/Calendar/CalendarPage"));
const BalancePage = lazy(() => import("./features/portfolio/balance/BalancePage"));
const ItemCategoryPage = lazy(() => import("./pages/ItemCategory/ItemCategoryPage"));
const UserInstitutionInputPage = lazy(() => import("./features/portfolio/asset-input/UserInstitutionInputPage"));


/** 페이지 라우팅과 공통 애플리케이션 레이아웃을 렌더링한다. */
export default function App() {

    return (
        <BrowserRouter>

            <div className="app-layout">

                <a className="skip" href="#content">본문으로 이동</a>
                <MenuBar />

                <main id="content" tabIndex={-1} className="app-content">

                    <Suspense fallback={<p role="status">화면을 불러오는 중입니다.</p>}>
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
                            path="/stock-schedule"
                            element={<StockPricePage />}
                        />

                        <Route
                            path="/스케줄"
                            element={<Navigate to="/stock-schedule" replace />}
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
                            path="/dart-financials"
                            element={<DartFinancialsPage />}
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
                            path="/asset-input/:year?/:period?"
                            element={<UserInstitutionInputPage />}
                        />
                    </Routes>
                    </Suspense>

                </main>

            </div>

        </BrowserRouter>
    );
}
