/**
 * 헤더와 행 데이터로 표를 렌더링하고 선택적인 행 작업을 연결한다.
 * @param {object} props 헤더, 행 및 수정·삭제·행 선택 콜백
 */
export default function CommonTable({
    headers = [],
    rows = [],
    rowKey = "id",
    onDelete,
    onEdit,
    onRowClick,
    loading = false,
}) {
    /** 공통 기능의 render value 동작을 처리한다. */
    const renderValue = (value) => {
        if (value === null || value === undefined) return "";

        // React 자식으로 객체를 렌더링할 수 없어 빈 셀로 처리하고 진단 로그를 남긴다.
        if (typeof value === "object") {
            console.error("CommonTable 에러: 렌더링하려는 값은 객체일 수 없습니다.", value);
            return ""; 
        }
        
        return String(value);
    };

    return (
        <div className="table-wrapper">
            <table className="table" aria-busy={loading}>
                <thead>
                    <tr>
                        {headers.map((header, idx) => (
                            <th key={`${header.key}_${idx}`} scope="col">{header.label}</th>
                        ))}
                        {onEdit && <th className="table-actions-heading" scope="col">수정</th>}
                        {onDelete && <th className="table-actions-heading" scope="col">삭제</th>}
                    </tr>
                </thead>
                <tbody>
                    {rows.length === 0 ? (
                        <tr className="table-empty-row">
                            <td
                                colSpan={headers.length + (onEdit ? 1 : 0) + (onDelete ? 1 : 0)}
                                className="table-empty-state"
                            >
                                {loading ? "목록을 불러오는 중입니다." : "조회된 데이터가 없습니다."}
                            </td>
                        </tr>
                    ) : (
                        rows.map((row, idx) => {
                            const currentKey = row[rowKey] || idx;
                            return (
                                <tr
                                    key={`${currentKey}_${idx}`}
                                    tabIndex={onRowClick ? 0 : undefined}
                                    onKeyDown={(event) => {
                                        if (onRowClick && event.target === event.currentTarget &&
                                            (event.key === "Enter" || event.key === " ")) {
                                            event.preventDefault();
                                            onRowClick(row);
                                        }
                                    }}
                                    onClick={() => onRowClick?.(row)}
                                    style={{ cursor: onRowClick ? "pointer" : "default" }}
                                >
                                    {headers.map((header, hIdx) => (
                                        <td key={`${header.key}_${hIdx}`}>
                                            {header.render 
                                                ? header.render(row[header.key], row, idx) 
                                                : renderValue(row[header.key])
                                            }
                                        </td>
                                    ))}
                                    {onEdit && (
                                        <td className="table-actions-cell">
                                            <button
                                                type="button"
                                                aria-label={`${row[rowKey] ?? row[headers[0]?.key] ?? "항목"} 수정`}
                                                className="btn btn-edit"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onEdit(row);
                                                }}
                                            >
                                                수정
                                            </button>
                                        </td>
                                    )}
                                    {onDelete && (
                                        <td className="table-actions-cell">
                                            <button
                                                type="button"
                                                aria-label={`${row[rowKey] ?? row[headers[0]?.key] ?? "항목"} 삭제`}
                                                className="btn btn-delete"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onDelete(row[rowKey]);
                                                }}
                                            >
                                                삭제
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
}
