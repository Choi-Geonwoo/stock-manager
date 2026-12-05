/**
 * Trade 화면의 사용자 인터페이스를 렌더링한다.
 */

import { useState } from "react";
import {
  CrudButtons,
  CommonInput,
  CommonSelect,
  CommonTable,
  CommonPagination,
  CommonExcelDownloadButton,
  CommonModal,
} from "../../components";

import { formatCurrency } from "../../utils/comUtils";

/**
 * 거래 내역의 검색, 등록·수정 및 목록 화면을 렌더링한다.
 * @param {object} props 거래 데이터와 검색·저장 핸들러
 */
export default function TradeView({
  banks,
  stocks,

  page,
  total,
  pageSize,

  searchForm,
  setSearchForm,

  form,
  setForm,
  editingId,

  handleSearch,
  handleSearchAll,

  save,
  edit,
  cancelEdit,
  remove,

  loadTrades,

  computedTrades,
  fetchAllTradesForDownload,
}) {
  const [registrationOpen, setRegistrationOpen] = useState(false);

  const openRegistration = () => {
    cancelEdit();
    setRegistrationOpen(true);
  };

  const closeRegistration = () => {
    cancelEdit();
    setRegistrationOpen(false);
  };

  const openEdit = (trade) => {
    edit(trade);
    setRegistrationOpen(true);
  };

  const submitRegistration = async () => {
    if (await save()) setRegistrationOpen(false);
  };

  const tableHeaders = [
    {
      key: "row_index",
      label: "순번",
    },
    {
      key: "dlngymd",
      label: "거래일",
      /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
      render: (val) =>
        val && val.length === 8
          ? val.replace(
              /(\d{4})(\d{2})(\d{2})/,
              "$1-$2-$3"
            )
          : val,
    },
    {
      key: "bnnm",
      label: "은행·증권명",
    },
    {
      key: "stcknm",
      label: "종목명",
    },
    {
      key: "dlngamt",
      label: "거래금액",
      /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
      render: (val, row) =>
        formatCurrency(val, row.ntnnm || row.ntncd)
    },
    {
      key: "clsf",
      label: "구분",
      /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
      render: (val) => {
        if (val === "4") return "ISA계좌";
        if (val === "3") return "일반계좌";
        if (val === "2") return "퇴직연금";
        if (val === "1") return "연금저축";
        return val;
      },
    },
    {
      key: "byngyn",
      label: "매수여부",
      /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
      render: (val) =>
        val === "Y"
          ? "매수"
          : "매도",
    },
    {
      key: "stckcnt",
      label: "주식수",
      /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
      render: (val) =>
        val
          ? Number(val).toLocaleString()
          : "0",
    },
  ];

  const excelHeaders = tableHeaders.map(({ key, label }) => ({ key, label }));

  return (
    <div className="admin-page-layout admin-list-layout">
      <h2>거래 내역</h2>

      <div className="m3-card search-section">
        <h3>거래 내역 검색</h3>

        <div className="form-row">
          <CommonInput
            label="시작일"
            type="date"
            value={searchForm.startDate}
            onChange={(e) =>
              setSearchForm({
                ...searchForm,
                startDate: e.target.value,
              })
            }
          />

          <CommonInput
            label="종료일"
            type="date"
            value={searchForm.endDate}
            onChange={(e) =>
              setSearchForm({
                ...searchForm,
                endDate: e.target.value,
              })
            }
          />

          <CommonSelect
            label="은행·증권"
            value={searchForm.bncd}
            onChange={(e) =>
              setSearchForm({
                ...searchForm,
                bncd: e.target.value,
              })
            }
            options={banks.map((b) => ({
              value: b.bncd || b[1],
              label: b.bnnm
                ? `${b.bncd} - ${b.bnnm}`
                : `${b[1]} - ${b[2]}`,
            }))}
          />
          <CommonSelect
            label="항목구분"
            value={searchForm.clsf}
            onChange={(e) =>
              setSearchForm({
                ...searchForm,
                clsf: e.target.value,
              })
            }
            options={[
              {
                value: "4",
                label: "ISA계좌",
              },
              {
                value: "3",
                label: "일반계좌",
              },
              {
                value: "2",
                label: "퇴직연금",
              },
              {
                value: "1",
                label: "연금저축",
              },
            ]}
          />

          <CommonSelect
            label="매수여부"
            value={searchForm.byngyn}
            onChange={(e) =>
              setSearchForm({
                ...searchForm,
                byngyn: e.target.value,
              })
            }
            options={[
              {
                value: "Y",
                label: "매수",
              },
              {
                value: "N",
                label: "매도",
              },
            ]}
          />

          <CommonInput
            label="주식명"
            placeholder="주식명"
            value={searchForm.stcknm}
            onChange={(e) =>
              setSearchForm({
                ...searchForm,
                stcknm: e.target.value,
              })
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSearch();
              }
            }}
          />
        </div>

        <div
          className="form-actions"
          style={{ marginTop: "20px" }}
        >
          <button
            className="btn btn-primary"
            onClick={handleSearch}
          >
            검색
          </button>

          <button
            className="btn btn-gray"
            onClick={handleSearchAll}
          >
            초기화
          </button>
        </div>
      </div>

      <div className="m3-card result-section">
        <div
          className="table-header-panel"
          style={{
            marginBottom: "16px",
          }}
        >
          <h3>주식 거래 목록 (총 {total}건 / {page}페이지)</h3>
          <div className="table-header-actions">
            <button type="button" className="btn btn-primary" onClick={openRegistration}>
              등록
            </button>
            <CommonExcelDownloadButton
              rows={computedTrades}
              headers={excelHeaders}
              fileName={`거래_내역_${new Date().toISOString().slice(0, 10)}.xlsx`}
              sheetName="거래 내역"
              disabled={computedTrades.length === 0}
              fetchRows={fetchAllTradesForDownload}
            />
          </div>
        </div>

        <CommonTable
          rowKey="trade_no"
          headers={tableHeaders}
          rows={computedTrades}
          onEdit={openEdit}
          onDelete={remove}
        />

        <CommonPagination
          page={page}
          total={total}
          pageSize={pageSize}
          onChange={(targetPage) =>
            loadTrades(targetPage, searchForm)
          }
        />
      </div>

      <CommonModal
        open={registrationOpen}
        title={editingId ? "거래 내역 수정" : "거래 내역 등록"}
        className="registration-modal"
        onClose={closeRegistration}
      >
        <div className="register-modal-form">
          <div className="register-modal-fields">
            <CommonInput
              label="거래일"
              type="date"
              value={form.dlngymd}
              onChange={(e) => setForm({ ...form, dlngymd: e.target.value })}
            />
            <CommonSelect
              label="은행·증권"
              value={form.bncd}
              onChange={(e) => setForm({ ...form, bncd: e.target.value })}
              options={banks.map((b) => ({
                value: b.bncd || b[1],
                label: b.bnnm ? `${b.bncd} - ${b.bnnm}` : `${b[1]} - ${b[2]}`,
              }))}
              showPlaceholder={true}
            />
            <CommonSelect
              label="티커"
              value={form.stcktea}
              onChange={(e) => setForm({ ...form, stcktea: e.target.value })}
              options={stocks.map((s) => ({
                value: s.stcktea || s[2],
                label: s.stcknm ? `${s.stcktea} - ${s.stcknm}` : `${s[2]} - ${s[3]}`,
              }))}
              showPlaceholder={true}
            />
            <CommonSelect
              label="항목구분"
              value={form.clsf}
              onChange={(e) => setForm({ ...form, clsf: e.target.value })}
              options={[
                { value: "4", label: "ISA계좌" },
                { value: "3", label: "일반계좌" },
                { value: "2", label: "퇴직연금" },
                { value: "1", label: "연금저축" },
              ]}
              showPlaceholder={true}
            />
            <CommonSelect
              label="매수여부"
              value={form.byngyn}
              onChange={(e) => setForm({ ...form, byngyn: e.target.value })}
              options={[
                { value: "Y", label: "매수" },
                { value: "N", label: "매도" },
              ]}
              showPlaceholder={false}
            />
            <CommonInput
              label="거래금액"
              placeholder="거래금액"
              value={form.dlngamt}
              onChange={(e) => setForm({ ...form, dlngamt: e.target.value })}
            />
            <CommonInput
              label="주식수"
              placeholder="주식수"
              value={form.stckcnt}
              onChange={(e) => setForm({ ...form, stckcnt: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <CrudButtons
              onSave={submitRegistration}
              onReset={closeRegistration}
              saveLabel={editingId ? "수정" : "등록"}
              canSearch={false}
              resetLabel="취소"
            />
          </div>
        </div>
      </CommonModal>
    </div>
  );
}