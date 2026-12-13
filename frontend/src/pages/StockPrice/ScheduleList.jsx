import { useEffect, useState } from "react";
import { CommonModal, CommonSelect, CommonTable } from "../../components";
import { getSchedules, saveSchedule, deleteSchedule } from "../../api/stock-price/stockPriceApi";
import { formatRecordedAt } from "../../utils/comUtils";

const pad = value => String(value).padStart(2, "0");
const options = (count, unit, start = 0) => Array.from({ length: count }, (_, index) => ({
  value: index + start, label: pad(index + start) + unit,
}));
const intervals = options(12, "시간", 1);
const hours = options(24, "시");
const minutes = options(60, "분");

function summary(row) {
  return row.schedule_type === "DAILY"
    ? "매일 " + pad(row.run_hour) + ":" + pad(row.run_minute)
    : "매일 00시부터 " + row.interval_hours + "시간 간격 · " + pad(row.run_minute) + "분";
}

const headers = [
  { key: "schedule_id", label: "번호" },
  { key: "schedule_type", label: "실행 주기 (한국 시간)", render: (_, row) => summary(row) },
  { key: "enabled", label: "사용 여부", render: enabled => enabled ? "사용" : "미사용" },
  { key: "last_run_at", label: "최근 실행 시각", render: value => value ? formatRecordedAt(value) : "실행 전" },
];

export default function ScheduleList() {
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    getSchedules()
      .then(({ data }) => { if (active) setRows(data); })
      .catch(() => { if (active) setError("스케줄을 불러오지 못했습니다."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);

  function reload() {
    setLoading(true);
    setError("");
    setRevision(value => value + 1);
  }

  function open(row = {}) {
    if (busy || loading) return;
    setError("");
    setNotice("");
    setDraft({
      schedule_id: row.schedule_id,
      schedule_type: row.schedule_type ?? "HOURLY_INTERVAL",
      interval_hours: row.interval_hours ?? 5,
      run_hour: row.run_hour ?? 0,
      run_minute: row.run_minute ?? 55,
      enabled: row.enabled ?? true,
    });
  }

  function close() {
    if (busy) return;
    setDraft(null);
    setError("");
  }

  async function persist(id, data) {
    if (busy || loading) return;
    if (!data && !window.confirm("선택한 스케줄을 삭제하시겠습니까?")) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      if (data) await saveSchedule(id, data);
      else await deleteSchedule(id);
      setDraft(null);
      setNotice(data ? "스케줄을 저장했습니다." : "스케줄을 삭제했습니다.");
      reload();
    } catch (err) {
      setError(err.message || "스케줄 변경에 실패했습니다.");
    } finally {
      setBusy(false);
    }
  }

  const hourly = draft?.schedule_type === "HOURLY_INTERVAL";
  const field = (key, label, choices) => (
    <CommonSelect id={"schedule-" + key} label={label} options={choices}
      value={String(draft[key])} showPlaceholder={false}
      onChange={event => {
        const value = event.target.value;
        setDraft({ ...draft, [key]: key === "enabled" ? value === "true"
          : key === "schedule_type" ? value : Number(value) });
        setError("");
      }} />
  );

  return (
    <section className="m3-card result-section">
      <div className="table-header-panel">
        <h3>자동 갱신 스케줄 ({rows.length}건)</h3>
        <button type="button" className="btn btn-primary" disabled={busy || loading} onClick={() => open()}>
          등록
        </button>
      </div>
      {loading ? <p role="status">스케줄 조회 중…</p> :
        <CommonTable headers={headers} rows={rows} rowKey="schedule_id"
          onEdit={open} onDelete={id => persist(id)} />}
      {notice && <p className="stock-price-schedule__status success" role="status">{notice}</p>}
      {!draft && error && <div role="alert" className="stock-price-schedule__status error">
        {error} <button className="btn btn-gray" onClick={reload}>다시 조회</button>
      </div>}
      {draft && (
        <CommonModal open className="registration-modal" onClose={close}
          title={draft.schedule_id ? "스케줄 수정" : "스케줄 등록"}>
          <form className="register-modal-form" onSubmit={event => {
            event.preventDefault();
            const { schedule_id, ...data } = draft;
            persist(schedule_id, data);
          }}>
            <fieldset className="register-modal-fields" disabled={busy}>
              {field("schedule_type", "반복 방식", [
                { value: "HOURLY_INTERVAL", label: "시간 간격" },
                { value: "DAILY", label: "매일 지정 시각" },
              ])}
              {hourly ? field("interval_hours", "시간 간격", intervals) : field("run_hour", "실행 시", hours)}
              {field("run_minute", "실행 분", minutes)}
              {field("enabled", "사용 여부", [
                { value: "true", label: "사용" }, { value: "false", label: "미사용" },
              ])}
            </fieldset>
            <p className="stock-price-schedule__status">
              {draft.enabled ? summary(draft) + "에 주가와 환율을 갱신합니다. (한국 시간)" : "이 스케줄은 실행하지 않습니다."}
              <br />
              Cron <code>0 {draft.run_minute} {hourly ? "*/" + draft.interval_hours : draft.run_hour} * * *</code>
            </p>
            {error && <p role="alert" className="stock-price-schedule__status error">{error}</p>}
            <div className="form-actions">
              <button type="submit" className="btn btn-register" disabled={busy}>
                {busy ? "저장 중…" : "설정 저장"}
              </button>
              <button type="button" className="btn btn-reset" disabled={busy} onClick={close}>취소</button>
            </div>
          </form>
        </CommonModal>
      )}
    </section>
  );
}
