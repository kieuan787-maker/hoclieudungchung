import { redirect } from "next/navigation";

/**
 * Video tương tác Toán 12 học kì 2 của thầy Tâm nằm ở trang riêng
 * https://videotuongtachk2.vercel.app/ (13 video + phiếu học tập +
 * tài liệu HK2), để không tốn dung lượng Neon của hoclieudungchung.
 * Ô "Video tương tác" trong Vào lớp của em mở thẳng trang đó; địa chỉ
 * /video-tuong-tac này cũng chuyển thẳng sang đó để không còn bị 404.
 */
export default function VideoTuongTacHK2Page() {
  redirect("https://videotuongtachk2.vercel.app/");
}
