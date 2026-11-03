/**
 * 항목/상품 카테고리 화면의 상태와 사용자 동작을 관리한다.
 */

import { useEffect, useState } from "react";
import { itemCategoryApi } from "../../api/item-category/itemCategoryApi";

/** 항목/상품 카테고리 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export function useItemCategory() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchCategoryCode, setSearchCategoryCode] = useState("");
  const [searchCategoryName, setSearchCategoryName] = useState("");
  const [searchUseyn, setSearchUseyn] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [form, setForm] = useState({
    cat_cd: "",
    cat_nm: "",
    useyn: "Y",
  });

  const [editingId, setEditingId] = useState(null);

  /** 항목/상품 카테고리 데이터를 조회하거나 불러온다. */
  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await itemCategoryApi.getItemCategories(page, size, {
        cat_cd: searchCategoryCode.trim(),
        cat_nm: searchCategoryName.trim(),
        useyn: searchUseyn,
      });
      const data = Array.isArray(res.data) ? res.data : [];
      setCategories(data);
      // 전체 개수 추정 (실제로는 별도 count API 필요)
      setTotalCount(data.length);
      setTotalPages(Math.ceil(data.length / size));
    } catch (err) {
      console.error("항목/상품 카테고리 목록 조회 실패:", err);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, [page, searchCategoryCode, searchCategoryName, searchUseyn]);

  /** 현재 조건으로 항목/상품 카테고리 데이터를 검색한다. */
  const search = () => {
    setPage(1);
    loadCategories();
  };

  /** 입력값을 확인하고 항목/상품 카테고리 데이터를 등록/수정한다. */
  const save = async () => {
    if (!form.cat_cd.trim()) {
      alert("카테고리 코드를 입력하세요.");
      return;
    }

    if (!form.cat_nm.trim()) {
      alert("카테고리명을 입력하세요.");
      return;
    }

    try {
      if (editingId) {
        await itemCategoryApi.updateItemCategory(editingId, form);
        alert("수정되었습니다.");
      } else {
        await itemCategoryApi.createItemCategory(form);
        alert("저장되었습니다.");
      }

      resetForm();
      loadCategories();
    } catch (err) {
      console.error("저장 실패:", err);
      alert("저장 중 오류가 발생했습니다.");
    }
  };

  /** 수정 모드로 진입한다. */
  const edit = (category) => {
    setEditingId(category.itemCat_no);
    setForm({
      cat_cd: category.cat_cd,
      cat_nm: category.cat_nm,
      useyn: category.useyn || "Y",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** 식별한 항목/상품 카테고리 데이터를 삭제한다. */
  const remove = async (id) => {
    const ok = confirm(`[${id}] 삭제하시겠습니까?`);
    if (!ok) return;

    try {
      await itemCategoryApi.deleteItemCategory(id);

      alert("삭제되었습니다.");
      loadCategories();
    } catch (err) {
      console.error(err);
      alert("삭제 실패");
    }
  };

  /** 항목/상품 카테고리 입력 상태를 초기화한다. */
  const resetForm = () => {
    setEditingId(null);
    setForm({
      cat_cd: "",
      cat_nm: "",
      useyn: "Y",
    });
  };

  /** 검색 조건을 초기화한다. */
  const resetSearch = () => {
    setSearchCategoryCode("");
    setSearchCategoryName("");
    setSearchUseyn("");
    setPage(1);
    loadCategories();
  };

  const headers = [
    { key: "itemCat_no", label: "번호" },
    { key: "cat_cd", label: "카테고리 코드" },
    { key: "cat_nm", label: "카테고리명" },
    { key: "regday", label: "등록일" },
    {
      key: "useyn",
      label: "사용여부",
      /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
      render: (value) =>
        value === "Y" ? "사용" : "미사용",
    },
  ];

  return {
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
    size,
    setSize,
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
    loadCategories,
  };
}
