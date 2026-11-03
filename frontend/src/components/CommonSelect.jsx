/**
 * 선택값과 옵션 목록을 연결하는 공통 선택 필드.
 * @param {object} props 선택값, 옵션 및 변경 콜백
 */
export default function CommonSelect({
    label,
    value,
    onChange,
    options = [],
    id,
    showPlaceholder = true
}) {
    const selectId = id || `select-${label || 'common'}`;

    return (
        <div className="horizontal-form-group">
            {label && (
                <label htmlFor={selectId} className="form-text-label">
                    {label}
                </label>
            )}
            
            <div className="form-group">
                <select
                    id={selectId}
                    className="select"
                    value={value}
                    onChange={onChange}
                >
                    {showPlaceholder && <option value="">선택</option>}

                    {options?.map((opt, index) => (
                        <option
                            key={opt.value ?? index} 
                            value={opt.value}
                        >
                            {opt.label}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
}