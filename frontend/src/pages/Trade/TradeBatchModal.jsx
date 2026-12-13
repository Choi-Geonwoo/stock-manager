import DateInput from "../../components/DateInput";
import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import CommonModal from "../../components/CommonModal";
import { tradeService } from "../../api/trade/tradeApi";
import "./trade-batch.css";

const accounts = [["4", "ISA계좌"], ["3", "일반계좌"], ["2", "퇴직연금"], ["1", "연금저축"]];
const sides = [["Y", "매수"], ["N", "매도"]];

export default function TradeBatchModal({ banks, stocks, initialRow, onClose, onSaved }) {
  const [rows, setRows] = useState([{ id: 1, data: initialRow }]);
  const nextId = useRef(2);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const columns = [
    ["dlngymd", "거래일"],
    ["bncd", "은행·증권", banks.map(b => [b.bncd ?? b[1], b.bnnm ?? b[2]])],
    ["stcktea", "티커", stocks.map(s => [s.stcktea ?? s[2], s.stcknm ?? s[3]])],
    ["clsf", "항목구분", accounts],
    ["byngyn", "매수여부", sides],
    ["dlngamt", "거래금액"],
    ["stckcnt", "주식수"],
  ];

  function addRow() {
    const id = nextId.current++;
    setRows([...rows, { id, data: initialRow }]);
    setError("");
    requestAnimationFrame(() => document.getElementById("trade-date-" + id)?.focus());
  }

  function change(id, key, value) {
    setError("");
    setRows(rows.map(row => row.id === id
      ? { id, data: { ...row.data, [key]: value } }
      : row));
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await tradeService.createTrades(rows.map(row => row.data));
    } catch (err) {
      setError(err.message || "거래 등록에 실패했습니다.");
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <CommonModal open title="거래 내역 등록" className="registration-modal trade-batch"
      onClose={() => { if (!saving) onClose(); }}
      footer={<>
        <button className="btn btn-register" type="submit" form="trade-batch-form" disabled={saving}>
          {saving ? "등록 중…" : "등록"}
        </button>
        <button className="btn btn-reset" type="button" disabled={saving} onClick={onClose}>취소</button>
      </>}>
      <form id="trade-batch-form" onSubmit={submit}>
        <div className="trade-batch-toolbar">
          <strong>총 {rows.length}건</strong>
          <button type="button" className="btn btn-gray" onClick={addRow} disabled={saving}>
            <Plus size={16} aria-hidden />행 추가
          </button>
        </div>
        <div className="trade-batch-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">번호</th>
                {columns.map(([key, label]) => <th key={key} scope="col">{label}</th>)}
                <th scope="col">삭제</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ id, data }, index) => (
                <tr key={id}>
                  <th scope="row">{index + 1}</th>
                  {columns.map(([key, label, options]) => {
                    const props = {
                      "aria-label": (index + 1) + "행 " + label,
                      required: true,
                      disabled: saving,
                      value: data[key],
                      onChange: event => change(id, key, event.target.value),
                    };
                    const date = key === "dlngymd";
                    return (
                      <td key={key}>
                        {options ? (
                          <select className="select" {...props}>
                            {key !== "byngyn" && <option value="">선택</option>}
                            {options.map(([value, name]) => (
                              <option value={value} key={value}>
                                {key === "bncd" || key === "stcktea" ? value + " - " + name : name}
                              </option>
                            ))}
                          </select>
                        ) : date ? (
                          <DateInput className="input" id={"trade-date-" + id} {...props} />
                        ) : (
                          <input className="input" type="text" {...props}
                            inputMode={key === "dlngamt" ? "decimal" : "numeric"}
                            pattern={key === "dlngamt" ? "[0-9]+([.][0-9]+)?" : "[0-9]+"}
                            title={key === "dlngamt" ? "거래금액을 숫자로 입력하세요." : "주식수를 정수로 입력하세요."} />
                        )}
                      </td>
                    );
                  })}
                  <td>
                    <button type="button" className="btn btn-delete" disabled={saving || rows.length === 1}
                      aria-label={(index + 1) + "행 삭제"}
                      onClick={() => {
                        setRows(rows.filter(row => row.id !== id));
                        setError("");
                      }}>
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {error && <p className="form-error-text" role="alert">{error}</p>}
      </form>
    </CommonModal>
  );
}
