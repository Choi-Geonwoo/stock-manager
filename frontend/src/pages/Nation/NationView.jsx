/**
 * Nation 화면의 사용자 인터페이스를 렌더링한다.
 */

import {
  CrudButtons,
  CommonInput,
  CommonSelect,
  CommonTable,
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
  return (
    <div className="admin-page-layout" style={{ display: "flex", flexDirection: "column" }}>
      <h2>국가 관리</h2>

      <div className="m3-card search-section" style={{ order: 2 }}>
        <h3>국가 검색</h3>

        <div className="form-row">
          <CommonSelect label="사용여부" value={searchUseyn} onChange={(e) => setSearchUseyn(e.target.value)} options={[{ value: "Y", label: "사용" }, { value: "N", label: "미사용" }]} />
          <CommonInput label="국가코드" placeholder="국가코드" value={searchNtncd} onChange={(e) => setSearchNtncd(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} />
          <CommonInput label="국가명" placeholder="국가명" value={searchNtnnm} onChange={(e) => setSearchNtnnm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} />
        </div>

        <div className="form-actions">
            <button
              className="btn btn-primary"
              onClick={search}
            >
              검색
            </button>

            <button
              className="btn btn-gray"
              onClick={resetSearch}
            >
              초기화
            </button>
        </div>
      </div>

      <div className="m3-card register-section" style={{ order: 1 }}>
        <h3>국가 등록</h3>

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
              {
                value: "Y",
                label: "사용",
              },
              {
                value: "N",
                label: "미사용",
              },
            ]}
            showPlaceholder={false}
          />

          <CommonInput
            label="국가코드"
            placeholder="국가코드"
            value={form.ntncd}
            onChange={(e) =>
              setForm({
                ...form,
                ntncd: e.target.value,
              })
            }
          />

          <CommonInput
            label="국가명"
            placeholder="국가명"
            value={form.ntnnm}
            onChange={(e) =>
              setForm({
                ...form,
                ntnnm: e.target.value,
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
          <h3>국가 목록 (총 {nations.length}건)</h3>
        </div>

        <CommonTable
          headers={headers}
          rows={nations}
          rowKey="ntninfo_no"
          onDelete={remove}
        />
      </div>
    </div>
  );
}