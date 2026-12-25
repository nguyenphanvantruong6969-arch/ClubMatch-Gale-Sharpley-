# Luật dữ liệu: 20 điều ClubMatch phải theo

Đọc trước khi thêm, sửa hoặc xuất bất kỳ dữ liệu cá nhân nào trên web. Tra cứu ngày 24/12/2026.

> **Đây không phải tư vấn pháp lý.** Luật sư về dữ liệu cá nhân phải xác nhận trước khi dùng với học sinh thật.
> Tài liệu chỉ ghi luật và cách kiểm. Kho mã này công khai, nên không ghi lỗ hổng, cài đặt hay tình trạng tuân thủ vào đây.

## Cách dùng

- **Bắt buộc** (điều 1 đến 14): luật Việt Nam đang có hiệu lực, áp dụng khi ClubMatch xử lý dữ liệu của học sinh ở Việt Nam.
- **Chuẩn thiết kế** (điều 15 đến 20): GDPR của Liên minh châu Âu. ClubMatch tự theo để không phải làm lại sau này.
- GDPR thành **bắt buộc** khi ClubMatch chủ ý phục vụ trường hoặc học sinh đang ở EU ([Điều 3 khoản 2][gdpr], [hướng dẫn 3/2018 của EDPB][edpb3]). Trang web mở được từ châu Âu thì chưa đủ.
- Khi hai luật khác nhau, chọn mức bảo vệ học sinh cao hơn. Nếu không thể theo cả hai, dừng lại và hỏi luật sư.
- Cột «ClubMatch phải làm» là cách dự án hiểu và áp dụng, không phải lời của luật.

## Bắt buộc: luật Việt Nam

| # | Căn cứ | Luật yêu cầu | ClubMatch phải làm | Cách kiểm |
|---|---|---|---|---|
| 1 | [Luật 91/2025][l91] Điều 9 khoản 2 đến 4; [NĐ 356/2025][nd356] Điều 6 khoản 3 | Đồng ý phải tự nguyện, rõ ràng, riêng cho từng mục đích. Im lặng không phải là đồng ý. Không được đặt sẵn đồng ý. | Mỗi mục đích một lựa chọn riêng. Không ô nào tick sẵn. Nút từ chối ngang hàng nút đồng ý. | `web/tests/ck1_hop_dong_y.test.ts`; mở trang bằng cửa sổ ẩn danh |
| 2 | NĐ 356/2025 Điều 6 khoản 1, 2 | Phải kiểm chứng được ai đồng ý, lúc nào, với nội dung gì. Bên kiểm soát chịu trách nhiệm chứng minh. | Lưu người đồng ý, thời điểm và phiên bản văn bản. Đổi văn bản thì đổi phiên bản và hỏi lại. | `web/tests/dong_y.test.ts`, `tests/test_a5_dong_y.py` |
| 3 | Luật 91/2025 Điều 10; NĐ 356/2025 Điều 5 khoản 2 | Được rút lại đồng ý. Trả lời trong 2 ngày làm việc, làm xong trong 15 ngày (20 ngày nếu cần bên xử lý hoặc bên thứ ba). | Chỗ nào xin đồng ý thì chỗ đó có cách rút. Ghi ngày nhận và hạn của từng yêu cầu. | `web/tests/ck1_phan_tich_dong_y.test.ts`; thử rút một lần |
| 4 | Luật 91/2025 Điều 3 khoản 2 | Chỉ thu và xử lý trong phạm vi, mục đích cụ thể, rõ ràng. | Mỗi trường dữ liệu mới ghi rõ mục đích trong PR. Không thu số điện thoại, địa chỉ nhà hay ngày sinh đầy đủ. | Đọc migration: không nêu được mục đích thì bỏ cột |
| 5 | Luật 91/2025 Điều 3 khoản 3, Điều 14 khoản 1 | Chỉ giữ trong thời gian phù hợp với mục đích. Xong mục đích hoặc hết hạn thì xoá. | Mỗi bảng có thời hạn giữ trong [LT_LUU_TRU_DU_LIEU.md](../LT_LUU_TRU_DU_LIEU.md). | `tests/test_lt1_luu_giu.py`; bảng mới phải có dòng thời hạn |
| 6 | Luật 91/2025 Điều 14; NĐ 356/2025 Điều 5 khoản 4 | Xoá khi được yêu cầu. Trả lời trong 2 ngày làm việc, xoá xong trong 20 ngày (30 ngày nếu cần bên xử lý hoặc bên thứ ba). Không xoá được thì báo lý do. | Xoá cả dữ liệu, tệp và liên kết phụ huynh trong hạn. Không khôi phục trái phép. | `tests/test_lt2_xoa_theo_yeu_cau.py`; thử trọn vòng bằng học sinh giả |
| 7 | Luật 91/2025 Điều 4 khoản 1 điểm c, d; NĐ 356/2025 Điều 5 khoản 3 | Được xem, sửa và nhận dữ liệu của mình. Trả lời trong 2 ngày làm việc, làm xong trong 10 ngày (15 ngày nếu cần bên khác). | Có cách trả một học sinh toàn bộ dữ liệu của chính em đó, không lẫn dữ liệu người khác. | `tests/test_w2_rls.py`; xuất thử cho một học sinh giả |
| 8 | Luật 91/2025 Điều 24; [Luật Trẻ em][lte] Điều 1, Điều 21 | Trẻ em là người dưới 16 tuổi. Người đại diện thực hiện quyền thay trẻ. Tiết lộ đời sống riêng tư của trẻ từ 7 tuổi cần cả trẻ và người đại diện đồng ý. | Không công khai tên kèm điểm, ảnh, video hay lý do kết quả. Phụ huynh đã xác minh được yêu cầu thay con. | `tests/test_d5_phu_huynh.py`; đăng nhập bằng một học sinh khác và thử xem |
| 9 | Luật Trẻ em Điều 54 khoản 2 | Bên cung cấp dịch vụ trên mạng phải bảo đảm an toàn và bí mật đời sống riêng tư cho trẻ em. | Không quảng cáo, không hồ sơ học sinh công khai, không cho người ngoài trường liên hệ học sinh. | `tests/test_w2_rls.py` (người chưa đăng nhập không đọc được); soát từng tính năng mới |
| 10 | NĐ 356/2025 Điều 4 khoản 1 | Vị trí từ dịch vụ định vị, sức khoẻ, tôn giáo và dữ liệu theo dõi hành vi trên mạng là dữ liệu nhạy cảm. | Không hỏi và không suy đoán các loại này. Ảnh, video không giữ thông tin vị trí. Không theo dõi hành vi từng học sinh. | `web/tests/phan_tich.test.ts`; tải lên một ảnh có vị trí rồi đọc lại tệp |
| 11 | Luật 91/2025 Điều 20 khoản 1, 2; NĐ 356/2025 Điều 17, 18 | Lưu hoặc xử lý ở nước ngoài là chuyển dữ liệu xuyên biên giới. Nộp hồ sơ đánh giá trong 60 ngày từ lần chuyển đầu tiên, trừ trường hợp được miễn. | Mỗi dịch vụ ngoài phải có tên, nước đặt máy chủ và dữ liệu nhận trong chính sách. Soạn hồ sơ trước khi nhận dữ liệu thật. | So danh sách dịch vụ trong mã với trang quyền riêng tư |
| 12 | Luật 91/2025 Điều 21, Điều 38 khoản 2, 3; NĐ 356/2025 Điều 19, 41 | Lập hồ sơ đánh giá tác động từ khi bắt đầu xử lý, nộp trong 60 ngày. Doanh nghiệp nhỏ có miễn trừ, nhưng không áp dụng cho bên kinh doanh dịch vụ xử lý dữ liệu. | Cập nhật bản đánh giá khi thêm mục đích hoặc bên nhận mới. Hỏi luật sư trước khi dựa vào miễn trừ. | PR thêm mục đích hoặc dịch vụ mới phải nhắc tới bản đánh giá |
| 13 | Luật 91/2025 Điều 37 khoản 1 điểm a, khoản 2 điểm a, b | Bên xử lý chỉ nhận dữ liệu sau khi có thoả thuận, và chỉ xử lý đúng thoả thuận. | Trường ký thoả thuận xong mới mở cổng cho học sinh. Không dùng dữ liệu của trường cho việc khác. | `tests/test_a5_dong_y.py` (mở cổng cần thoả thuận) |
| 14 | Luật 91/2025 Điều 23 khoản 1, 2; NĐ 356/2025 Điều 28 | Vi phạm có thể gây hại thì báo cơ quan chuyên trách trong 72 giờ từ khi phát hiện, và lập biên bản. | Có quy trình một trang: ai quyết định, báo ai, nội dung gì. Báo trường ngay khi biết. | Diễn tập trên giấy mỗi học kỳ, bấm giờ |

## Chuẩn thiết kế: GDPR

| # | Căn cứ | Luật yêu cầu | ClubMatch phải làm | Cách kiểm |
|---|---|---|---|---|
| 15 | [GDPR][gdpr] Điều 8 | Khi dựa vào đồng ý, trẻ dưới 16 tuổi cần phụ huynh cho phép. Mỗi nước được hạ ngưỡng tuổi, thấp nhất là 13. Phải cố gắng hợp lý để xác minh. | Trường xác nhận ai là phụ huynh. Không chỉ dựa vào ô tự khai. Ngưỡng tuổi cài được theo nước. | Học sinh giả tự nhận là phụ huynh bằng email khác thì không qua được |
| 16 | GDPR Điều 12 khoản 1, 3 | Thông tin cho trẻ em phải rõ, dễ hiểu. Trả lời yêu cầu trong một tháng. | Có bản giải thích ngắn cho học sinh, tách khỏi bản đầy đủ. | Nhờ một học sinh lớp 6 đọc và kể lại |
| 17 | GDPR Điều 22 | Quyết định hoàn toàn tự động có ảnh hưởng đáng kể thì phải có người xem lại, và người bị ảnh hưởng được phản đối. | Kết quả luôn có lý do dễ hiểu, đường khiếu nại và người của trường xử lý. | `tests/test_c4_khieu_nai.py`, `web/tests/ly_do.test.ts` |
| 18 | GDPR Điều 25 | Bảo vệ dữ liệu từ khâu thiết kế và theo mặc định. | Bảng mới bật phân quyền theo dòng ngay trong migration. Lựa chọn mặc định là lựa chọn riêng tư nhất. | `tests/test_w2_rls.py` (mọi bảng bật RLS) |
| 19 | GDPR Điều 28 khoản 2, 3 | Hợp đồng với bên xử lý phải có: làm theo chỉ dẫn, bảo mật, bên xử lý phụ, hỗ trợ quyền của người dùng, báo sự cố, trả hoặc xoá khi kết thúc, cho kiểm tra. | Thoả thuận với trường có đủ bảy mục này. Thêm bên xử lý phụ thì báo trường trước. | Đối chiếu thoả thuận với bảy mục mỗi lần đổi phiên bản |
| 20 | GDPR Điều 32 | Bảo mật tương xứng rủi ro: mã hoá, khôi phục được, kiểm tra định kỳ. | Mã hoá khi truyền và khi lưu, kể cả bản sao lưu. Diễn tập khôi phục định kỳ. | `tests/test_lt5_dien_tap.py`, `web/tests/bao_mat_csp.test.ts` |

## Luật dễ nhầm là phải theo

- **AI Act:** hệ thống chạy theo luật do con người viết không tính là AI ([Recital 12][r12]). Bộ xếp chỗ hiện tại là loại này. Thêm máy học để gợi ý hay chấm điểm thì phải xét lại, vì [Phụ lục III][a3] coi vài việc trong giáo dục là rủi ro cao.
- **Gói sửa GDPR (Digital Omnibus):** tới cuối tháng 11/2026 chưa thành luật. Không thiết kế theo bản dự thảo.

## Trước khi gộp một PR đụng tới dữ liệu cá nhân

- [ ] Nêu mục đích của từng trường dữ liệu mới (điều 4) và thời hạn giữ (điều 5).
- [ ] Bảng mới bật RLS và có test phân quyền (điều 18).
- [ ] Yêu cầu xoá có xoá cả dữ liệu mới này (điều 6).
- [ ] Không có dữ liệu nhạy cảm (điều 10) và không công khai dữ liệu của trẻ em (điều 8).
- [ ] Dịch vụ ngoài mới: có trong chính sách, thoả thuận và bản đánh giá (điều 11, 12, 13).
- [ ] Đổi chính sách, điều khoản hoặc câu đồng ý: Truong duyệt câu chữ và tăng phiên bản (điều 2).

## Nguồn và giới hạn

- Luật Việt Nam đọc từ Công báo và cơ sở dữ liệu văn bản của Bộ Tư pháp. Số điều, khoản được đối chiếu bằng công cụ đọc trang, chưa so từng chữ với bản in.
- GDPR: liên kết trỏ tới bản chính thức trên EUR-Lex. Nội dung các điều được đọc qua bản chép gdpr-info.eu, vì EUR-Lex không tải được lúc tra cứu.
- Xem lại tài liệu này sáu tháng một lần, hoặc khi có luật mới.

[l91]: https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2025/6/45578/57730-1-2025971-97291-2025-qh15.pdf
[nd356]: https://vbpl.moj.gov.vn/TW/Lists/vbpq/Attachments/187276/ND.356.2025.doc
[lte]: https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/9/108-vbhn-vpqh.pdf
[gdpr]: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32016R0679
[edpb3]: https://www.edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines_3_2018_territorial_scope_after_public_consultation_en_1.pdf
[r12]: https://ai-act-service-desk.ec.europa.eu/en/ai-act/recital-12
[a3]: https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3
