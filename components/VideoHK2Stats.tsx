"use client";
// Thống kê giáo viên: từng học sinh đã vào xem video HK2 bài nào, xem xa
// nhất bao nhiêu, câu dừng đúng mấy câu, phiếu học tập đúng mấy câu,
// em nào chưa vào học. Số liệu là kết quả cao nhất từng đạt của mỗi em.
import { useEffect, useMemo, useState } from "react";

const TITLES = ["Nguyên hàm", "Tích phân", "Ứng dụng tích phân", "Phương trình mặt cầu",
  "Phương trình mặt phẳng", "Góc và khoảng cách mặt phẳng", "Vectơ chỉ phương",
  "Phương trình đường thẳng", "Điểm, góc, khoảng cách đường thẳng", "Vị trí tương đối hai đường thẳng",
  "Hình chiếu vuông góc", "Xác suất có điều kiện", "Xác suất toàn phần — Bayes"];

interface Lesson {
  lessonNum: number; furthestSeconds: number; durationSeconds: number;
  watchedSeconds: number; checkpointAnswered: number; checkpointCorrect: number;
  worksheetAnswered: number; worksheetCorrect: number; updatedAt: string;
}
interface Row { studentId: number; stt: number; name: string; lessons: Lesson[] }

const pct = (l: Lesson) => l.durationSeconds > 0
  ? Math.min(100, Math.round((l.furthestSeconds / l.durationSeconds) * 100)) : 0;
const fmtTime = (s?: string) => s ? new Date(s).toLocaleString("vi-VN") : "—";

export default function VideoHK2Stats() {
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [classId, setClassId] = useState(0);
  const [className, setClassName] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLoading(true);
    void fetch(`/api/video-hk2-progress${classId ? `?classId=${classId}` : ""}`)
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { setError(j?.error ?? "Không tải được thống kê."); return; }
        setError(""); setClasses(j.classes ?? []); setRows(j.rows ?? []);
        setClassName(j.className ?? "");
        if (!classId && j.classId) setClassId(j.classId);
      })
      .catch(() => setError("Không kết nối được máy chủ."))
      .finally(() => setLoading(false));
  }, [classId]);

  const entered = rows.filter((r) => r.lessons.length > 0);
  const notYet = rows.filter((r) => r.lessons.length === 0);
  const shown = useMemo(() => rows.filter((r) =>
    (filter === "all" || (filter === "entered" ? r.lessons.length > 0 : r.lessons.length === 0)) &&
    r.name.toLowerCase().includes(search.trim().toLowerCase())), [rows, filter, search]);

  function exportCsv() {
    const head = "STT,Họ tên,Bài đã mở/13,Câu dừng đúng,Câu dừng đã trả lời,Phiếu đúng,Phiếu đã làm,Phút đã xem,Lần học gần nhất,Chi tiết từng bài";
    const lines = rows.map((r) => {
      const sum = (f: (l: Lesson) => number) => r.lessons.reduce((a, l) => a + f(l), 0);
      const last = r.lessons.map((l) => l.updatedAt).sort().pop() ?? "";
      const detail = r.lessons.map((l) =>
        `Bài ${l.lessonNum} xem ${pct(l)}% dừng ${l.checkpointCorrect}/${l.checkpointAnswered} phiếu ${l.worksheetCorrect}/${l.worksheetAnswered}`).join(" · ");
      return [r.stt, `"${r.name}"`, r.lessons.length, sum((l) => l.checkpointCorrect),
        sum((l) => l.checkpointAnswered), sum((l) => l.worksheetCorrect),
        sum((l) => l.worksheetAnswered), Math.round(sum((l) => l.watchedSeconds) / 60),
        `"${fmtTime(last)}"`, `"${detail}"`].join(",");
    });
    const blob = new Blob(["\ufeff" + head + "\n" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `thong-ke-video-hk2-${className || "lop"}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  }

  return (
    <div>
      <h2>🎬 Thống kê video HK2 theo học sinh</h2>
      <p className="muted">Học sinh vào lớp của em bằng PIN, chọn tên, bấm Video tương tác và học trong khung — hệ thống tự ghi bài đã mở, xem xa nhất, câu dừng và phiếu học tập (kết quả cao nhất từng đạt).</p>
      {error && <p className="alert alert-error">{error}</p>}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
        <select className="select" value={classId || ""} onChange={(e) => setClassId(Number(e.target.value))}>
          {classes.map((c) => <option key={c.id} value={c.id}>Lớp {c.name}</option>)}
        </select>
        <select className="select" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Tất cả học sinh</option>
          <option value="entered">Đã vào học</option>
          <option value="notyet">Chưa vào học</option>
        </select>
        <input className="input" placeholder="Tìm tên học sinh…" value={search}
          onChange={(e) => setSearch(e.target.value)} />
        <button className="btn btn-sm" onClick={exportCsv} disabled={!rows.length}>⬇ Xuất Excel (CSV)</button>
      </div>
      {loading ? <p className="muted">Đang tải thống kê…</p> : (
        <>
          <p style={{ marginTop: "0.8rem" }}>
            <strong>Lớp {className}:</strong> đã vào học <strong>{entered.length}/{rows.length}</strong> em
            {notYet.length > 0 && <> · chưa vào: {notYet.map((r) => r.name).join(", ")}</>}
          </p>
          <div style={{ overflowX: "auto" }}>
          <table className="tbl">
            <thead><tr>
              <th>STT</th><th>Học sinh</th><th>Bài đã mở</th><th>Câu dừng đúng</th>
              <th>Phiếu đúng</th><th>Phút đã xem</th><th>Lần học gần nhất</th><th>Chi tiết từng bài</th>
            </tr></thead>
            <tbody>
              {shown.map((r) => {
                const sum = (f: (l: Lesson) => number) => r.lessons.reduce((a, l) => a + f(l), 0);
                const last = r.lessons.map((l) => l.updatedAt).sort().pop();
                return (
                  <tr key={r.studentId} style={r.lessons.length ? undefined : { opacity: 0.65 }}>
                    <td>{r.stt}</td><td><strong>{r.name}</strong></td>
                    <td>{r.lessons.length}/13</td>
                    <td>{sum((l) => l.checkpointCorrect)}/{sum((l) => l.checkpointAnswered)}</td>
                    <td>{sum((l) => l.worksheetCorrect)}/{sum((l) => l.worksheetAnswered)}</td>
                    <td>{Math.round(sum((l) => l.watchedSeconds) / 60)}</td>
                    <td>{r.lessons.length ? fmtTime(last) : "Chưa vào học"}</td>
                    <td>{r.lessons.length ? (
                      <details><summary>Xem {r.lessons.length} bài</summary>
                        {r.lessons.map((l) => (
                          <div key={l.lessonNum} style={{ fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                            Bài {l.lessonNum}. {TITLES[l.lessonNum - 1]} — xem {pct(l)}% ·
                            dừng {l.checkpointCorrect}/{l.checkpointAnswered} ·
                            phiếu {l.worksheetCorrect}/{l.worksheetAnswered}
                          </div>))}
                      </details>) : "—"}
                    </td>
                  </tr>);
              })}
              {shown.length === 0 && <tr><td colSpan={8}>Không có học sinh nào khớp bộ lọc.</td></tr>}
            </tbody>
          </table>
          </div>
        </>
      )}
    </div>
  );
}
