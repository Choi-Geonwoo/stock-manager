export default function CrudButtons({
    onSearch,
    onSave,
    onReset,
    canSearch = true,
    canSave = true,
    saveLabel = "등록"
}) {
    return (
        <>
            {canSearch && <button className="btn btn-search" onClick={onSearch}>검색</button>}
            {canSave && <button className="btn btn-register" onClick={onSave}>{saveLabel}</button>}
            <button className="btn btn-reset" onClick={onReset}>초기화</button>
        </>
    );
}