/**
 * UserInstitutionInput 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useUserInstitutionInput } from "../../hooks/user-institution-input/useUserInstitutionInput";
import UserInstitutionInputView from "./UserInstitutionInputView";

/** 자산 입력 관리 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function UserInstitutionInputPage() {

    const {
        loading,
        inputs,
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
    } = useUserInstitutionInput();

    return (
        <div className="admin-page-layout">

            <UserInstitutionInputView
                loading={loading}
                inputs={inputs}
                banks={banks}
                categories={categories}
                searchUserId={searchUserId}
                setSearchUserId={setSearchUserId}
                searchBncd={searchBncd}
                setSearchBncd={setSearchBncd}
                searchCategory={searchCategory}
                setSearchCategory={setSearchCategory}
                searchRegYear={searchRegYear}
                setSearchRegYear={setSearchRegYear}
                page={page}
                setPage={setPage}
                size={size}
                totalCount={totalCount}
                totalPages={totalPages}
                form={form}
                setForm={setForm}
                editingId={editingId}
                search={search}
                save={save}
                edit={edit}
                remove={remove}
                resetForm={resetForm}
                resetSearch={resetSearch}
                headers={headers}
            />

        </div>
    );
}
