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
        <nav className="pagination-wrapper" aria-label="목록 페이지 이동">
            <button 
                className="btn btn-page"
                type="button"
                disabled={page === 1}
                onClick={() => onChange(1)}
            >
                &lt;&lt; 처음
            </button>

            <button 
                className="btn btn-page"
                type="button"
                disabled={startPage === 1}
                onClick={() => onChange(startPage - 1)}
            >
                &lt; 이전
            </button>

            {pageNumbers.map((p) => (
                <button
                    key={p}
                    className={`btn ${page === p ? "btn-submit" : "btn-page"}`}
                    type="button"
                    aria-current={page === p ? "page" : undefined}
                    aria-label={`${p}페이지`}
                    onClick={() => onChange(p)}
                >
                    {p}
                </button>
            ))}

            <button 
                className="btn btn-page"
                type="button"
                disabled={endPage === totalPages}
                onClick={() => onChange(endPage + 1)}
            >
                다음 &gt;
            </button>

            <button 
                className="btn btn-page"
                type="button"
                disabled={page === totalPages}
                onClick={() => onChange(totalPages)}
            >
                끝 &gt;&gt;
            </button>
        </nav>
    );
}