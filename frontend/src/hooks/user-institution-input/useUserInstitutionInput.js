/**
 * 자산 입력 화면의 상태와 사용자 동작을 관리한다.
 */

import { useEffect, useState } from "react";
import { userInstitutionInputApi } from "../../api/user-institution-input/userInstitutionInputApi";
import { bankService } from "../../api/bank/bankApi";
import { itemCategoryApi } from "../../api/item-category/itemCategoryApi";

/** 자산 입력 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export function useUserInstitutionInput() {
  const [inputs, setInputs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [banks, setBanks] = useState([]);
  const [categories, setCategories] = useState([]);
  
  // 검색 조건
  const [searchUserId, setSearchUserId] = useState("");
  const [searchBncd, setSearchBncd] = useState("");
  const [searchCategory, setSearchCategory] = useState("");
  const [searchRegYear, setSearchRegYear] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // 폼 상태
  const [form, setForm] = useState({
    user_id: "",
    bninfr_no: "",
    item_cat_no: "",
    input_value: "",
    reg_year: new Date().getFullYear().toString(),
    base_date: "",
    display_order: 0,
  });

  const [editingId, setEditingId] = useState(null);

  /** 은행/증권 목록 로드 */
  const loadBanks = async () => {
    try {
      const res = await bankService.getBanks();
      setBanks(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("은행/증권 목록 조회 실패:", err);
    }
  };

  /** 카테고리 목록 로드 */
  const loadCategories = async () => {
    try {
      const res = await itemCategoryApi.getItemCategories(1, 100, { useyn: "Y" });
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("카테고리 목록 조회 실패:", err);
    }
  };

  /** 자산 입력 데이터를 조회한다. */
  const loadInputs = async () => {
    setLoading(true);
    try {
      const res = await userInstitutionInputApi.getUserInstitutionInputs(page, size, {
        user_id: searchUserId.trim(),
        bninfr_no: searchBncd,
        item_cat_no: searchCategory,
        reg_year: searchRegYear,
      });
      const data = Array.isArray(res.data) ? res.data : [];
      setInputs(data);
      setTotalCount(data.length);
      setTotalPages(Math.ceil(data.length / size));
    } catch (err) {
      console.error("자산 입력 목록 조회 실패:", err);
      setInputs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanks();
    loadCategories();
    loadInputs();
  }, []);

  /** 현재 조건으로 자산 입력 데이터를 검색한다. */
  const search = () => {
    setPage(1);
    loadInputs();
  };

  /** 입력값을 확인하고 자산 입력 데이터를 등록/수정한다. */
  const save = async () => {
    if (!form.user_id.trim()) {
      alert("사용자 ID를 입력하세요.");
      return;
    }

    if (!form.bninfr_no) {
      alert("은행/증권을 선택하세요.");
      return;
    }

    if (!form.item_cat_no) {
      alert("항목/카테고리를 선택하세요.");
      return;
    }

    if (!form.input_value.trim()) {
      alert("입력값을 입력하세요.");
      return;
    }

    try {
      if (editingId) {
        await userInstitutionInputApi.updateUserInstitutionInput(editingId, form);
        alert("수정되었습니다.");
      } else {
        await userInstitutionInputApi.createUserInstitutionInput(form);
        alert("저장되었습니다.");
      }

      resetForm();
      loadInputs();
    } catch (err) {
      console.error("저장 실패:", err);
      alert("저장 중 오류가 발생했습니다.");
    }
  };

  /** 수정 모드로 진입한다. */
  const edit = (input) => {
    setEditingId(input.input_no);
    setForm({
      user_id: input.user_id,
      bninfr_no: input.bninfr_no,
      item_cat_no: input.item_cat_no,
      input_value: input.input_value,
      reg_year: input.reg_year || new Date().getFullYear().toString(),
      base_date: input.base_date || "",
      display_order: input.display_order || 0,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** 식별한 자산 입력 데이터를 삭제한다. */
  const remove = async (id) => {
    const ok = confirm(`[${id}] 삭제하시겠습니까?`);
    if (!ok) return;

    try {
      await userInstitutionInputApi.deleteUserInstitutionInput(id);

      alert("삭제되었습니다.");
      loadInputs();
    } catch (err) {
      console.error(err);
      alert("삭제 실패");
    }
  };

  /** 자산 입력 입력 상태를 초기화한다. */
  const resetForm = () => {
    setEditingId(null);
    setForm({
      user_id: "",
      bninfr_no: "",
      item_cat_no: "",
      input_value: "",
      reg_year: new Date().getFullYear().toString(),
      base_date: "",
      display_order: 0,
    });
  };

  /** 검색 조건을 초기화한다. */
  const resetSearch = () => {
    setSearchUserId("");
    setSearchBncd("");
    setSearchCategory("");
    setSearchRegYear("");
    setPage(1);
    loadInputs();
  };

  const headers = [
    { key: "input_no", label: "번호" },
    { key: "user_id", label: "사용자 ID" },
    { key: "bnnm", label: "은행/증권" },
    { key: "category_name", label: "카테고리" },
    { key: "input_value", label: "입력값" },
    { key: "reg_year", label: "연도" },
    { key: "base_date", label: "기준일자" },
    { key: "display_order", label: "순서" },
    {
      key: "regday",
      label: "등록일",
      render: (value) => value ? value.slice(0, 10) : "",
    },
  ];

  return {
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
    loadInputs,
  };
}
