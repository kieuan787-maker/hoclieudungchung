// Thống kê video tương tác HK2 theo từng học sinh (bản copy hoclieudungchung).
// Video nằm ở videotuongtachk2.vercel.app; học sinh học trong khung của
// hoclieudungchung (PIN lớp + chọn tên), trang video gửi tiến độ về khung,
// khung gọi API này. Neon chỉ giữ MỘT dòng cho mỗi em mỗi bài (13 bài),
// ghi khi có thay đổi (tạm dừng, trả lời câu dừng, làm phiếu, mỗi ~15 giây
// khi đang xem) nên rất nhẹ dung lượng. Bảng tự tạo lần đầu, không chạy SQL.
import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, sql } from "drizzle-orm";
import { classes, students } from "@/lib/db/schema";
import { errorResponse, isErrorResponse, requireDb, requireTeacher } from "@/lib/api-helpers";
import { findClassByPin } from "@/lib/room-access";
import type { Db } from "@/lib/db";

export const dynamic = "force-dynamic";

let ensured = false;
async function ensureTable(db: Db) {
  if (ensured) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS video_hk2_progress (
      id serial PRIMARY KEY,
      student_id integer NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      class_id integer NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      lesson_num integer NOT NULL,
      furthest_seconds integer NOT NULL DEFAULT 0,
      duration_seconds integer NOT NULL DEFAULT 0,
      watched_seconds integer NOT NULL DEFAULT 0,
      checkpoint_answered integer NOT NULL DEFAULT 0,
      checkpoint_correct integer NOT NULL DEFAULT 0,
      worksheet_answered integer NOT NULL DEFAULT 0,
      worksheet_correct integer NOT NULL DEFAULT 0,
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (student_id, lesson_num)
    )`);
  ensured = true;
}

const clamp = (v: unknown, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));

/** Học sinh ghi tiến độ: PIN lớp + đúng tên trong danh sách lớp đó. */
export async function POST(req: NextRequest) {
  const db = requireDb();
  if (isErrorResponse(db)) return db;
  const body = await req.json().catch(() => ({}));
  const pin = String(body?.pin ?? "");
  const studentId = Number(body?.studentId ?? 0);
  const lessonNum = clamp(body?.lessonNum, 0, 13);
  const duration = clamp(body?.durationSeconds, 0, 7200);
  const furthest = clamp(body?.furthestSeconds, 0, duration ? duration + 5 : 7200);
  const watched = clamp(body?.watchedSeconds, 0, 28800);
  const cpAnswered = clamp(body?.checkpointAnswered, 0, 4);
  const cpCorrect = clamp(body?.checkpointCorrect, 0, cpAnswered);
  const wsAnswered = clamp(body?.worksheetAnswered, 0, 10);
  const wsCorrect = clamp(body?.worksheetCorrect, 0, wsAnswered);
  if (!pin || !studentId || lessonNum < 1)
    return errorResponse("Thiếu thông tin tiến độ.", 400);
  try {
    const cls = await findClassByPin(db, pin);
    if (!cls) return errorResponse("Mã PIN chưa đúng.", 401);
    const me = await db.select({ id: students.id }).from(students)
      .where(and(eq(students.id, studentId), eq(students.classId, cls.id))).limit(1);
    if (!me.length) return errorResponse("Học sinh không thuộc lớp này.", 400);
    await ensureTable(db);
    // Giữ kết quả cao nhất từng đạt (xem xa nhất, câu đúng nhiều nhất),
    // học lại không bị tụt số; updated_at là lần học gần nhất.
    await db.execute(sql`
      INSERT INTO video_hk2_progress
        (student_id, class_id, lesson_num, furthest_seconds, duration_seconds,
         watched_seconds, checkpoint_answered, checkpoint_correct,
         worksheet_answered, worksheet_correct, updated_at)
      VALUES (${studentId}, ${cls.id}, ${lessonNum}, ${furthest}, ${duration},
              ${watched}, ${cpAnswered}, ${cpCorrect}, ${wsAnswered}, ${wsCorrect}, now())
      ON CONFLICT (student_id, lesson_num) DO UPDATE SET
        class_id = EXCLUDED.class_id,
        furthest_seconds = GREATEST(video_hk2_progress.furthest_seconds, EXCLUDED.furthest_seconds),
        duration_seconds = GREATEST(video_hk2_progress.duration_seconds, EXCLUDED.duration_seconds),
        watched_seconds = GREATEST(video_hk2_progress.watched_seconds, EXCLUDED.watched_seconds),
        checkpoint_answered = GREATEST(video_hk2_progress.checkpoint_answered, EXCLUDED.checkpoint_answered),
        checkpoint_correct = GREATEST(video_hk2_progress.checkpoint_correct, EXCLUDED.checkpoint_correct),
        worksheet_answered = GREATEST(video_hk2_progress.worksheet_answered, EXCLUDED.worksheet_answered),
        worksheet_correct = GREATEST(video_hk2_progress.worksheet_correct, EXCLUDED.worksheet_correct),
        updated_at = now()`);
    return NextResponse.json({ ok: true });
  } catch {
    return errorResponse("Chưa ghi được tiến độ, em cứ học tiếp nhé.", 503);
  }
}

interface ProgressRow {
  student_id: number; lesson_num: number; furthest_seconds: number;
  duration_seconds: number; watched_seconds: number;
  checkpoint_answered: number; checkpoint_correct: number;
  worksheet_answered: number; worksheet_correct: number; updated_at: string;
}

/** Giáo viên xem thống kê lớp của mình: ai đã vào, xem bao nhiêu, đúng mấy câu. */
export async function GET(req: NextRequest) {
  const session = await requireTeacher();
  if (isErrorResponse(session)) return session;
  const db = requireDb();
  if (isErrorResponse(db)) return db;
  const classId = Number(req.nextUrl.searchParams.get("classId") ?? 0);
  try {
    const mine = await db.select().from(classes)
      .where(eq(classes.teacherId, session.id)).orderBy(asc(classes.name));
    const cls = mine.find((c) => c.id === classId) ?? mine[0];
    if (!cls) return NextResponse.json({ classes: [], rows: [] });
    await ensureTable(db);
    const roster = await db.select().from(students)
      .where(eq(students.classId, cls.id)).orderBy(asc(students.id));
    const res = await db.execute(sql`
      SELECT student_id, lesson_num, furthest_seconds, duration_seconds,
             watched_seconds, checkpoint_answered, checkpoint_correct,
             worksheet_answered, worksheet_correct, updated_at
      FROM video_hk2_progress WHERE class_id = ${cls.id} ORDER BY lesson_num`);
    const progress = ((res as unknown as { rows?: ProgressRow[] }).rows ?? []) as ProgressRow[];
    return NextResponse.json({
      classes: mine.map((c) => ({ id: c.id, name: c.name })),
      classId: cls.id,
      className: cls.name,
      rows: roster.map((s, i) => ({
        studentId: s.id, stt: i + 1, name: s.name,
        lessons: progress.filter((p) => Number(p.student_id) === s.id).map((p) => ({
          lessonNum: Number(p.lesson_num),
          furthestSeconds: Number(p.furthest_seconds),
          durationSeconds: Number(p.duration_seconds),
          watchedSeconds: Number(p.watched_seconds),
          checkpointAnswered: Number(p.checkpoint_answered),
          checkpointCorrect: Number(p.checkpoint_correct),
          worksheetAnswered: Number(p.worksheet_answered),
          worksheetCorrect: Number(p.worksheet_correct),
          updatedAt: p.updated_at,
        })),
      })),
    });
  } catch {
    return errorResponse("Chưa tải được thống kê video HK2.", 503);
  }
}
