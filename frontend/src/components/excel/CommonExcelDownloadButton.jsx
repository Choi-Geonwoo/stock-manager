/**
 * 엑셀 파일의 업로드·다운로드 인터페이스를 제공한다.
 */

import downloadExcelData from "./downloadExcelData";

/** 공통 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function CommonExcelDownloadButton({
    rows,
    headers,
    fileName,
    sheetName = "Sheet1",
    buttonText = "엑셀 다운로드",
    className = "btn btn-download",
    disabled = false,
    onBeforeDownload,
    onAfterDownload,
    fetchRows,
}) {
    /** 공통 화면의 사용자 동작을 처리한다. */
    const handleDownload = async () => {
        if (disabled) {
            return;
        }

        let downloadRows = rows;

        if (typeof fetchRows === "function") {
            const fetchedRows = await fetchRows();
            if (Array.isArray(fetchedRows)) {
                downloadRows = fetchedRows;
            }
        }

        if (!Array.isArray(downloadRows) || downloadRows.length === 0) {
            return;
        }

        if (onBeforeDownload) {
            const shouldProceed = onBeforeDownload(downloadRows);
            if (shouldProceed === false) {
                return;
            }
        }

        const success = downloadExcelData({ rows: downloadRows, headers, fileName, sheetName });

        if (success && onAfterDownload) {
            onAfterDownload(downloadRows);
        }
    };

    return (
        <button
            type="button"
            className={className}
            onClick={handleDownload}
            disabled={disabled || !Array.isArray(rows) || rows.length === 0}
        >
            {buttonText}
        </button>
    );
}
