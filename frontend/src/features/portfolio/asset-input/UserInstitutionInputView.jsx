import { formatInputAmount } from "./useUserInstitutionInput";
import AssetChange from "./AssetChange";
import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  LoaderCircle,
  Save,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import downloadExcelData from "../../../components/excel/downloadExcelData";


const currencyFormatter = new Intl.NumberFormat("ko-KR");

function formatAmount(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function formatDate(date) {
  if (!date) return "";
  const [year, month, day] = date.split("-").map(Number);
  return `${year}년 ${month}월 ${day}일`;
}

function totalOf(totals) {
  return Object.values(totals ?? {}).reduce((total, amount) => total + amount, 0);
}

function amountOf(value) {
  const amount = Number(String(value ?? "").replace(/[₩,\s]/g, ""));
  return Number.isFinite(amount) ? amount : 0;
}

export default function UserInstitutionInputView({
  banks,
  categories,
  selectedYear,
  selectedPeriod,
  monthlyRows,
  onBack,
  originalTotal,
  dirtyMonths,
  openingSourceDate,
  startDate,
  endDate,
  setSelectedPeriod,
  rows,
  hasPreviousSnapshot,
  previousTotals,
  bankTotals,
  loading,
  saving,
  loadFailed,
  error,
  notice,
  updateRow,
  save,
  retryLoad,
}) {
  const [downloadError, setDownloadError] = useState("");

  if (loading) {
    return (
      <div className="asset-input-page">
        <div className="asset-loading" role="status">
          <LoaderCircle aria-hidden="true" className="animate-spin" size={20} />
          자산 내역을 불러오는 중입니다.
        </div>
      </div>
    );
  }

  const snapshots = [
    { type: "start", date: startDate, label: "월초" },
    { type: "end", date: endDate, label: "월말" },
  ];

  const downloadExcel = () => {
    setDownloadError("");
    try {
      const isAnnualView = selectedPeriod === "all";
      const headers = isAnnualView
        ? [
            { key: "month", label: "월" },
            { key: "amount", label: "월말 총액" },
            ...banks.map(bank => ({ key: "bank_" + bank.bninfr_no, label: bank.bnnm })),
          ]
        : [
            { key: "base_date", label: "기준일" },
            { key: "snapshot_type", label: "구분" },
            { key: "bank_name", label: "은행·증권" },
            { key: "category_name", label: "항목" },
            { key: "amount", label: "금액" },
          ];
      const downloadRows = isAnnualView
        ? monthlyRows.map(({ month, totals }) => ({
            month: month + "월",
            amount: totals ? totalOf(totals) : "",
            ...Object.fromEntries(banks.map(({ bninfr_no: id }) => [
              "bank_" + id, totals?.[id] ?? "",
            ])),
          }))
        : [
            ...snapshots.flatMap(({ date, label }) => [
              ...banks.flatMap((bank) => {
                const bankRows = rows[date]?.[bank.bninfr_no] ?? [];
                const inputRows = bankRows
                  .filter((row) => row.item_cat_no || String(row.input_value ?? "").trim())
                  .map((row) => ({
                    base_date: date,
                    snapshot_type: label,
                    bank_name: bank.bnnm,
                    category_name: row.category_name || "미분류",
                    amount: row.input_value === "" ? "" : amountOf(row.input_value),
                  }));
                return [
                  ...inputRows,
                  {
                    base_date: date,
                    snapshot_type: label,
                    bank_name: bank.bnnm,
                    category_name: "은행 합계",
                    amount: bankTotals[date]?.[bank.bninfr_no] ?? 0,
                  },
                ];
              }),
              {
                base_date: date,
                snapshot_type: label,
                bank_name: "전체",
                category_name: "총합계",
                amount: totalOf(bankTotals[date]),
              },
            ]),
          ];

      const success = downloadExcelData({
        rows: downloadRows,
        headers,
        fileName: isAnnualView
          ? `자산입력_${selectedYear}년_전체.xlsx`
          : `자산입력_${selectedYear}년_${selectedPeriod}월.xlsx`,
        sheetName: isAnnualView ? "월별 월말 자산" : "월별 자산 입력",
      });
      if (!success) {
        setDownloadError("다운로드할 자산 내역이 없습니다.");
      }
    } catch (error) {
      console.error("자산 입력 엑셀 다운로드 실패:", error);
      setDownloadError("엑셀 파일 다운로드에 실패했습니다.");
    }
  };

  return (
    <section className="admin-page-layout admin-list-layout asset-input-page">
      <h2>{selectedYear}년 자산 입력</h2>
      <div className="asset-detail-actions">
        <small>전월 동일 기준일 대비</small>
        <div className="form-actions">
          <Button variant="outline" disabled={saving} onClick={onBack}><ArrowLeft size={16} />목록</Button>
          <button
            type="button"
            className="btn btn-download"
            onClick={downloadExcel}
            disabled={saving || banks.length === 0}
          >
            엑셀 다운로드
          </button>
          {selectedPeriod !== "all" && (
            <Button
              type="button"
              onClick={save}
              disabled={saving || banks.length === 0 || categories.length === 0}
            >
              {saving ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
              ) : (
                <Save aria-hidden="true" size={16} />
              )}
              {saving ? "저장 중..." : "월초·월말 저장"}
            </Button>
          )}
        </div>
      </div>
      <div className="asset-period-filter">
        <div className="asset-month-filter" role="group" aria-label="월 선택">
          <button
            type="button"
            className={`asset-period-button${selectedPeriod === "all" ? " is-active" : ""}`}
            aria-pressed={selectedPeriod === "all"}
            disabled={loading || saving}
            onClick={() => setSelectedPeriod("all")}
          >
            월별 현황
          </button>
          {Array.from({ length: 12 }, (_, index) => String(index + 1)).map((month) => (
            <button
              key={month}
              type="button"
              className={`asset-period-button${selectedPeriod === month ? " is-active" : ""}`}
              aria-pressed={selectedPeriod === month}
              disabled={loading || saving}
              onClick={() => setSelectedPeriod(month)}
            >
              {month}월{dirtyMonths.includes(selectedYear + "-" + month.padStart(2, "0")) && " *"}
            </button>
          ))}
        </div>
      </div>

      {originalTotal != null && <div className="asset-input-notice">
        통합 시트 원본 합계 ₩ {formatAmount(originalTotal)} · 원본에는 기관별 상세 입력 내역이 없습니다.
      </div>}
      {dirtyMonths.length > 0 && <small role="status">* 저장 전인 달 {dirtyMonths.join(", ")} · 선택한 달만 저장됩니다.</small>}
      {error && (
        <div className="asset-input-alert" role="alert">
          <span>
            <AlertCircle aria-hidden="true" size={17} /> {error}
          </span>
          {loadFailed && (
            <Button type="button" variant="outline" size="sm" onClick={retryLoad}>
              다시 불러오기
            </Button>
          )}
        </div>
      )}
      {downloadError && (
        <div className="asset-input-alert" role="alert">
          <span>
            <AlertCircle aria-hidden="true" size={17} /> {downloadError}
          </span>
        </div>
      )}
      {notice && <div className="asset-input-notice" role="status">{notice}</div>}

      {banks.length === 0 || (selectedPeriod !== "all" && categories.length === 0) ? (
        <p className="asset-snapshot-empty">
          등록된 금융기관 또는 사용 중인 항목이 없습니다.
        </p>
      ) : selectedPeriod === "all" ? (
        <section className="asset-annual-summary">
          <header className="asset-annual-heading">
            <h2>{selectedYear}년 월별 자산 현황</h2>
            <p>저장된 월말 잔액 기준 (원) · — 월말 기록 없음</p>
          </header>
          <div className="asset-monthly-scroll">
            <table className="asset-monthly-table" aria-label="월별 월말 자산">
              <thead>
                <tr>
                  <th scope="col">월</th>
                  <th scope="col">월말 총액</th>
                  <th scope="col">전월 대비 증감액 · 증감률</th>
                  {banks.map(bank => <th scope="col" key={bank.bninfr_no}>{bank.bnnm}</th>)}
                </tr>
              </thead>
              <tbody>
                {monthlyRows.map(({ month, totals, previous }) => (
                  <tr key={month}>
                    <th scope="row">
                      <button type="button" onClick={() => setSelectedPeriod(month)}>{month}월</button>
                    </th>
                    <td><strong>{totals ? formatAmount(totalOf(totals)) : "—"}</strong></td>
                    <td>{totals && previous
                      ? <AssetChange current={totalOf(totals)} baseline={totalOf(previous)} />
                      : "—"}</td>
                    {banks.map(({ bninfr_no: id }) => (
                      <td key={id}>{totals ? formatAmount(totals[id]) : "—"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="asset-snapshots-grid">
          {snapshots.map(({ type, date, label }) => {
            const dateRows = rows[date] ?? {};
            const dateBankTotals = bankTotals[date] ?? {};
            const hasAmount = (day) => Object.values(rows[day] ?? {}).some(bankRows =>
              bankRows.some(row => String(row.input_value).trim() !== "")
            );
            const hasBaseline = hasPreviousSnapshot[type];
            const showChange = hasBaseline && hasAmount(date);
            const datePreviousTotals = previousTotals[date];
            const previousGrandTotal = totalOf(datePreviousTotals);
            const grandTotal = totalOf(dateBankTotals);

            return (
              <section
                key={date}
                className="m3-card result-section asset-snapshot"
                aria-label={`${date} 자산 입력`}
              >
                <header className="asset-snapshot-date">
                  <h3>{label} · {formatDate(date)}</h3>
                  {type === "start" && openingSourceDate && (
                    <span>{formatDate(openingSourceDate)} 월말 내역에서 자동 입력 · 저장 전</span>
                  )}
                  {showChange && <span>전월 {label} 대비 증감액 · 증감률</span>}
                  {!hasBaseline && <span>전월 {label} 기록 없음</span>}
                </header>

                <div className="asset-bank-grid-container">
                  <div className="asset-bank-grid">
                    {banks.map((bank) => {
                      const bankRows = dateRows[bank.bninfr_no] ?? [];
                      const amount = dateBankTotals[bank.bninfr_no] ?? 0;

                      return (
                        <section
                          key={bank.bninfr_no}
                          className="asset-bank-card"
                          aria-label={bank.bnnm}
                        >
                          <header className="asset-bank-card-header">
                            <h3 className="asset-bank-title" title={bank.bnnm}>
                              {bank.bnnm}
                            </h3>
                          </header>
                          <div className="asset-bank-card-body">
                            {bankRows.map((row, index) => {
                              const categoryIsAvailable = categories.some(
                                (category) => category.itemCat_no === row.item_cat_no,
                              );

                              return (
                                <div
                                  key={`${row.input_no ?? "new"}-${index}`}
                                  className="asset-bank-card-row"
                                >
                                  <select
                                    className="asset-category-select"
                                    aria-label={`${bank.bnnm} ${index + 1}행 항목`}
                                    value={row.item_cat_no}
                                    disabled={saving}
                                    onChange={(event) => {
                                      const category = categories.find(
                                        (item) => item.itemCat_no === event.target.value,
                                      );
                                      updateRow(date, bank.bninfr_no, index, {
                                        item_cat_no: event.target.value,
                                        category_name: category?.cat_nm ?? "",
                                      });
                                    }}
                                  >
                                    {!row.item_cat_no && <option value="">선택</option>}
                                    {row.item_cat_no && !categoryIsAvailable && (
                                      <option value={row.item_cat_no}>
                                        {row.category_name || "기존 항목"}
                                      </option>
                                    )}
                                    {categories.map((category) => (
                                      <option
                                        key={category.itemCat_no}
                                        value={category.itemCat_no}
                                      >
                                        {category.cat_nm}
                                      </option>
                                    ))}
                                  </select>
                                  <span className="asset-currency" aria-hidden="true">₩</span>
                                  <input
                                    className="asset-amount-input"
                                    type="text"
                                    inputMode="decimal"
                                    aria-label={`${bank.bnnm} ${row.category_name || `${index + 1}행`} 입력값`}
                                    value={row.input_value}
                                    disabled={saving}
                                    placeholder="–"
                                    onBlur={() => {
                                      const formatted = formatInputAmount(row.input_value);
                                      if (formatted !== row.input_value) {
                                        updateRow(date, bank.bninfr_no, index, { input_value: formatted });
                                      }
                                    }}
                                    onChange={(event) =>
                                      updateRow(date, bank.bninfr_no, index, {
                                        input_value: event.target.value,
                                      })
                                    }
                                  />
                                </div>
                              );
                            })}
                          </div>
                          <footer className="asset-bank-card-footer">
                            <div className="asset-bank-total">
                              <span>합계</span>
                              <span className="asset-currency" aria-hidden="true">₩</span>
                              <span className="asset-bank-total-value">
                                {formatAmount(amount)}
                              </span>
                              {showChange && <AssetChange current={amount} baseline={datePreviousTotals[bank.bninfr_no]} />}
                            </div>
                          </footer>
                        </section>
                      );
                    })}
                  </div>
                </div>

                <div className="asset-grand-total">
                  <strong>총합계</strong>
                  <span className="asset-currency" aria-hidden="true">₩</span>
                  <strong>
                    {formatAmount(grandTotal)}
                    {showChange && <AssetChange current={grandTotal} baseline={previousGrandTotal} />}
                  </strong>
                </div>
              </section>
            );
          })}
        </div>
      )}

    </section>
  );
}
