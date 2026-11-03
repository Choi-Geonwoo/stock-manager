/**
 * UserInstitutionInput 화면의 사용자 인터페이스를 렌더링한다.
 * 참고: backend/tests/20261015.html 의 5열 그리드 레이아웃 활용
 */

import { useState, useCallback, useEffect } from "react";
import {
  CrudButtons,
  CommonInput,
  CommonSelect,
  CommonTable,
} from "../../components";

/**
 * 자산 입력의 검색, 등록 및 목록 관리 화면을 렌더링한다.
 * @param {object} props 자산 입력 데이터와 검색·저장 핸들러
 */
export default function UserInstitutionInputView({
  inputs,
  loading,
  banks,
  categories,
  searchUserId,
  setSearchUserId,
  searchBncd,
  setSearchBncd,
  searchCategory,
  setSearchCategory,
  searchRegYear,
  setSearchRegYear,
  page,
  setPage,
  size,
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
  // 카드 그리드 상태 (참고 HTML의 5열 그리드)
  const [cardRows, setCardRows] = useState([]);
  const [cardValues, setCardValues] = useState({});

  // 초기 카드 데이터 생성 (기존 inputs 데이터 활용)
  useEffect(() => {
    if (inputs.length > 0 && cardRows.length === 0) {
      initializeCardRows(inputs);
    }
  }, [inputs]);

  const initializeCardRows = (data) => {
    const rows = [];
    // 5개씩 그룹화
    for (let i = 0; i < data.length; i += 5) {
      const rowCards = data.slice(i, i + 5);
      rows.push(rowCards);
    }
    setCardRows(rows);
  };

  const handleAddRow = useCallback(() => {
    // 새 행에 5개의 빈 카드 추가
    const newRow = Array.from({ length: 5 }, (_, idx) => ({
      id: `new-${Date.now()}-${idx}`,
      isNew: true,
      header: `카드 ${cardRows.length * 5 + idx + 1}`,
      data: [{}, {}, {}, {}], // 4개 데이터 행
    }));
    setCardRows((prev) => [...prev, newRow]);
  }, [cardRows.length]);

  const handleCardValueChange = useCallback((rowIndex, cardIndex, fieldIndex, value) => {
    setCardValues((prev) => ({
      ...prev,
      [`${rowIndex}-${cardIndex}-${fieldIndex}`]: value,
    }));
  }, []);

  const calculateCardSum = useCallback((rowIndex, cardIndex) => {
    let sum = 0;
    for (let i = 0; i < 4; i++) {
      const val = cardValues[`${rowIndex}-${cardIndex}-${i}`];
      if (val !== undefined && val !== "") {
        sum += Number(val) || 0;
      }
    }
    return sum;
  }, [cardValues]);

  // 기존 테이블 뷰용: 연도별/기관별 그룹핑
  const groupedByYear = inputs.reduce((acc, item) => {
    const year = item.reg_year || "기타";
    if (!acc[year]) acc[year] = [];
    acc[year].push(item);
    return acc;
  }, {});

  const sortedYears = Object.keys(groupedByYear).sort((a, b) => b.localeCompare(a));

  return (
    <div className="admin-page-layout" style={{ display: "flex", flexDirection: "column" }}>
      <h2>자산 입력</h2>

      {/* 검색 섹션 */}
      <div className="m3-card search-section" style={{ order: 2 }}>
        <h3>자산 입력 검색</h3>

        <div className="form-row">
          <CommonSelect
            label="연도"
            value={searchRegYear}
            onChange={(e) => setSearchRegYear(e.target.value)}
            options={[
              { value: "", label: "전체" },
              { value: "2026", label: "2026" },
              { value: "2025", label: "2025" },
              { value: "2024", label: "2024" },
              { value: "2023", label: "2023" },
            ]}
          />
          <CommonSelect
            label="은행/증권"
            value={searchBncd}
            onChange={(e) => setSearchBncd(e.target.value)}
            options={[
              { value: "", label: "전체" },
              ...banks.map((b) => ({ value: b.bninfr_no, label: b.bnnm })),
            ]}
          />
          <CommonSelect
            label="카테고리"
            value={searchCategory}
            onChange={(e) => setSearchCategory(e.target.value)}
            options={[
              { value: "", label: "전체" },
              ...categories.map((c) => ({ value: c.itemCat_no, label: c.cat_nm })),
            ]}
          />
          <CommonInput
            label="사용자 ID"
            placeholder="사용자 ID"
            value={searchUserId}
            onChange={(e) => setSearchUserId(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
          />
        </div>

        <div className="form-actions">
          <button className="btn btn-primary" onClick={search}>
            검색
          </button>
          <button className="btn btn-gray" onClick={resetSearch}>
            초기화
          </button>
        </div>
      </div>

      {/* 등록/수정 섹션 */}
      <div className="m3-card register-section" style={{ order: 1 }}>
        <h3>{editingId ? "자산 입력 수정" : "자산 입력 등록"}</h3>

        <div className="form-row">
          <CommonInput
            label="사용자 ID"
            placeholder="사용자 ID"
            value={form.user_id}
            onChange={(e) => setForm({ ...form, user_id: e.target.value })}
            disabled={editingId}
          />
          <CommonSelect
            label="은행/증권"
            value={form.bninfr_no}
            onChange={(e) => setForm({ ...form, bninfr_no: e.target.value })}
            options={banks.map((b) => ({ value: b.bninfr_no, label: b.bnnm }))}
            showPlaceholder={true}
            placeholder="은행/증권 선택"
          />
          <CommonSelect
            label="항목/카테고리"
            value={form.item_cat_no}
            onChange={(e) => setForm({ ...form, item_cat_no: e.target.value })}
            options={categories.map((c) => ({ value: c.itemCat_no, label: c.cat_nm }))}
            showPlaceholder={true}
            placeholder="카테고리 선택"
          />
          <CommonInput
            label="입력값 (계좌번호, 잔액, 별칭 등)"
            placeholder="입력값"
            value={form.input_value}
            onChange={(e) => setForm({ ...form, input_value: e.target.value })}
          />
        </div>

        <div className="form-row">
          <CommonInput
            label="연도"
            placeholder="연도 (예: 2026)"
            value={form.reg_year}
            onChange={(e) => setForm({ ...form, reg_year: e.target.value })}
            type="text"
            maxLength={4}
          />
          <CommonInput
            label="기준일자 (납입일, 만기일 등)"
            placeholder="기준일자"
            value={form.base_date}
            onChange={(e) => setForm({ ...form, base_date: e.target.value })}
            type="date"
          />
          <CommonInput
            label="표시 순서"
            placeholder="순서"
            value={form.display_order}
            onChange={(e) =>
              setForm({ ...form, display_order: Number(e.target.value) || 0 })
            }
            type="number"
            style={{ width: "100px" }}
          />
        </div>

        <div className="form-actions">
          <CrudButtons onSave={save} onReset={resetForm} canSearch={false} />
        </div>
      </div>

      {/* 카드 그리드 뷰 (참고 HTML의 5열 그리드 스타일) */}
      <div className="m3-card result-section" style={{ order: 3 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3>자산 입력 카드 뷰 (총 {totalCount}건)</h3>
          <button
            className="btn btn-primary"
            onClick={handleAddRow}
            style={{ padding: "9px 16px", fontSize: 14 }}
          >
            + 추가
          </button>
        </div>

        <div id="container" style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%" }}>
          {cardRows.map((rowCards, rowIndex) => (
            <div
              key={`grid-row-${rowIndex}`}
              className="table-row"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
                gap: 12,
                width: "100%",
              }}
            >
              {rowCards.map((card, cardIndex) => {
                const globalCardIndex = rowIndex * 5 + cardIndex;
                const cardId = card.id || `card-${globalCardIndex}`;
                const headerTitle = card.header || `카드 ${globalCardIndex + 1}`;
                
                return (
                  <div
                    key={cardId}
                    className="table"
                    style={{
                      minWidth: 0,
                      overflow: "hidden",
                      border: "1px solid #e2e5e9",
                      borderRadius: 8,
                      background: "#fff",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <div
                      className="header"
                      style={{
                        padding: "12px 6px",
                        background: "#f1f3f5",
                        borderBottom: "1px solid #e2e5e9",
                        textAlign: "center",
                        fontSize: "14px",
                        fontWeight: 600,
                      }}
                    >
                      {headerTitle}
                    </div>

                    <div className="data-rows" style={{ flex: 1 }}>
                      {Array.from({ length: 4 }).map((_, dataIdx) => (
                        <div
                          key={`row-${cardId}-${dataIdx}`}
                          className="data-row"
                          style={{
                            display: "flex",
                            borderBottom: "1px solid #f0f1f3",
                          }}
                        >
                          <div
                            className="cell"
                            style={{
                              width: "50%",
                              minWidth: 0,
                              padding: "9px 8px",
                              borderRight: "1px solid #f0f1f3",
                              fontSize: "13px",
                            }}
                          >
                            {dataIdx + 1}
                          </div>
                          <div
                            className="cell"
                            style={{
                              width: "50%",
                              minWidth: 0,
                              padding: "9px 8px",
                              fontSize: "13px",
                            }}
                          >
                            <input
                              type="number"
                              value={cardValues[`${rowIndex}-${cardIndex}-${dataIdx}`] || (card.data?.[dataIdx]?.value || 0)}
                              onChange={(e) =>
                                handleCardValueChange(rowIndex, cardIndex, dataIdx, e.target.value)
                              }
                              style={{
                                width: "100%",
                                minWidth: 0,
                                padding: "5px",
                                border: "1px solid #e0e3e7",
                                borderRadius: "4px",
                                outline: "none",
                                fontSize: "13px",
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="total" style={{
                      padding: "10px 6px",
                      background: "#fafafa",
                      borderBottom: "1px solid #e2e5e9",
                      textAlign: "center",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}>
                      합계: <span>{calculateCardSum(rowIndex, cardIndex)}</span>
                    </div>

                    <div className="footer" style={{
                      padding: "9px 6px",
                      background: "#fff",
                      color: "#888",
                      textAlign: "center",
                      fontSize: "12px",
                    }}>
                      기준일자 / 등록일 입력
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          {cardRows.length === 0 && (
            <div style={{ textAlign: "center", padding: 40, color: "#888" }}>
              데이터가 없습니다. "+ 추가" 버튼을 눌러 카드를 생성하세요.
            </div>
          )}
        </div>

        {/* 기존 테이블 뷰 유지 */}
        <div style={{ marginTop: 32 }}>
          <h4 style={{ marginBottom: 12, borderTop: "1px solid #eee", paddingTop: 16 }}>
            테이블 뷰
          </h4>
          <CommonTable
            headers={headers}
            rows={inputs}
            rowKey="input_no"
            onEdit={edit}
            onDelete={remove}
            loading={loading}
          />
        </div>
      </div>
    </div>
  );
}