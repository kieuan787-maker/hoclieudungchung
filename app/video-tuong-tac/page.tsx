import VideoHK2Frame from "@/components/VideoHK2Frame";

export const dynamic = "force-dynamic";

/** Học sinh xem video tương tác HK2 trong khung, hệ thống ghi kết quả theo tên đã chọn. */
export default function VideoTuongTacHK2Page() {
  return (
    <div className="card" style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <VideoHK2Frame />
    </div>
  );
}
