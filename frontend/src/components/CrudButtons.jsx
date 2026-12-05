/**
 * 공통 등록·수정·삭제 버튼을 제공한다.
 */

export default function CrudButtons({
    onSearch,
    onSave,
    onReset,
    canSearch = true,
    canSave = true,
    saveLabel = "등록",
    resetLabel = "초기화",
}) {
    return (
        <>
            {canSearch && <button type="button" className="btn btn-search" onClick={onSearch}>검색</button>}
            {canSave && <button type="button" className="btn btn-register" onClick={onSave}>{saveLabel}</button>}
            <button type="button" className="btn btn-reset" onClick={onReset}>{resetLabel}</button>
        </>
    );
}