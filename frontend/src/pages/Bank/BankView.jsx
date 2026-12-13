/**
 * Bank 화면의 사용자 인터페이스를 렌더링한다.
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
 * 은행·증권의 검색, 등록 및 목록 관리 화면을 렌더링한다.
 * @param {object} props 은행 데이터와 검색·저장 핸들러
 */
export default function BankView({
  banks,
  form,
  setForm,
  searchCode,
  setSearchCode,
  searchName,
  setSearchName,
  searchUseyn,
  setSearchUseyn,
  search,
  save,
  remove,
  resetForm,
  loadBanks,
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
      <h2>은행·증권 관리</h2>

      <div className="m3-card search-section">
        <h3>검색 조건</h3>

        <div className="form-row">
          <CommonSelect
            label="사용여부"
            value={searchUseyn}
            onChange={(e) => setSearchUseyn(e.target.value)}
            options={[
              { value: "Y", label: "사용" },
              { value: "N", label: "미사용" },
            ]}
              showPlaceholder={true}
          />

          <CommonInput
            label="은행·증권명"
            placeholder="은행·증권명"
            value={searchName}
            onChange={(e) =>
              setSearchName(
                e.target.value
              )
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                search();
              }
            }}
          />

          <CommonInput
            label="은행코드"
            placeholder="은행코드"
            value={searchCode}
            onChange={(e) =>
              setSearchCode(
                e.target.value
              )
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                search();
              }
            }}
          />
        </div>

        <div className="form-actions">
          <CrudButtons
            canSearch
            canSave={false}
            onSearch={search}
            onReset={() => {
              setSearchUseyn("");
              setSearchCode("");
              setSearchName("");
              loadBanks();
            }}
          />
        </div>
      </div>

      <div className="m3-card result-section">
        <div className="table-header-panel">
          <h3>은행·증권 목록 (총 {banks.length}건)</h3>
          <button type="button" className="btn btn-primary" onClick={openRegistration}>
            등록
          </button>
        </div>

        <CommonTable
          headers={headers}
          rows={banks}
          rowKey="bninfr_no"
          onEdit={({ bninfr_no, bncd, bnnm, useyn }) => {
            setForm({ bninfr_no, bncd, bnnm, useyn });
            setRegistrationOpen(true);
          }}
          onDelete={remove}
        />
      </div>

      <CommonModal
        open={registrationOpen}
        title={form.bninfr_no ? "은행·증권 수정" : "은행·증권 등록"}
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
              label="은행·증권명"
              value={form.bnnm}
              onChange={(e) => setForm({ ...form, bnnm: e.target.value })}
            />
            <CommonInput
              label="은행코드"
              value={form.bncd}
              readOnly={Boolean(form.bninfr_no)}
              onChange={(e) => setForm({ ...form, bncd: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <CrudButtons
              saveLabel={form.bninfr_no ? "수정" : "등록"}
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