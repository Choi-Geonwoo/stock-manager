/**
 * 엑셀 파일의 업로드·다운로드 인터페이스를 제공한다.
 */

import { useState } from "react";

/** 공통 화면에 필요한 UI 또는 상태 기능을 제공한다. */
export default function CommonExcelUpload({
    uploadApi,
    onSuccess,
    buttonText = "엑셀 업로드"
}) {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);

    /** 공통 파일 작업을 처리한다. */
    const upload = async () => {
        if (!file) {
            alert("엑셀 파일을 선택해주세요.");
            return;
        }

        try {
            setLoading(true);

            const res = await uploadApi(file);

            alert(res.data.message || "업로드 완료");

            setFile(null);

            if (onSuccess) {
                await onSuccess();
            }
        } catch (err) {
            console.error(err);
            alert("엑셀 업로드 실패");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            style={{
                display: "flex",
                gap: "8px",
                alignItems: "center"
            }}
        >
            <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) =>
                    setFile(e.target.files[0])
                }
            />

            <button
                className="btn btn-upload"
                onClick={upload}
                disabled={loading}
            >
                {loading
                    ? "업로드중..."
                    : buttonText}
            </button>
        </div>
    );
}