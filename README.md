# Bài tủ Karaoke (bản thử)

Sổ bài karaoke riêng của từng người trong nhà. Mở tại https://vietanhcivil-eric.github.io/KARAOKE-DEMO/

- Hồ sơ từng người hát, mỗi người một kho bài
- Tông và bản video hợp giọng của từng người
- Mức thuộc bài: muốn hát, đang tập, đã thuộc
- Danh sách theo dịp
- "Hát gì bây giờ?": gợi ý từ kho của mình, bài lâu chưa hát lên trước
- Thu âm giọng hát, tìm bài bằng giọng nói
- Phòng thu: hát theo file nhạc của mình, thu giọng thành đường riêng, chọn kiểu giọng (vang, nhại), đổi tông và tốc độ nhạc, tự cân bằng rồi lưu MP3

Video phát bằng trình phát nhúng của YouTube. App không lưu, không tải video. Dùng trong gia đình, không dùng cho kinh doanh. Xem [chính sách riêng tư](rieng-tu.html).

## Sửa app

Sửa trong `src/`, rồi chạy `npm install` và `npm run build` để tạo lại `index.html`, `ver.txt`, `rieng-tu.html`. Không sửa thẳng `index.html`.

## Thư viện

- [lamejs](https://www.npmjs.com/package/@breezystack/lamejs) 1.2.7, nén MP3, giấy phép LGPL-3.0 ([toàn văn](licenses/lamejs-LICENSE.txt)). Để nguyên thành file riêng `lamejs.iife.js`, thay được bằng bản khác.
- [Signalsmith Stretch](https://github.com/Signalsmith-Audio/signalsmith-stretch) 1.3.2, đổi tông và tốc độ, giấy phép MIT.
