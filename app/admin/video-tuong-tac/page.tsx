import VideoHK2Stats from "@/components/VideoHK2Stats";

export const dynamic = "force-dynamic";

/** Giáo viên: Lớp & Phòng thi -> Thống kê video HK2. */
export default function AdminVideoHK2Page() {
  return (
    <div className="card" style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <VideoHK2Stats />
    </div>
  );
}
