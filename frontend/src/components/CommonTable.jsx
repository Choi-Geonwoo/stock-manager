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
    onRowClick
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
        <div className="table-wrapper" style={{ marginTop: 8 }}>
            <table className="table" style={{ background: "#fff" }}>
                <thead>
                    <tr>
                        {headers.map((header, idx) => (
                            <th key={`${header.key}_${idx}`}>{header.label}</th>
                        ))}
                        {onEdit && <th>수정</th>}
                        {onDelete && <th>삭제</th>}
                    </tr>
                </thead>
                <tbody>
                    {rows.length === 0 ? (
                        <tr>
                            <td
                                colSpan={headers.length + (onEdit ? 1 : 0) + (onDelete ? 1 : 0)}
                                style={{ textAlign: "center", padding: "20px" }}
                            >
                                조회된 데이터가 없습니다.
                            </td>
                        </tr>
                    ) : (
                        rows.map((row, idx) => {
                            const currentKey = row[rowKey] || idx;
                            return (
                                <tr
                                    key={`${currentKey}_${idx}`}
                                    onClick={() => onRowClick?.(row)}
                                    style={{ cursor: onRowClick ? "pointer" : "default" }}
                                >
                                    {headers.map((header, hIdx) => (
                                        <td key={`${header.key}_${hIdx}`}>
                                            {header.render 
                                                ? header.render(row[header.key], row) 
                                                : renderValue(row[header.key])
                                            }
                                        </td>
                                    ))}
                                    {onEdit && (
                                        <td>
                                            <button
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
                                        <td>
                                            <button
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