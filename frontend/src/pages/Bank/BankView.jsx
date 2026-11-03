/**
 * Bank 화면의 사용자 인터페이스를 렌더링한다.
 */

import {
  CrudButtons,
  CommonInput,
  CommonSelect,
  CommonTable,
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
  return (
    <div className="admin-page-layout" style={{ display: "flex", flexDirection: "column" }}>
      <h2>은행·증권 관리</h2>

      <div className="m3-card search-section" style={{ order: 2 }}>
        <h3>은행·증권 검색</h3>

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

      <div className="m3-card register-section" style={{ order: 1 }}>
        <h3>
          은행·증권 등록
        </h3>

        <div className="form-row">
          <CommonSelect
            label="사용여부"
            value={form.useyn}
            onChange={(e) =>
              setForm({
                ...form,
                useyn: e.target.value,
              })
            }
            options={[
              { value: "Y", label: "사용" },
              { value: "N", label: "미사용" },
            ]}
            showPlaceholder={false}
          />

          <CommonInput
            label="은행·증권명"
            value={form.bnnm}
            onChange={(e) =>
              setForm({
                ...form,
                bnnm: e.target.value,
              })
            }
          />

          <CommonInput
            label="은행코드"
            value={form.bncd}
            onChange={(e) =>
              setForm({
                ...form,
                bncd:
                  e.target.value,
              })
            }
          />

        </div>

        <div className="form-actions">
          <CrudButtons
            onSave={save}
            onReset={resetForm}
            canSearch={false}
          />
        </div>
      </div>

      <div className="m3-card result-section" style={{ order: 3 }}>
        <div className="table-header-panel">
          <h3>은행·증권 목록 (총 {banks.length}건)</h3>
        </div>

        <CommonTable
          headers={headers}
          rows={banks}
          rowKey="bninfr_no"
          onDelete={remove}
        />
      </div>

    </div>
  );
}