import { useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Download,
  LoaderCircle,
  Save,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import downloadExcelData from "../../components/excel/downloadExcelData";
import "../../styles/user-institution-input.css";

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

function YearPicker({ selectedYear, yearOptions, onChange, disabled }) {
  const [yearDraft, setYearDraft] = useState(selectedYear);

  const commitYear = () => {
    if (/^(?:1\d{3}|[2-9]\d{3})$/.test(yearDraft)) {
      onChange(yearDraft);
    } else {
      setYearDraft(selectedYear);
    }
  };

  return (
    <label className="asset-year-picker">
      <CalendarDays aria-hidden="true" size={18} />
      <span>년도</span>
      <input
        type="text"
        inputMode="numeric"
        maxLength={4}
        list="asset-year-options"
        value={yearDraft}
        onChange={(event) => setYearDraft(event.target.value)}
        onBlur={commitYear}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        disabled={disabled}
        aria-label="년도"
        title="원하는 연도를 입력한 뒤 Enter를 누르세요."
      />
      <datalist id="asset-year-options">
        {yearOptions.map((year) => (
          <option key={year} value={year} />
        ))}
      </datalist>
    </label>
  );
}

export default function UserInstitutionInputView({
  banks,
  categories,
  selectedYear,
  selectedPeriod,
  yearOptions,
  annualBankTotals,
  startDate,
  endDate,
  setSelectedYear,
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
            { key: "bank_name", label: "은행·증권" },
            { key: "amount", label: "연간 월말 자산 합계" },
          ]
        : [
            { key: "base_date", label: "기준일" },
            { key: "snapshot_type", label: "구분" },
            { key: "bank_name", label: "은행·증권" },
            { key: "category_name", label: "항목" },
            { key: "amount", label: "금액" },
          ];
      const downloadRows = isAnnualView
        ? [
            ...banks.map((bank) => ({
              bank_name: bank.bnnm,
              amount: annualBankTotals[bank.bninfr_no] ?? 0,
            })),
            { bank_name: "연간 합계", amount: totalOf(annualBankTotals) },
          ]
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
        sheetName: isAnnualView ? "연간 월말 합계" : "월별 자산 입력",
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
    <section className="asset-input-page">
      <header className="asset-input-heading">
        <div>
          <h1>자산 입력</h1>
          <p>날짜별 금융기관 자산 현황을 입력하고 비교합니다.</p>
        </div>
        <div className="asset-input-heading-actions">
          <Button
            type="button"
            variant="outline"
            onClick={downloadExcel}
            disabled={saving || banks.length === 0}
          >
            <Download aria-hidden="true" size={16} />
            엑셀 다운로드
          </Button>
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
      </header>

      <div className="asset-period-filter">
        <YearPicker
          key={selectedYear}
          selectedYear={selectedYear}
          yearOptions={yearOptions}
          onChange={setSelectedYear}
          disabled={loading || saving}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => setSelectedPeriod("1")}
          disabled={loading || saving}
        >
          + 신규 입력
        </Button>
        <div className="asset-month-filter" role="group" aria-label="월 선택">
          <button
            type="button"
            className={`asset-period-button${selectedPeriod === "all" ? " is-active" : ""}`}
            aria-pressed={selectedPeriod === "all"}
            disabled={loading || saving}
            onClick={() => setSelectedPeriod("all")}
          >
            전체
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
              {month}월
            </button>
          ))}
        </div>
      </div>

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
        <section className="asset-annual-summary" aria-label={`${selectedYear}년 월말 자산 합계`}>
          <header className="asset-annual-heading">
            <h2>{selectedYear}년 월말 자산 합계</h2>
            <p>저장된 1월부터 12월까지의 월말 스냅샷을 합산했습니다.</p>
          </header>
          <div className="asset-annual-bank-grid">
            {banks.map((bank) => (
              <article key={bank.bninfr_no} className="asset-annual-bank-card">
                <span>{bank.bnnm}</span>
                <strong>₩ {formatAmount(annualBankTotals[bank.bninfr_no])}</strong>
              </article>
            ))}
          </div>
          <div className="asset-annual-total">
            <strong>연간 합계</strong>
            <strong>₩ {formatAmount(totalOf(annualBankTotals))}</strong>
          </div>
        </section>
      ) : (
        <div className="asset-snapshots-grid">
          {snapshots.map(({ type, date, label }) => {
            const dateRows = rows[date] ?? {};
            const dateBankTotals = bankTotals[date] ?? {};
            const datePreviousTotals = previousTotals[date] ?? {};
            const previousGrandTotal = totalOf(datePreviousTotals);
            const grandTotal = totalOf(dateBankTotals);

            return (
              <section
                key={date}
                className="asset-snapshot"
                aria-label={`${date} 자산 입력`}
              >
                <header className="asset-snapshot-date">
                  <h2>{label} · {formatDate(date)}</h2>
                </header>

                <div className="asset-bank-grid-container">
                  <div className="asset-bank-grid">
                    {banks.map((bank) => {
                      const bankRows = dateRows[bank.bninfr_no] ?? [];
                      const previousTotal = datePreviousTotals[bank.bninfr_no];
                      const difference = previousTotal === undefined
                        ? null
                        : (dateBankTotals[bank.bninfr_no] ?? 0) - previousTotal;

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
                                    {!row.item_cat_no && <option value="">항목 선택</option>}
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
                                    placeholder="0"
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
                                {formatAmount(dateBankTotals[bank.bninfr_no])}
                                {difference !== null && (
                                  <small>
                                    전월 대비 {difference > 0 ? "+" : ""}
                                    {formatAmount(difference)}
                                  </small>
                                )}
                              </span>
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
                    {hasPreviousSnapshot[type] && (
                      <small>
                        전월 같은 기준일 대비{" "}
                        {grandTotal - previousGrandTotal > 0 ? "+" : ""}
                        {formatAmount(grandTotal - previousGrandTotal)}
                      </small>
                    )}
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
