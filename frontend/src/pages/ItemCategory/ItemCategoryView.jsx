/**
 * ItemCategory 화면의 사용자 인터페이스를 렌더링한다.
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
 * 항목/상품 카테고리의 검색, 등록 및 목록 관리 화면을 렌더링한다.
 * @param {object} props 항목/상품 카테고리 데이터와 검색·저장 핸들러
 */
export default function ItemCategoryView({
  categories,
  loading,
  searchCategoryCode,
  setSearchCategoryCode,
  searchCategoryName,
  setSearchCategoryName,
  searchUseyn,
  setSearchUseyn,
  page,
  setPage,
  totalCount,
  totalPages,
  form,
  setForm,
  editingId,
  search,
  save,
  edit,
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

  const openEdit = (category) => {
    edit(category);
    setRegistrationOpen(true);
  };

  const submitRegistration = async () => {
    if (await save()) setRegistrationOpen(false);
  };

  return (
    <div className="admin-page-layout admin-list-layout">
      <h2>항목·상품 관리</h2>

      <div className="m3-card search-section">
        <h3>항목/상품 검색</h3>

        <div className="form-row">           
          <CommonInput
            label="카테고리 코드"
            placeholder="카테고리 코드"
            value={searchCategoryCode}
            onChange={(e) => setSearchCategoryCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
          />          
          <CommonInput
            label="카테고리명"
            placeholder="카테고리명"
            value={searchCategoryName}
            onChange={(e) => setSearchCategoryName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
          />        
                   
          <CommonSelect
            label="사용여부"
            value={searchUseyn}
            onChange={(e) => setSearchUseyn(e.target.value)}
            options={[{ value: "Y", label: "사용" }, { value: "N", label: "미사용" }]}
          />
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

      <div className="m3-card result-section">
        <div className="table-header-panel">
          <h3>항목/상품 목록 (총 {totalCount}건)</h3>
          <div className="table-header-actions">
            <button type="button" className="btn btn-primary" onClick={openRegistration}>
              등록
            </button>
            {totalPages > 1 && (
              <div className="pagination">
                <button
                className="btn btn-sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                이전
              </button>
              <span style={{ padding: "0 10px" }}>
                {page} / {totalPages}
              </span>
                <button
                className="btn btn-sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                다음
              </button>
              </div>
            )}
          </div>
        </div>

        <CommonTable
          headers={headers}
          rows={categories}
          rowKey="itemCat_no"
          onEdit={openEdit}
          onDelete={remove}
          loading={loading}
        />
      </div>

      <CommonModal
        open={registrationOpen}
        title={editingId ? "항목·상품 수정" : "항목·상품 등록"}
        className="registration-modal"
        onClose={closeRegistration}
      >
        <div className="register-modal-form">
          <div className="register-modal-fields">
            <CommonInput
              label="카테고리명"
              placeholder="카테고리명"
              value={form.cat_nm}
              onChange={(e) => setForm({ ...form, cat_nm: e.target.value })}
            />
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
          </div>
          <div className="form-actions">
            {!editingId && (
              <span className="text-sm text-muted-foreground">
                카테고리 코드는 등록 시 자동 생성됩니다.
              </span>
            )}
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
