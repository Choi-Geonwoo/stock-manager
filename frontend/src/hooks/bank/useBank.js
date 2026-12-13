/**
 * 은행·증권 화면의 상태와 사용자 동작을 관리한다.
 */

import { useEffect, useState } from "react";
import { bankService } from "../../api/bank/bankApi";

/**
 * 은행·증권 화면에서 목록, 검색, 등록 및 삭제 상태를 관리한다.
 * @returns {object} 은행·증권 화면 데이터와 동작 핸들러
 */
export function useBank() {
  const [banks, setBanks] = useState([]);

  const [form, setForm] = useState({
    bncd: "",
    bnnm: "",
    useyn: "Y",
  });

  const [searchCode, setSearchCode] = useState("");
  const [searchName, setSearchName] = useState("");
  const [searchUseyn, setSearchUseyn] = useState("");

  /** 은행·증권 목록을 서버에서 다시 불러온다. */
  const loadBanks = async () => {
    try {
      const res = await bankService.getBanks();

      setBanks(
        Array.isArray(res.data) ? res.data : []
      );
    } catch (err) {
      console.error("은행 목록 조회 실패:", err);
      setBanks([]);
    }
  };

  useEffect(() => {
    loadBanks();
  }, []);

  /** 입력한 코드·이름·사용 여부로 은행·증권을 검색한다. */
  const search = async () => {
    try {
      const res =
        await bankService.searchBanksByCodeAndName(
          searchCode.trim(),
          searchName.trim(),
          searchUseyn
        );

      setBanks(
        Array.isArray(res.data) ? res.data : []
      );
    } catch (err) {
      console.error("검색 실패:", err);
      alert("검색 중 오류가 발생했습니다.");
    }
  };

  /** 필수 입력값을 확인한 뒤 은행·증권 정보를 등록한다. */
  const save = async () => {
    if (!form.bncd.trim()) {
      alert("은행·증권코드를 입력하세요.");
      return false;
    }

    if (!form.bnnm.trim()) {
      alert("은행·증권명을 입력하세요.");
      return false;
    }

    try {
      const { bninfr_no, ...data } = form;
      const res = bninfr_no
        ? await bankService.updateBank(bninfr_no, data)
        : await bankService.createBank(data);
      if (res.data?.result !== "success") {
        alert(res.data?.message || "저장에 실패했습니다.");
        return false;
      }

      alert(
        res.data?.message || "저장되었습니다."
      );

      resetForm();
      await search();
      return true;
    } catch (err) {
      console.error("저장 실패:", err);
      alert("저장 중 오류가 발생했습니다.");
      return false;
    }
  };

  /** 사용자 확인 후 식별자에 해당하는 은행·증권을 삭제한다. */
  const remove = async (id) => {
    const ok = confirm(
      `[${id}] 삭제하시겠습니까?`
    );

    if (!ok) return;

    try {
      await bankService.deleteBank(id);

      alert("삭제되었습니다.");
      loadBanks();
    } catch (err) {
      console.error(err);
      alert("삭제 실패");
    }
  };

  /** 등록 폼을 기본 사용 상태로 되돌린다. */
  const resetForm = () => {
    setForm({
      bncd: "",
      bnnm: "",
      useyn: "Y",
    });
  };

  const headers = [
    {
      key: "row_index",
      label: "순번",
      render: (value, row, index) => index + 1,
    },
    {
      key: "bncd",
      label: "은행·증권코드",
    },
    {
      key: "bnnm",
      label: "은행·증권명",
    },
    {
      key: "useyn",
      label: "사용여부",
      /** 현재 행의 값을 표 셀에 표시할 형식으로 변환한다. */
      render: (value) =>
        value === "Y"
          ? "사용"
          : "미사용",
    },
  ];

  return {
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
  };
}