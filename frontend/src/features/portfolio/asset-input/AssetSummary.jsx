import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import CommonModal from "../../../components/CommonModal";
import CommonSelect from "../../../components/CommonSelect";
import CrudButtons from "../../../components/CrudButtons";
import { ChevronRight } from "lucide-react";
import * as XLSX from "xlsx";
import { Button } from "../../../components/ui/button";
import { userInstitutionInputApi } from "./userInstitutionInputApi";

// PostgreSQL JSONB의 키 순서와 관계없이 엑셀 통합 시트의 열 순서를 유지한다.
const sheetBanks = ["우리은행", "신한은행", "국민은행", "카카오뱅크", "케이뱅크",
  "하나은행", "카카오페이", "삼성증권", "메리츠증권", "나무증권"];
const money = new Intl.NumberFormat("ko-KR");
const percent = new Intl.NumberFormat("ko-KR", { style: "percent", minimumFractionDigits: 2 });
const display = value => typeof value === "number" ? money.format(value) : value ?? "—";
const rate = value => value == null ? "—" : percent.format(value);

function combinePeriods(originals, inputs) {
  const periods = new Map(originals.map(row => [row.period.slice(0, 7), { ...row, original: row.total }]));
  for (const input of inputs) {
    if (!input.base_date) continue;
    const [year, month, day] = input.base_date.split("-").map(Number);
    const closing = day === new Date(year, month, 0).getDate();
    if (!closing && day !== 1) continue;
    const key = input.base_date.slice(0, 7);
    if (!periods.has(key)) periods.set(key, { period: key + "-01", institutions: {} });
    const row = periods.get(key);
    row.hasDetail = true;
    if (!closing) continue;
    const amount = Number(String(input.input_value).replace(/[₩,\s]/g, ""));
    if (!Number.isFinite(amount)) throw new Error("금액 형식 오류");
    row.detail = (row.detail ?? 0) + amount;
    row.saved ??= {};
    row.saved[input.bnnm] = (row.saved[input.bnnm] ?? 0) + amount;
  }
  return [...periods.values()].sort((a, b) => a.period.localeCompare(b.period));
}

function monthlyRows(records, useOriginal) {
  let previous;
  return records.map(record => {
    const row = { ...record };
    if (record.original == null || (!useOriginal && record.detail != null)) {
      row.total = record.detail;
      row.institutions = record.saved ?? {};
      row.change_amount = previous == null || row.total == null ? null : row.total - previous;
      row.change_rate = !previous || row.change_amount == null ? null : row.change_amount / previous;
    }
    if (previous == null) {
      row.change_amount = null;
      row.change_rate = null;
    }
    if (row.total != null) previous = row.total;
    return row;
  });
}

function average(rows) {
  const values = rows.map(row => row.change_rate).filter(Number.isFinite);
  return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
}

export default function AssetSummary() {
  const [records, setRecords] = useState(null);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [newYear, setNewYear] = useState("");
  const original = params.get("source") !== "saved";
  function filter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }
  const [compare, setCompare] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      userInstitutionInputApi.getImportedSummary(),
      userInstitutionInputApi.getAllUserInstitutionInputs(),
    ]).then(([summary, inputs]) => {
      if (!Array.isArray(summary.data) || !Array.isArray(inputs.data)) throw new Error();
      if (active) setRecords(combinePeriods(summary.data, inputs.data));
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  const years = [...new Set(records?.map(row => row.period.slice(0, 4)))];
  const year = years.includes(params.get("year")) ? params.get("year") : "";
  const rows = monthlyRows(records ?? [], original).filter(row => row.period.startsWith(year));
  const available = new Set(rows.flatMap(row => Object.keys(row.institutions)));
  const banks = [...new Set([...sheetBanks, ...available])];
  const mismatches = rows.filter(row => row.detail != null && row.original != null && row.detail !== row.original);
  const currentYear = new Date().getFullYear();
  const options = [...new Set([...years, ...Array.from({ length: 41 }, (_, i) => String(currentYear + i - 20))])].sort().reverse();
  const firstRecord = records?.find(row => row.period.startsWith(newYear) && row.hasDetail)
    ?? records?.find(row => row.period.startsWith(newYear));
  const originals = Object.fromEntries((records ?? [])
    .filter(row => !row.hasDetail && row.original != null)
    .map(row => [row.period.slice(0, 7), row.original]));
  function destination(row) {
    const period = row.period.slice(0, 7);
    return {
      to: "/asset-input/" + period.replace("-", "/"),
      state: { filter: params.toString(), originals },
    };
  }

  function download() {
    setDownloadFailed(false);
    try {
      const totalColumn = banks.length + 1;
      const sheet = XLSX.utils.aoa_to_sheet([
        ["기간", "은행 - 증권", ...Array(Math.max(0, banks.length - 1)).fill(null),
          "합계", "증감", "증감률", "평균 증감률"],
        [null, ...banks, null, null, null, average(rows)],
        ...rows.map(row => [row.period.slice(0, 7), ...banks.map(bank => row.institutions[bank]),
          row.total, row.change_amount, row.change_rate]),
      ]);
      const vertical = c => ({ s: { r: 0, c }, e: { r: 1, c } });
      sheet["!merges"] = [vertical(0), vertical(totalColumn), vertical(totalColumn + 1), vertical(totalColumn + 2)];
      if (banks.length > 1) sheet["!merges"].push({ s: { r: 0, c: 1 }, e: { r: 0, c: banks.length } });
      sheet["!cols"] = Array.from({ length: banks.length + 5 }, (_, index) => ({
        wch: index === 0 ? 12 : index < totalColumn ? 28 : 18,
      }));
      for (const [address, cell] of Object.entries(sheet)) {
        if (cell.t !== "n") continue;
        cell.z = XLSX.utils.decode_cell(address).c >= totalColumn + 2 ? "0.00%" : "#,##0";
      }
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, sheet, "통합");
      if (compare) {
        const differences = XLSX.utils.aoa_to_sheet([
          ["기간", "월말 상세 합계", "원본 합계", "상세 − 원본"],
          ...rows.map(row => [row.period.slice(0, 7), row.detail, row.original,
            row.detail == null || row.original == null ? null : row.detail - row.original]),
        ]);
        differences["!cols"] = Array(4).fill({ wch: 20 });
        XLSX.utils.book_append_sheet(book, differences, "합계 비교");
      }
      XLSX.writeFile(book, "통합자산_" + (year || "전체") + ".xlsx");
    } catch {
      setDownloadFailed(true);
    }
  }

  return (
    <section className="admin-page-layout admin-list-layout asset-input-page">
      <h2>자산 입력</h2>
      <section className="m3-card search-section">
        <h3>검색 조건</h3>
        <div className="form-row">
          <CommonSelect id="asset-filter-year" label="조회 연도" value={year}
            showPlaceholder={false} onChange={event => filter("year", event.target.value)}
            options={[{ value: "", label: "전체" }, ...years.map(value => ({ value, label: value + "년" }))]} />
          <CommonSelect id="asset-filter-source" label="집계 기준" value={original ? "" : "saved"}
            showPlaceholder={false} onChange={event => filter("source", event.target.value)}
            options={[{ value: "", label: "통합 원본 우선" }, { value: "saved", label: "저장 내역 우선" }]} />
        </div>
        <div className="form-actions">
          <CrudButtons canSave={false} onSearch={() => {
            setFailed(false);
            setRecords(null);
            setAttempt(n => n + 1);
          }} onReset={() => {
            setParams({}, { replace: true });
            setCompare(false);
          }} />
        </div>
      </section>
      <CommonModal className="registration-modal" open={!!newYear} title="등록" onClose={() => setNewYear("")}>
        <form className="asset-new-year" onSubmit={event => {
          event.preventDefault();
          const { to, state } = destination(firstRecord ?? { period: newYear + "-01" });
          navigate(to, { state });
        }}>
          <label htmlFor="asset-year">연도 선택</label>
          <select className="select" id="asset-year" value={newYear} onChange={event => setNewYear(event.target.value)}>
            {options.map(value => <option key={value} value={value}>{value}년{years.includes(value) ? " · 기록 있음" : ""}</option>)}
          </select>
          <p>{firstRecord?.hasDetail ? "저장된 내역을 불러옵니다. 기존 입력값은 유지됩니다."
            : firstRecord ? "통합 원본만 있는 연도입니다. 월별 상세 내역을 입력할 수 있습니다."
            : "1월부터 새로 입력합니다. 저장 전에는 목록에 추가되지 않습니다."}</p>
          <div className="form-actions">
            <button type="submit" className="btn btn-register">{firstRecord?.hasDetail ? "불러오기" : "입력 시작"}</button>
            <button type="button" className="btn btn-reset" onClick={() => setNewYear("")}>취소</button>
          </div>
        </form>
      </CommonModal>
      <section className="m3-card result-section">
        <div className="table-header-panel">
          <h3>자산 목록 (총 {rows.length}건)</h3>
          <div className="table-header-actions">
            <button type="button" className="btn btn-primary" disabled={!records}
              onClick={() => setNewYear(year || String(currentYear))}>등록</button>
            <button type="button" className="btn btn-download" disabled={!rows.length} onClick={download}>
              엑셀 다운로드
            </button>
          </div>
        </div>
      {downloadFailed && <p role="alert">엑셀 파일을 만들지 못했습니다.</p>}
      {failed ? <div role="alert" className="asset-input-alert">통합 내역을 불러오지 못했습니다.
        <Button onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>다시 시도</Button>
      </div> : !records ? <p role="status">통합 내역을 불러오는 중입니다.</p> :
        !rows.length ? <p>저장된 통합 내역이 없습니다.</p> : <>
          <div className="asset-summary-toolbar">
            <label className="asset-year-search">
              <input type="checkbox" checked={compare} onChange={event => setCompare(event.target.checked)} />
              합계 비교
            </label>
            <span className="asset-summary-count" role="status">평균 증감률 <strong>{rate(average(rows))}</strong>
              {compare && " · 합계 차이 " + mismatches.length + "개월"}
            </span>
          </div>
          <div className="table-wrapper asset-history" tabIndex={0} role="region" aria-label="통합 자산 표">
            <table className="table">
              <thead>
                <tr>
                  <th rowSpan={2} scope="col">기간</th>
                  {banks.length > 0 && <th colSpan={banks.length} scope="colgroup">은행 · 증권</th>}
                  {["합계", "증감", "증감률"].map(name => <th key={name} rowSpan={2} scope="col">{name}</th>)}
                  {compare && <th colSpan={3} scope="colgroup">합계 비교</th>}
                  <th rowSpan={2} scope="col" className="table-actions-heading">수정</th>
                </tr>
                <tr>
                  {banks.map(name => <th key={name} scope="col">{name}</th>)}
                  {compare && ["월말 상세 합계", "원본 합계", "상세 − 원본"].map(name =>
                    <th key={name} scope="col">{name}</th>)}
                </tr>
              </thead>
              <tbody>{rows.map(row => {
                const key = row.period.slice(0, 7);
                const { detail } = row;
                const { to, state } = destination(row);
                const difference = detail == null || row.original == null ? null : detail - row.original;
                return <tr key={key} onClick={event => {
                  if (!event.target.closest("a, button") && !window.getSelection()?.toString()) navigate(to, { state });
                }}>
                  <th scope="row"><Link to={to} state={state}>{key} <ChevronRight size={14} aria-hidden /></Link></th>
                  {banks.map(bank => <td key={bank}>{display(row.institutions[bank])}</td>)}
                  <td className="asset-history-total"><strong>{display(row.total)}</strong></td>
                  <td>{display(row.change_amount)}</td>
                  <td>{rate(row.change_rate)}</td>
                  {compare && <>
                    <td>{display(detail)}</td>
                    <td>{display(row.original)}</td>
                    <td className={difference ? "different" : ""}>{display(difference)}</td>
                  </>}
                  <td className="table-actions-cell">
                    <button type="button" className="btn btn-edit" aria-label={key + " 수정"}
                      onClick={() => navigate(to, { state })}>수정</button>
                  </td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          <small className="asset-footnote">단위 원 · 기간을 선택하면 월별 상세 내역을 확인할 수 있습니다.</small>
        </>}
      </section>
    </section>
  );
}
