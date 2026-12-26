# Handoff: "Chuyện hai đứa" (nhánh `feat/story`)

File tạm, xoá trước khi merge. Viết ngày 2026-12-25, cập nhật 2026-12-26.

Trang riêng `/chuyen-hai-dua` cho hai tài khoản: timeline là **một nét bút liền** trên giấy ô ly, cuộn tới đâu vẽ tới đó, lấy mốc từ Đi chơi và Du lịch, hai người cùng viết lời nhắn. Kế hoạch có 7 task: **cả 7 đã viết xong; còn `pnpm test:db` và các việc ở mục "Còn lại".**

## Bắt đầu ở máy khác

```bash
git fetch && git switch feat/story && pnpm install
pnpm exec supabase start           # cần Docker
pnpm exec supabase migration up    # thêm bảng trp_story*; không dùng db reset nếu còn dữ liệu local
pnpm test src/plugins/trips && pnpm typecheck
```

`.env*` không có trong git, phải tự có ở máy đó. Spec, plan và mẫu HTML nằm trong `docs/` (gitignore), chỉ có ở máy cũ; file này đủ để làm tiếp nếu thiếu chúng.

## Đã xong

| Task | Commit    | Nội dung                                                                                        |
| ---- | --------- | ----------------------------------------------------------------------------------------------- |
| 1    | `617f57a` | Migration `20261225000000_story.sql`, quyền `trips.story`, test RLS `src/test/story.db.test.ts` |
| 2    | `68c1c05` | `homeFor`: tài khoản không thuộc gia đình về `/`                                                |
| 3    | `4bd4d56` | `story/lib`: `buildStory`, `autoLead`, `pickShape`, schema, thông báo lỗi                       |
| 4    | `df8e8ce` | Khối "Chuyện hai đứa" ở `/admin/trips/[id]`, `getStory`, các action                             |
| 5    | `e2e9b56` | `penPath.ts` (`buildStoryPath`, `curve`, `trace`, `dayAt`), `doodles.ts` (8 hình)               |

Lần chạy gần nhất: `pnpm test:db` 96/96 (sau Task 1), `pnpm test` 679/679 (sau Task 2), sau đó chạy riêng phần `trips`.

## Task 6 và 7 (2026-12-26)

- Trang `/chuyen-hai-dua` (`StoryView`, `components/`, `hooks/`, `story.css`), bìa vở `trips/cover`, mục showcase `story`.
- `penPath.ts`: nét vòng phía trên lời dẫn rồi rời cột chữ trước khi đi xuống; tay cầm đường cong bị giới hạn để không vọt lố ở đoạn ngắn.
- Sau khi soát độc lập: người vào sau không ghi đè ngày bắt đầu; lưu cài đặt hoặc khung admin không ghi đè trường không đổi; ghi chú, người đi cùng và toạ độ không gửi xuống trình duyệt (`lib/page.ts`); xuống dòng CRLF tính là một ký tự; đóng form thì trả lại tiêu điểm bàn phím.
- Đã chạy: `pnpm test`, `lint`, `typecheck`, `build`. Đã xem bằng Chrome với **Supabase giả**, ở 390×844 và 1100×800, có và không reduced motion, 0/1/60 mốc.

## Còn lại

- Chạy `pnpm test:db` ở máy có Docker, và thử một lượt với Supabase local thật.
- Quyết định về RLS (chưa sửa): khi bỏ một buổi khỏi truyện (`included = false`), tài khoản có `trips.story` vẫn đọc được lời dẫn và lời nhắn của buổi đó qua API; và policy `story_read` trên `trp_trips` cho họ đọc cả cột `note` qua API, dù trang không gửi.

## Lưu ý

- **Chưa áp migration lên Supabase thật.** Phải áp trước khi deploy nhánh này, nếu không `/admin/trips/[id]` sẽ lỗi với `super_admin`. Cả hai việc chờ chủ repo đồng ý.
- `story.db.test.ts` tự dừng nếu local đã có người trong `trp_story_people` (chỉ có hai mực), để không xoá dữ liệu của ai.
- Không đưa tên, ngày hay lời nhắn thật vào code, seed hoặc test.
