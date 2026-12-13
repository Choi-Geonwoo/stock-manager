export default function DateInput({ onChange, ...props }) {
  function handleChange(event) {
    const input = event.currentTarget;
    if (input.validity.rangeOverflow) {
      input.value = "";
      input.setCustomValidity("연도는 4자리로 입력하세요.");
      input.reportValidity();
      input.setCustomValidity("");
    }
    onChange(event);
  }

  return <input {...props} type="date" max="9999-12-31" onChange={handleChange} />;
}
