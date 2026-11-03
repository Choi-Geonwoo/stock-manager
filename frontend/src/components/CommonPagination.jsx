/**
 * 페이지 정보로 10개 단위 페이지 탐색 컨트롤을 렌더링한다.
 * @param {{page: number, total: number, pageSize: number, onChange: (page: number) => void}} props
 */
export default function CommonPagination({ page, total, pageSize, onChange }) {
    if (!total || !pageSize || pageSize <= 0) return null;

    const totalPages = Math.ceil(total / pageSize);

    if (total <= 0) return null;

    // 페이지 번호를 묶어 한 번에 표시되는 버튼 수를 제한한다.
    const pageBlockSize = 10; 

    const currentBlock = Math.floor((page - 1) / pageBlockSize);
    const startPage = currentBlock * pageBlockSize + 1;
    
    const endPage = Math.min(startPage + pageBlockSize - 1, totalPages);

    const pageNumbers = Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i);

    return (
        <div 
            className="pagination-wrapper" 
            style={{ 
                display: "flex", 
                justifyContent: "center", 
                alignItems: "center",
                gap: "4px", 
                marginTop: "20px" 
            }}
        >
            <button 
                className="btn btn-page"
                disabled={page === 1}
                onClick={() => onChange(1)}
                style={{ padding: "4px 8px", fontSize: "13px" }}
            >
                &lt;&lt; 처음
            </button>

            <button 
                className="btn btn-page"
                disabled={startPage === 1}
                onClick={() => onChange(startPage - 1)}
                style={{ padding: "4px 8px", fontSize: "13px" }}
            >
                &lt; 이전
            </button>

            {pageNumbers.map((p) => (
                <button
                    key={p}
                    className={`btn ${page === p ? "btn-submit" : "btn-page"}`}
                    style={{ 
                        fontWeight: page === p ? "bold" : "normal", 
                        minWidth: "34px",
                        height: "34px",
                        padding: "0"
                    }}
                    onClick={() => onChange(p)}
                >
                    {p}
                </button>
            ))}

            <button 
                className="btn btn-page"
                disabled={endPage === totalPages}
                onClick={() => onChange(endPage + 1)}
                style={{ padding: "4px 8px", fontSize: "13px" }}
            >
                다음 &gt;
            </button>

            <button 
                className="btn btn-page"
                disabled={page === totalPages}
                onClick={() => onChange(totalPages)}
                style={{ padding: "4px 8px", fontSize: "13px" }}
            >
                끝 &gt;&gt;
            </button>
        </div>
    );
}