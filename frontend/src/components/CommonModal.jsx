// 공통 모달 컴포넌트 - 헤더/내용/푸터 구분 선 포함

import { useEffect, useId, useRef } from "react";

export default function CommonModal({ open, title, children, onClose, className = "", footer }) {
    const titleId = useId();
    const ref = useRef(null);
    useEffect(() => {
        if (!open) return;
        const dialog = ref.current;
        dialog.showModal();
        return () => dialog.close();
    }, [open]);

    if (!open) return null;

    return (
        <dialog ref={ref} className="modal-overlay" aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={onClose}
        >
            <div
                className={`modal-box ${className}`.trim()}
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
                    <h2 id={titleId} className="modal-title">{title}</h2>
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
        </dialog>
    );
}
