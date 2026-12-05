// 공통 모달 컴포넌트 - 헤더/내용/푸터 구분 선 포함

import { useEffect } from "react";

export default function CommonModal({ open, title, children, onClose, className = "", footer }) {
    useEffect(() => {
        if (!open) return undefined;
        const handleClose = (event) => {
            if (event.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handleClose);
        return () => document.removeEventListener("keydown", handleClose);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div
                className={`modal-box ${className}`.trim()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="common-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    className="modal-close"
                    aria-label="모달 닫기"
                    onClick={onClose}
                >
                    ×
                </button>

                <header className="modal-header">
                    <h2 id="common-modal-title" className="modal-title">{title}</h2>
                </header>

                <div className="modal-divider" />

                <div className="modal-content">
                    {children}
                </div>

                {footer && (
                    <> 
                        <div className="modal-divider" />
                        <footer className="modal-footer">
                            {footer}
                        </footer>
                    </>
                )}
            </div>
        </div>
    );
}
