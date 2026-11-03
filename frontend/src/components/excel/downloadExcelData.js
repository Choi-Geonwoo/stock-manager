/**
 * 엑셀 파일의 업로드·다운로드 인터페이스를 제공한다.
 */

import * as XLSX from "xlsx";

/** 공통 파일 작업을 처리한다. */
export default function downloadExcelData({ rows, headers, fileName, sheetName = "Sheet1" }) {
    if (!Array.isArray(rows) || rows.length === 0) {
        return false;
    }

    const normalizedHeaders = headers.filter((header) => header && header.key && header.label);

    if (!normalizedHeaders.length) {
        return false;
    }

    const excelRows = rows.map((row) => {
        const converted = {};

        normalizedHeaders.forEach(({ key, label, render }) => {
            const value = render ? render(row?.[key], row) : row?.[key];
            converted[label] = value ?? "";
        });

        return converted;
    });

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    worksheet["!cols"] = normalizedHeaders.map(({ label }) => ({
        wch: Math.max(String(label).length, 10)
    }));

    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, fileName || `download_${new Date().toISOString().slice(0, 10)}.xlsx`);

    return true;
}
