/**
 * Stock 화면의 사용자 인터페이스를 렌더링한다.
 */

import { useState } from "react";
import {
  CrudButtons,
  CommonInput,
  CommonSelect,
  CommonTable,
  CommonPagination,
  CommonModal,
} from "../../components";

const ALCTN_OPTIONS = [
  { value: "월", label: "월" },
  { value: "02,05,08,11", label: "02,05,08,11" },
  { value: "03,06,09,12", label: "03,06,09,12" },
  { value: "04,07,10,12", label: "04,07,10,12" },
  { value: "반기", label: "반기" },
  { value: "년", label: "년" },
  { value: "없음", label: "없음" },
];

const USE_OPTIONS = [
  { value: "Y", label: "사용" },
  { value: "N", label: "미사용" },
];

/**
 * 종목의 검색, 등록·수정 및 목록 화면을 렌더링한다.
 * @param {object} props 종목 데이터와 검색·저장 핸들러
 */
export default function StockView({
  nations,
  form,
  setForm,
  searchNtncd,
  setSearchNtncd,
  searchStcktea,
  setSearchStcktea,
  searchAlctn,
  setSearchAlctn,
  searchStcknm,
  setSearchStcknm,
  searchUseyn,
  setSearchUseyn,

  page,
  total,
  pageSize,

  computedStocks,
  headers,

  save,
  editingId,
  edit,
  cancelEdit,
  remove,
  handleSearch,
  loadStocks,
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

  const openEdit = (stock) => {
    edit(stock);
    setRegistrationOpen(true);
  };

  const submitRegistration = async () => {
    if (await save()) setRegistrationOpen(false);
  };

  /** 주식 화면의 사용자 동작을 처리한다. */
  const handleFormChange =
    (field, convert) =>
    (e) => {
      const value = convert
        ? convert(e.target.value)
        : e.target.value;

      setForm((prev) => ({
        ...prev,
        [field]: value,
      }));
    };

  const nationOptions = nations.map((n) => ({
    value: n.ntncd,
    label: `${n.ntncd} - ${n.ntnnm}`,
  }));

  const tickerOptions = Array.from(
    new Set(computedStocks.map((row) => row.stcktea).filter(Boolean))
  ).map((value) => ({ value, label: value }));

  return (
    <div className="admin-page-layout admin-list-layout">
      <h2>주식 관리</h2>

      <div className="m3-card search-section">
        <h3>주식 검색</h3>

        <div className="form-row">
          <div style={{ flex: 1 }}>
            <CommonSelect
              label="국가"
              value={searchNtncd}
              onChange={(e) => setSearchNtncd(e.target.value)}
              options={nationOptions}
            />
          </div>

          <div style={{ flex: 1 }}>
            <CommonSelect
              label="티커"
              value={searchStcktea}
              onChange={(e) => setSearchStcktea(e.target.value.toUpperCase())}
              options={tickerOptions}
            />
          </div>

          <div style={{ flex: 1 }}>
            <CommonSelect
              label="배당주기"
              value={searchAlctn}
              onChange={(e) => setSearchAlctn(e.target.value)}
              options={ALCTN_OPTIONS}
            />
          </div>

          <div style={{ flex: 1 }}>
            <CommonSelect
              label="사용여부"
              value={searchUseyn}
              onChange={(e) => setSearchUseyn(e.target.value)}
              options={[
                { value: "Y", label: "사용" },
                { value: "N", label: "미사용" },
              ]}
            />
          </div>

          <div style={{ flex: 1 }}>
            <CommonInput
              label="주식명"
              placeholder="주식명"
              value={searchStcknm}
              onChange={(e) => setSearchStcknm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSearch();
                }
              }}
            />
          </div>
        </div>

        <div className="form-actions">
          <button
            className="btn btn-search"
            onClick={handleSearch}
          >
            검색
          </button>

          <button
            className="btn btn-reset"
            onClick={() => {
              setSearchNtncd("");
              setSearchStcktea("");
              setSearchAlctn("");
              setSearchStcknm("");
              setSearchUseyn("Y");
              loadStocks(1, {
                ntncd: "",
                stcktea: "",
                alctn: "",
                stcknm: "",
                useyn: "Y",
              });
            }}
          >
            초기화
          </button>
        </div>
      </div>

      <div className="m3-card result-section">
        <div className="table-header-panel">
          <h3>주식 목록 (총 {total}건 / {page}페이지)</h3>
          <button type="button" className="btn btn-primary" onClick={openRegistration}>
            등록
          </button>
        </div>

        <CommonTable
          headers={headers}
          rows={computedStocks}
          rowKey="stckinfo_no"
          onEdit={openEdit}
          onDelete={remove}
        />

        <CommonPagination
          page={page}
          total={total}
          pageSize={pageSize}
          onChange={(targetPage) =>
            loadStocks(targetPage, {
              ntncd: searchNtncd,
              stcktea: searchStcktea,
              alctn: searchAlctn,
              stcknm: searchStcknm,
              useyn: searchUseyn,
            })
          }
        />
      </div>

      <CommonModal
        open={registrationOpen}
        title={editingId ? "주식 수정" : "주식 등록"}
        className="registration-modal"
        onClose={closeRegistration}
      >
        <div className="register-modal-form">
          <div className="register-modal-fields">
            <CommonSelect
              label="국가"
              value={form.ntncd}
              onChange={handleFormChange("ntncd")}
              options={nationOptions}
              showPlaceholder={true}
            />
            <CommonSelect
              label="배당주기"
              value={form.alctn}
              onChange={handleFormChange("alctn")}
              options={ALCTN_OPTIONS}
              showPlaceholder={true}
            />
            <CommonSelect
              label="사용여부"
              value={form.useyn}
              onChange={handleFormChange("useyn")}
              options={USE_OPTIONS}
              showPlaceholder={false}
            />
            <CommonInput
              label="티커"
              placeholder="티커"
              value={form.stcktea}
              onChange={handleFormChange("stcktea", (value) => value.toUpperCase())}
            />
            <CommonInput
              label="주식명"
              placeholder="주식명"
              value={form.stcknm}
              onChange={handleFormChange("stcknm")}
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