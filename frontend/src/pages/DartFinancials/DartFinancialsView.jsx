/**
 * OpenDART 배당·주요 재무정보 조회 화면을 렌더링한다.
 */

import { CommonSelect, CommonTable } from "../../components";
import "./dart-financials.css";

const dividendHeaders = [
  { key: "se", label: "배당 항목" },
  { key: "stock_knd", label: "주식 종류" },
  { key: "thstrm", label: "당기" },
  { key: "frmtrm", label: "전기" },
  { key: "lwfr", label: "전전기" },
  { key: "stlm_dt", label: "결산기준일" },
];

const financialHeaders = [
  { key: "fs_nm", label: "재무제표" },
  { key: "sj_nm", label: "구분" },
  { key: "account_nm", label: "계정과목" },
  { key: "thstrm_amount", label: "당기 금액" },
  { key: "frmtrm_amount", label: "전기 금액" },
  { key: "currency", label: "통화" },
];

/**
 * 조회 조건과 OpenDART 응답을 화면에 표시한다.
 * @param {object} props 종목·보고서 선택값, 조회 결과 및 검색 핸들러
 */
export default function DartFinancialsView({
  stocks,
  selectedStock,
  setSelectedStock,
  year,
  setYear,
  reportCode,
  setReportCode,
  result,
  loadingStocks,
  loading,
  error,
  search,
  yearOptions,
  reportOptions,
}) {
  const stockOptions = stocks.map((stock) => ({
    value: stock.stcktea,
    label: `${stock.stcknm} (${stock.stcktea})`,
  }));
  const reports = [
    ...new Map(
      [...(result?.dividends || []), ...(result?.financials || [])]
        .filter((row) => row.rcept_no)
        .map((row) => [row.rcept_no, row]),
    ).values(),
  ];

  return (
    <div className="admin-page-layout admin-list-layout dart-financials-page">
      <header className="dart-financials-header">
        <div>
          <h2>공시 재무·배당 정보</h2>
          <p>OpenDART 정기보고서에서 국내 종목의 배당과 주요 재무 계정을 조회합니다.</p>
        </div>
        <span className="dart-financials-source-badge">출처 · OpenDART</span>
      </header>

      <section className="m3-card search-section">
        <h3>조회 조건</h3>
        <div className="form-row">
          <CommonSelect
            label="국내 종목"
            value={selectedStock}
            onChange={(event) => setSelectedStock(event.target.value)}
            options={stockOptions}
            showPlaceholder={stockOptions.length === 0}
          />
          <CommonSelect
            label="사업연도"
            value={year}
            onChange={(event) => setYear(event.target.value)}
            options={yearOptions}
            showPlaceholder={false}
          />
          <CommonSelect
            label="보고서"
            value={reportCode}
            onChange={(event) => setReportCode(event.target.value)}
            options={reportOptions}
            showPlaceholder={false}
          />
        </div>
        <div className="form-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={search}
            disabled={loading || loadingStocks || !selectedStock}
          >
            {loading ? "조회 중..." : "OpenDART 조회"}
          </button>
        </div>
        {loadingStocks && <p className="dart-financials-hint">국내 종목 목록을 불러오는 중입니다.</p>}
        {!loadingStocks && stockOptions.length === 0 && (
          <p className="dart-financials-hint">
            등록된 6자리 국내 종목코드가 없습니다. 주식 관리에서 종목코드를 확인해 주세요.
          </p>
        )}
      </section>

      {error && <p className="dart-financials-error" role="alert">{error}</p>}

      {result && (
        <>
          <section className="dart-financials-summary m3-card">
            <div>
              <span>회사</span>
              <strong>{result.company.corp_name} ({result.company.stock_code})</strong>
            </div>
            <div>
              <span>보고서 기준</span>
              <strong>
                {result.year}년 · {reportOptions.find((option) => option.value === result.reprt_code)?.label}
              </strong>
            </div>
          </section>

          <section className="m3-card dart-financials-result-card">
            <header className="dart-financials-section-heading">
              <div>
                <h3>배당에 관한 사항</h3>
                <p>보고서에 공시된 당기·전기·전전기 배당 정보입니다.</p>
              </div>
              <span>{result.dividends.length}건</span>
            </header>
            <CommonTable headers={dividendHeaders} rows={result.dividends} rowKey="se" />
          </section>

          <section className="m3-card dart-financials-result-card">
            <header className="dart-financials-section-heading">
              <div>
                <h3>주요 재무 계정</h3>
                <p>공시된 재무제표의 주요 계정과 당기·전기 금액입니다.</p>
              </div>
              <span>{result.financials.length}건</span>
            </header>
            <CommonTable headers={financialHeaders} rows={result.financials} rowKey="account_nm" />
          </section>

          {reports.length > 0 && (
            <section className="dart-financials-report-links" aria-label="공시 원문">
              <strong>공시 원문</strong>
              {reports.map((report) => (
                <a
                  key={report.rcept_no}
                  href={`https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${encodeURIComponent(report.rcept_no)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {report.corp_name || result.company.corp_name} 보고서 보기
                </a>
              ))}
            </section>
          )}
        </>
      )}

      <p className="dart-financials-disclaimer">
        공시 데이터는 회사가 제출한 자료를 기반으로 합니다. 최신 정정 내용과 상세 설명은 공시 원문을 확인하세요.
      </p>
    </div>
  );
}
