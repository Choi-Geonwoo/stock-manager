/**
 * Nation 화면의 사용자 인터페이스를 렌더링한다.
 */

import { useState } from "react";
import {
  CrudButtons,
  CommonInput,
  CommonSelect,
  CommonTable,
  CommonModal,
} from "../../components";

/**
 * 국가 코드의 검색, 등록 및 목록 관리 화면을 렌더링한다.
 * @param {object} props 국가 데이터와 검색·저장 핸들러
 */
export default function NationView({
  nations,
  searchNtncd,
  setSearchNtncd,
  searchNtnnm,
  setSearchNtnnm,
  searchUseyn,
  setSearchUseyn,
  form,
  setForm,
  search,
  save,
  remove,
  resetForm,
  resetSearch,
  headers,
}) {
  const [registrationOpen, setRegistrationOpen] = useState(false);

  const openRegistration = () => {
    resetForm();
    setRegistrationOpen(true);
  };

  const closeRegistration = () => {
    resetForm();
    setRegistrationOpen(false);
  };

  const submitRegistration = async () => {
    if (await save()) setRegistrationOpen(false);
  };

  return (
    <div className="admin-page-layout admin-list-layout">
      <h2>국가 관리</h2>

      <div className="m3-card search-section">
        <h3>검색 조건</h3>

        <div className="form-row">
          <CommonSelect label="사용여부" value={searchUseyn} onChange={(e) => setSearchUseyn(e.target.value)} options={[{ value: "Y", label: "사용" }, { value: "N", label: "미사용" }]} />
          <CommonInput label="국가코드" placeholder="국가코드" value={searchNtncd} onChange={(e) => setSearchNtncd(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} />
          <CommonInput label="국가명" placeholder="국가명" value={searchNtnnm} onChange={(e) => setSearchNtnnm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} />
        </div>

        <div className="form-actions">
            <button
              className="btn btn-search"
              onClick={search}
            >
              검색
            </button>

            <button
              className="btn btn-reset"
              onClick={resetSearch}
            >
              초기화
            </button>
        </div>
      </div>

      <div className="m3-card result-section">
        <div className="table-header-panel">
          <h3>국가 목록 (총 {nations.length}건)</h3>
          <button type="button" className="btn btn-primary" onClick={openRegistration}>
            등록
          </button>
        </div>

        <CommonTable
          headers={headers}
          rows={nations}
          rowKey="ntninfo_no"
          onEdit={({ ntninfo_no, ntncd, ntnnm, useyn }) => {
            setForm({ ntninfo_no, ntncd, ntnnm, useyn });
            setRegistrationOpen(true);
          }}
          onDelete={remove}
        />
      </div>

      <CommonModal
        open={registrationOpen}
        title={form.ntninfo_no ? "국가 수정" : "국가 등록"}
        className="registration-modal"
        onClose={closeRegistration}
      >
        <div className="register-modal-form">
          <div className="register-modal-fields">
            <CommonSelect
              label="사용여부"
              value={form.useyn}
              onChange={(e) => setForm({ ...form, useyn: e.target.value })}
              options={[
                { value: "Y", label: "사용" },
                { value: "N", label: "미사용" },
              ]}
              showPlaceholder={false}
            />
            <CommonInput
              label="국가코드"
              placeholder="국가코드"
              value={form.ntncd}
              readOnly={Boolean(form.ntninfo_no)}
              onChange={(e) => setForm({ ...form, ntncd: e.target.value })}
            />
            <CommonInput
              label="국가명"
              placeholder="국가명"
              value={form.ntnnm}
              onChange={(e) => setForm({ ...form, ntnnm: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <CrudButtons
              saveLabel={form.ntninfo_no ? "수정" : "등록"}
              onSave={submitRegistration}
              onReset={closeRegistration}
              canSearch={false}
              resetLabel="취소"
            />
          </div>
        </div>
      </CommonModal>
    </div>
  );
}