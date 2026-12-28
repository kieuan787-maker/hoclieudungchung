"use client";
// Khung học video tương tác HK2 trong hoclieudungchung: học sinh đã nhập PIN
// và chọn tên ở Vào lớp của em, video mở trong khung này; trang video gửi
// tiến độ (xem tới đâu, câu dừng, phiếu) về đây, khung ghi vào Neon theo
// đúng học sinh. Mở thẳng videotuongtachk2.vercel.app thì không ghi được.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

const VIDEO_ORIGIN = "https://videotuongtachk2.vercel.app";

interface ProgressMsg {
  type: string; lessonNum: number; furthestSeconds: number;
  durationSeconds: number; watchedSeconds: number;
  checkpointAnswered: number; checkpointCorrect: number;
  worksheetAnswered: number; worksheetCorrect: number; force?: boolean;
}

export default function VideoHK2Frame() {
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("Em bấm phát video, hệ thống tự ghi kết quả học cho thầy.");
  const lastSent = useRef(0);
  const pending = useRef<ProgressMsg | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const send = useCallback(async (msg: ProgressMsg) => {
    const pin = sessionStorage.getItem("pts-feedback-pin") || "";
    const studentId = Number(sessionStorage.getItem("pts-feedback-student") || 0);
    if (!pin || !studentId) return;
    lastSent.current = Date.now();
    try {
      const r = await fetch("/api/video-hk2-progress", {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, studentId, ...msg }),
      });
      if (r.ok) setStatus(`✅ Đã ghi kết quả Bài ${msg.lessonNum} cho thầy lúc ${new Date().toLocaleTimeString("vi-VN")}.`);
    } catch { /* mạng chập: lần gửi sau sẽ ghi tiếp, không chặn việc học */ }
  }, []);

  useEffect(() => {
    const pin = sessionStorage.getItem("pts-feedback-pin") || "";
    const studentId = Number(sessionStorage.getItem("pts-feedback-student") || 0);
    setName(sessionStorage.getItem("pts-feedback-name") || "");
    setReady(Boolean(pin && studentId));
    if (!pin || !studentId) return;
    function onMsg(e: MessageEvent) {
      if (e.origin !== VIDEO_ORIGIN) return;
      const msg = e.data as ProgressMsg;
      if (!msg || msg.type !== "hk2-video-progress") return;
      // Ghi thưa để nhẹ Neon: tối đa 1 lần/10 giây, trừ khi trả lời câu
      // dừng, làm phiếu, tạm dừng hoặc xem hết (force) thì ghi ngay.
      const wait = 10000 - (Date.now() - lastSent.current);
      if (msg.force || wait <= 0) {
        if (timer.current) clearTimeout(timer.current);
        pending.current = null;
        void send(msg);
      } else {
        pending.current = msg;
        if (!timer.current) timer.current = setTimeout(() => {
          timer.current = null;
          if (pending.current) { void send(pending.current); pending.current = null; }
        }, wait);
      }
    }
    window.addEventListener("message", onMsg);
    return () => {
      window.removeEventListener("message", onMsg);
      if (timer.current) clearTimeout(timer.current);
      if (pending.current) void send(pending.current);
    };
  }, [send]);

  if (!ready) return (
    <div>
      <h2>🎬 Video tương tác HK2</h2>
      <p className="alert alert-warn">Em vào <strong>Vào lớp của em</strong>, nhập mã PIN lớp và chọn đúng tên của mình trước, rồi bấm ô Video tương tác — như vậy thầy mới ghi được kết quả học của em.</p>
      <Link className="btn btn-primary" href="/thi">🔑 Vào lớp của em</Link>
    </div>
  );

  return (
    <div>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>🎬 Video tương tác HK2{name ? ` — ${name}` : ""}</h2>
        <Link className="btn btn-sm" href="/thi">🏫 Về lớp của em</Link>
      </div>
      <p className="muted" style={{ margin: "0.4rem 0" }}>{status} Em học ngay trong khung này nhé; mở trang video riêng ở ngoài sẽ không ghi kết quả.</p>
      <iframe
        title="Video tương tác Toán 12 học kì 2"
        src={`${VIDEO_ORIGIN}/`}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        style={{ width: "100%", height: "calc(100vh - 210px)", minHeight: "560px", border: "1px solid #d7dee8", borderRadius: "14px", background: "#fff" }}
      />
    </div>
  );
}
