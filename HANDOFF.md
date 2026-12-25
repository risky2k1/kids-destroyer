# Handoff: "Chuyện hai đứa" (nhánh `feat/story`)

File tạm, xoá trước khi merge. Viết ngày 2026-12-25.

Trang riêng `/chuyen-hai-dua` cho hai tài khoản: timeline là **một nét bút liền** trên giấy ô ly, cuộn tới đâu vẽ tới đó, lấy mốc từ Đi chơi và Du lịch, hai người cùng viết lời nhắn. Kế hoạch có 7 task: **1–5 xong, 6 đang dở, 7 chưa làm.**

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

## Task 6, đang dở: trang truyện

Đã làm:

- Action trong `story/actions.ts` **trả lỗi thay vì redirect** khi hết phiên hoặc thiếu quyền, để không mất chữ đang viết. 18 test xanh.
- Tách `queries.ts`; `server.ts` là entry server-only, sẽ export thêm `StoryView`.
- Test giao diện viết xong nhưng chưa có component: `story/Story.test.tsx.txt`. **Đổi tên lại thành `Story.test.tsx`** rồi làm cho nó xanh.

Cần tạo trong `src/plugins/trips/story/`:

- `StoryView.tsx` (server): `getStory()` → `buildStory(trips, startedOn, vnToday())`, `provinceShapes` = `provinceDoodle(rings)` chỉ cho các tỉnh đang dùng. Không để `vn-map.json` lọt xuống client. Font `Playpen_Sans`, subset `latin` + `vietnamese`.
- `components/Story.tsx` (client), export `StoryProps`: `story, people, me {userId, displayName}, today, canManage, provinceShapes, askStart?`. Kèm `StoryEntry`, `StoryLead`, `NoteForm`, `JoinForm`, `SettingsDialog`.
- `hooks/useSave.ts`: gửi form bằng tay, `try/catch` lỗi mạng, giữ chữ khi lỗi, khoá nút khi đang lưu. Dùng cả cho xoá.
- `hooks/usePenLine.ts`, `hooks/useAutoTell.ts`, `story.css`.
- `src/app/(site)/chuyen-hai-dua/page.tsx`. Thứ tự kiểm tra: `requireModule('trips')` → chưa đăng nhập thì `/login` → có kid cookie thì `/kid` → thiếu `trips.story` thì `notFound()`. Metadata `index: false`.

Hành vi:

- Thành viên = có dòng trong `people`. Chưa phải thành viên và còn mực trống thì hiện `JoinForm` (tên điền sẵn, mực còn lại; ngày bắt đầu chỉ khi `askStart`). Hết mực thì chỉ được xem.
- "Viết thêm" ở mọi mốc; sửa/xoá chỉ với lời nhắn của mình. Thành viên chạm vào lời dẫn để sửa; mốc chưa có lời dẫn thì có nút "Thêm lời dẫn". Cài đặt: tên và ngày bắt đầu.
- Lời dẫn của mốc `i ≥ 1` nằm trong khoảng trống phía trên mốc đó, cùng bên với chữ, đáy cách mốc `LEAD_SPACE`. Mốc đầu và mốc sắp đi thì đặt trong khối chữ.
- Đi chơi có "Xem cả ngày" (giờ, việc, tên quán); du lịch hiện số ngày và các điểm.
- Mốc trước ngày bắt đầu (`day` null) không ghi "ngày N".
- Truyện trống: "Chưa có trang nào. Cho một buổi đi chơi vào truyện nhé.", link `/admin/trips` chỉ khi `canManage`.

Vẽ và chuyển động:

- HTML từ server là luồng chữ bình thường, đọc được khi không có JS; đo xong mới chuyển sang `position: absolute`. SVG `aria-hidden`.
- Đặt bề rộng (`columnOf(width).text`) → đo chiều cao → `buildStoryPath` → gán `tops`. Đo lại bằng một `ResizeObserver` và sau `document.fonts.ready`.
- Dùng `trace()` và thuộc tính `pathLength` để không gọi `getPointAtLength` mỗi khung hình. Mỗi khung chỉ ghi `stroke-dashoffset`, vị trí bút, bộ đếm và class qua ref, không `setState`. Dừng vòng lặp khi đã đuổi kịp, dọn sạch khi unmount.
- Đầu bút ở 68% chiều cao màn hình (`lengthAtY`); cuối trang thì vẽ hết. Mỗi khung tiến `max(5, 6% phần còn lại)`.
- Chữ chưa tới: opacity .38 → 1 trong .9s, nhích lên 10px. Khói cho ly/nồi/tô khi vẽ xong. Hình tỉnh dùng `upright: true` để không bị lật gương.
- "Tự kể" cuộn 85px/s, dừng khi cuộn, chạm, bấm phím hoặc tới cuối. `prefers-reduced-motion`: ẩn nút, không khói, không chuyển cảnh, nét nhảy thẳng tới chỗ cuộn.
- Màu: giấy `#fffdf4`, ô `#7a83ff40` cách 24px, chữ `#23204a`, chữ phụ `#5d5a80`, nét `#3c1f9e` dày 3.2, nét chì `#3c1f9e26` dày 2, nét sắp đi `3 9` dày 2.4, mực xanh `#1b3f8b`, mực hồng `#c2185b`.

## Task 7: bìa vở và kiểm tra cuối

- `src/plugins/trips/cover/` (`StoryCover`, một nét thành ly cà phê, không import từ `story`), thêm vào `src/themes/notebooks/art.tsx`.
- Showcase sau `trips`: `key: 'story', kind: 'app', title: 'Chuyện hai đứa', description: 'Một nét bút, viết mãi chưa xong', href: TRIPS_PATHS.story, tone: 'blue', needsLogin: true`. Cập nhật `src/plugins/registry.test.ts`.
- Chạy `pnpm test`, `test:db`, `lint`, `typecheck`, `build`.
- Xem trên trình duyệt ở 390×844 và 1100×800, có và không reduced motion, với 0, 1 và 60 mốc: nét không cắt qua chữ, lưu lỗi vẫn giữ chữ, hai tài khoản viết hai mực, tài khoản thiếu quyền thấy 404.
- Sau đó nhờ một agent độc lập soát cả nhánh.

## Lưu ý

- **Chưa áp migration lên Supabase thật.** Phải áp trước khi deploy nhánh này, nếu không `/admin/trips/[id]` sẽ lỗi với `super_admin`. Cả hai việc chờ chủ repo đồng ý.
- `story.db.test.ts` tự dừng nếu local đã có người trong `trp_story_people` (chỉ có hai mực), để không xoá dữ liệu của ai.
- Không đưa tên, ngày hay lời nhắn thật vào code, seed hoặc test.
