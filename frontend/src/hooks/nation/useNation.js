/**
 * 국가 화면의 상태와 사용자 동작을 관리한다.
 */

import { useEffect, useState } from "react";
import { nationService } from "../../api/nation/nationApi";

/** 국가 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export function useNation() {
  const [nations, setNations] = useState([]);
  const [searchNtncd, setSearchNtncd] = useState("");
  const [searchNtnnm, setSearchNtnnm] = useState("");
  const [searchUseyn, setSearchUseyn] = useState("");

  const [form, setForm] = useState({
    ntncd: "",
    ntnnm: "",
    useyn: "Y",
  });

  /** 국가 데이터를 조회하거나 불러온다. */
  const loadNations = async () => {
    try {
      const res = await nationService.getNations();
      setNations(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("국가 목록 조회 실패:", err);
      setNations([]);
    }
  };

  useEffect(() => {
    loadNations();
  }, []);

  /** 현재 조건으로 국가 데이터를 검색한다. */
  const search = async () => {
    try {
      const res = await nationService.searchNations({
        ntncd: searchNtncd.trim(),
        ntnnm: searchNtnnm.trim(),
        useyn: searchUseyn,
      });

      setNations(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("검색 실패:", err);
      alert("검색 중 오류가 발생했습니다.");
    }
  };

  /** 입력값을 확인하고 국가 데이터를 등록한다. */
  const save = async () => {
    if (!form.ntncd.trim()) {
      alert("국가코드를 입력하세요.");
      return false;
    }

    if (!form.ntnnm.trim()) {
      alert("국가명을 입력하세요.");
      return false;
    }

    try {
      const { ntninfo_no, ...data } = form;
      const res = ntninfo_no
        ? await nationService.updateNation(ntninfo_no, data)
        : await nationService.createNation(data);
      if (res.data?.result !== "success") {
        alert(res.data?.message || "저장에 실패했습니다.");
        return false;
      }

      alert(res.data?.message || "저장되었습니다.");

      resetForm();
      await search();
      return true;
    } catch (err) {
      console.error("저장 실패:", err);
      alert("저장 중 오류가 발생했습니다.");
      return false;
    }
  };

  /** 식별한 국가 데이터를 삭제한다. */
  const remove = async (id) => {
    const ok = confirm(`[${id}] 삭제하시겠습니까?`);
    if (!ok) return;

    try {
      await nationService.deleteNation(id);

      alert("삭제되었습니다.");
      loadNations();
    } catch (err) {
      console.error(err);
      alert("삭제 실패");
    }
  };

  /** 국가 입력 또는 검색 상태를 초기화한다. */
  const resetForm = () => {
    setForm({
      ntncd: "",
      ntnnm: "",
      useyn: "Y",
    });
  };

  /** 국가 입력 또는 검색 상태를 초기화한다. */
  const resetSearch = () => {
    setSearchNtncd("");
    setSearchNtnnm("");
    setSearchUseyn("");
    loadNations();
  };

  const headers = [
    {
      key: "row_index",
      label: "순번",
      render: (value, row, index) => index + 1,
    },
    { key: "ntncd", label: "국가코드" },
    { key: "ntnnm", label: "국가명" },
    {
      key: "useyn",
      label: "사용여부",
      /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
      render: (value) =>
        value === "Y" ? "사용" : "미사용",
    },
  ];

  return {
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
  };
}