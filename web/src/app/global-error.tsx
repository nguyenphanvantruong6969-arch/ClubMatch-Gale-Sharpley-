"use client";

/**
 * UI12: lỗi ở chính layout gốc (không còn bản dịch, không còn CSS của trang): một trang tối giản hai thứ tiếng,
 * kiểu chữ inline, có nút thử lại. Hiếm khi xảy ra; chỉ để người dùng không thấy màn hình trắng.
 */
export default function LoiToanTrang({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="vi">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#fff8f6", color: "#1e1b1a" }}>
        <style>{"button:active{filter:brightness(.82)}"}</style>
        <main style={{ maxWidth: "36rem", margin: "4rem auto", padding: "0 1rem", lineHeight: 1.6 }} role="alert">
          <h1 style={{ fontSize: "1.75rem" }}>Trang đang gặp lỗi · Something went wrong</h1>
          <p>Hãy thử lại sau ít phút. · Please try again in a few minutes.</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{ minHeight: 48, padding: "0.75rem 1.25rem", border: 0, borderRadius: 4, background: "#a14d2f", color: "#ffffff", fontWeight: 600, cursor: "pointer" }}
          >
            Thử lại · Try again
          </button>
        </main>
      </body>
    </html>
  );
}
