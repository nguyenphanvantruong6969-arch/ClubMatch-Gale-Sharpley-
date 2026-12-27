/** BT4: dải đồi ở chân trang, hình của riêng ClubMatch. Vẽ bằng vài đường, màu lấy từ token nên đổi theo sáng / đêm; hạt mịn là `public/hat.png`. */
export default function CanhDoi() {
  return (
    <div className="chan-canh" aria-hidden="true">
      <svg viewBox="0 0 1440 280" preserveAspectRatio="none" focusable="false">
        <path className="doi-xa" d="M0 150C120 130 220 96 340 70s190 6 300 40 190 36 290 18 190-56 300-52 150 34 210 44v160H0Z" />
        <path className="doi-vang" d="M0 190c140-20 250-66 400-60s220 66 370 70 220-56 350-70 220 16 320 40v110H0Z" />
        <path className="doi-reu" d="M330 280c90-60 230-108 370-102s210 56 330 66 170-20 260-16 110 26 150 36v16Z" />
        <path className="doi-dat" d="M0 196c110 4 200 34 320 50s250-6 380 4 190 26 320 16 260-58 420-52v66H0Z" />
        <path className="doi-gan" d="M0 246c150-26 270 6 420 16s250-20 390-10 240 30 370 18 170-30 260-26v36H0Z" />
      </svg>
    </div>
  );
}
