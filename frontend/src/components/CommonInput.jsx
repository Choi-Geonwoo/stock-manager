/**
 * 공통 입력 필드 컴포넌트를 제공한다.
 */

import { useState } from "react";

/**
 * 공통 입력 필드를 렌더링하고 변경 이벤트를 상위 컴포넌트에 전달한다.
 * @param {object} props 입력 설정과 변경 콜백
 */
export default function CommonInput({
  label,
  type = "text",
  placeholder,
  value,
  onChange
}) {
  const [error, setError] = useState("");
  const inputPlaceholder = type === "text"
    ? placeholder || label || "입력"
    : placeholder;

  /** 공통 화면의 사용자 동작을 처리한다. */
  const handleChange = (e) => {
    if (type === "file") {
      const file = e.target.files[0];

      if (!file) {
        setError("파일을 선택해주세요.");
      } else {
        setError("");
      }

      onChange(e);
      return;
    }

    const inputValue = e.target.value;
    if (inputValue.length < 1) {
      setError("1글자 이상 입력해주세요.");
    } else {
      setError("");
    }

    onChange(e);
  };

  return (
    <div className="horizontal-form-group">
      {label && <label className="form-label">{label}</label>}

      <div className="input-block">
        <input
          className="input"
          type={type}
          placeholder={inputPlaceholder}
          value={type === "file" ? undefined : value}
          onChange={handleChange}
        />

        {error && <p className="form-error-text">{error}</p>}
      </div>
    </div>
  );
}