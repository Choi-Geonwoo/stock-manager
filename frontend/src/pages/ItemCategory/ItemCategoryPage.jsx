/**
 * ItemCategory 화면의 데이터 흐름과 사용자 동작을 연결한다.
 */

import { useItemCategory } from "../../hooks/item-category/useItemCategory";
import ItemCategoryView from "./ItemCategoryView";

/** 항목/상품 관리 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function ItemCategoryPage() {

    const {
        loading,
        categories,
        searchCategoryCode,
        setSearchCategoryCode,
        searchCategoryName,
        setSearchCategoryName,
        searchUseyn,
        setSearchUseyn,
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
    } = useItemCategory();

    return (
        <div className="admin-page-layout">

            <ItemCategoryView
                loading={loading}
                categories={categories}
                searchCategoryCode={searchCategoryCode}
                setSearchCategoryCode={setSearchCategoryCode}
                searchCategoryName={searchCategoryName}
                setSearchCategoryName={setSearchCategoryName}
                searchUseyn={searchUseyn}
                setSearchUseyn={setSearchUseyn}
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
