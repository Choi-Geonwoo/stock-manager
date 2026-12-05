/**
 * Dividend 화면의 사용자 인터페이스를 렌더링한다.
 */

import { CommonInput, CommonSelect } from "../../components";

import DividendList from "./DividendList";
import DividendChart from "./DividendChart";

/**
 * 배당 내역의 검색·목록·차트 및 편집 화면을 구성한다.
 * @param {object} props 검색 조건, 배당 데이터 및 화면 동작 핸들러
 */
export default function DividendView(props) {
  const {
    search,
    save,
    update,
    remove,
    loadDividends,
    dividends,
    banks,
    stocks,
    tab,
    setTab,
    searchYear,
    setSearchYear,
    searchMonth,
    setSearchMonth,
    searchBank,
    setSearchBank,
    searchStock,
    setSearchStock,
    openSave,
    setOpenSave,
    openDetail,
    setOpenDetail,
    form,
    changeForm,
    detail,
    setDetail,
    changeDetail,
    file,
    setFile,
    preview,
    setPreview,
    
    page,
    total,
    pageSize,
    headers,
    computedDividends,
    monthlyTable,
    fetchAllDividendsForDownload,
    
  } = props;

  return (
    <div className="admin-page-layout admin-list-layout">
    <h2>배당 내역</h2>

    
                <div className="m3-card search-section">
                    <h3>배당 검색</h3>
                    <div className="form-row">
                        <CommonSelect
                            label="년도"
                            value={searchYear}
                            onChange={(e) => setSearchYear(e.target.value)}
                            options={Array.from({ length: 10 }, (_, i) => {
                                const y = String(2020 + i);
                                return { value: y, label: y + "년" };
                            })}
                        />
                        <CommonSelect
                            label="월"
                            value={searchMonth}
                            onChange={(e) => setSearchMonth(e.target.value)}
                            options={Array.from({ length: 12 }, (_, i) => {
                                const m = String(i + 1).padStart(2, "0");
                                return { value: m, label: m + "월" };
                            })}
                        />
                        <CommonSelect
                            label="은행"
                            value={searchBank}
                            onChange={(e) => setSearchBank(e.target.value)}
                            options={banks.map((b) => {
                                const code = Array.isArray(b) ? b[1] : (b.bncd || b.bnkcd);
                                const name = Array.isArray(b) ? b[2] : (b.bnnm || b.bnknm);
                                return { value: code || "", label: name || code || "" };
                            })}
                        />
                        <CommonInput
                            label="주식명"
                            placeholder="주식명"
                            value={searchStock}
                            onChange={(e) => setSearchStock(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && search()}
                        />
                    </div>
    
                    <div className="form-actions">
                        <button className="btn btn-primary" onClick={search}>검색</button>
                        <button className="btn btn-gray" onClick={async () => {
                            setSearchYear("");
                            setSearchMonth("");
                            setSearchBank("");
                            setSearchStock("");
                            await loadDividends();
                        }}>전체</button>
                    </div>
                </div>
    
                <div className="dividend-view-tabs" role="tablist" aria-label="배당 내역 보기">
                    <button
                        id="dividend-list-tab"
                        type="button"
                        role="tab"
                        aria-selected={tab === "list"}
                        aria-controls="dividend-list-panel"
                        className={tab === "list" ? "btn btn-primary" : "btn btn-gray"}
                        onClick={() => setTab("list")}
                    >
                        거래 내역
                    </button>
                    <button
                        id="dividend-chart-tab"
                        type="button"
                        role="tab"
                        aria-selected={tab === "chart"}
                        aria-controls="dividend-chart-panel"
                        className={tab === "chart" ? "btn btn-primary" : "btn btn-gray"}
                        onClick={() => setTab("chart")}
                    >
                        거래금액
                    </button>
                </div>
    
                {tab === "list" && (
                    <div id="dividend-list-panel" role="tabpanel" aria-labelledby="dividend-list-tab">
                        <DividendList
                            dividends={dividends}
                            openSave={openSave}
                            setOpenSave={setOpenSave}
                            openDetail={openDetail}
                            setOpenDetail={setOpenDetail}
                            form={form}
                            changeForm={changeForm}
                            detail={detail}
                            setDetail={setDetail}
                            changeDetail={changeDetail}
                            banks={banks}
                            stocks={stocks}
                            file={file}
                            setFile={setFile}
                            preview={preview}
                            setPreview={setPreview}
                            save={save}
                            update={update}
                            remove={remove}
                            page={page}
                            total={total}
                            pageSize={pageSize}
                            headers={headers}
                            computedDividends={computedDividends}
                            loadDividends={loadDividends}
                            searchYear={searchYear}
                            searchMonth={searchMonth}
                            searchBank={searchBank}
                            searchStock={searchStock}
                            fetchAllDividendsForDownload={fetchAllDividendsForDownload}
                        />
                    </div>
                    
                )}
    
                {tab === "chart" && (
                    <div id="dividend-chart-panel" role="tabpanel" aria-labelledby="dividend-chart-tab">
                        <DividendChart
                            monthlyTable={monthlyTable}
                            selectedYear={searchYear}
                            selectedMonth={searchMonth}
                        />
                    </div>
                )}
        </div>
  );
}