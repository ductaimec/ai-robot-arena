# AI Robot Arena PoC 0.4
Mô phỏng robot dò đường phục vụ học tập. Mã nguồn Vite/TypeScript/Canvas/Pyodide Web Worker, không backend/tài khoản.
## Chạy local (bản build sẵn)
Giải nén ZIP, mở Terminal/PowerShell tại thư mục ai-robot-arena-v04:
```sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```
Windows dùng `py` nếu không có lệnh `python`. Mở http://localhost:8080/ trong Chromium/Chrome/Edge. Không mở index.html bằng file:// (Worker/WASM cần HTTP). Ctrl+C để dừng. Runtime Pyodide 0.27.7 được đóng kèm dist/runtime, không cần Internet hay npm để chạy bản build. Một Worker/robot; lần khởi tạo chờ tối đa 60s.
## Sử dụng — hai màn hình
1. Màn hình mặc định là mê cung. Nhấn từng thẻ Robot bên trái: vùng mê cung được thay bằng màn hình cấu hình riêng, với cảm biến bên trái và chương trình Python bên phải. Không cần mở tab khác. Khi đã Run/Step (kể cả Pause hoặc kết thúc), nhấn Robot chỉ chọn thông số trực tiếp trong Arena, không mở cấu hình. Reset mới mở khóa thiết kế. 
2. Thiết kế cảm biến: nhấn hướng trước/trái/phải/sau hoặc hướng chéo để chọn hoặc thêm một cảm biến tại tâm. Chọn Ray/Sector, tầm, góc; Sector có FOV và N tia. Vị trí gắn nâng cao x/y nằm trong phần mở rộng. Hình xem trước dùng hệ thân robot: phía trước lên trên, bên trái sang trái; tia có đúng độ dài tương đối. Nhấn Áp dụng cảm biến hoặc Lưu robot & về mê cung (lưu cả trường đang chỉnh). Lưu nháp trong trình duyệt.
3. Code mẫu: Robot 1 BFS tìm ô chưa khám phá gần nhất, ưu tiên hướng giảm khoảng cách Manhattan tới đích khi khởi tạo hàng đợi; Robot 2 BFS tìm ô chưa khám phá gần nhất theo thứ tự dữ liệu cảm biến. Cả hai chỉ dùng quan sát cục bộ và bộ nhớ đồ thị đã khám phá. Mẫu 1 gồm 4 Ray, mẫu 2 Sector phía trước và 3 Ray trái/phải/sau. Cần điểm gắn tại tâm, đủ 4 hướng chính và tầm >=1.5 (mặc định 3); Sector có N lẻ với tia chính giữa. Nút Nạp mẫu code + cảm biến phù hợp sẽ thay code và toàn bộ cảm biến của robot đã chọn (thao tác chủ động). Dropdown Nạp code mẫu chỉ thay code. File nguồn sẵn trong examples/robot1_goal.py và examples/robot2_bfs.py. Hai mẫu không đảm bảo tối ưu hoặc thành công với mọi map/vị trí/cấu hình.
4. Đặt vị trí xuất phát: trong cấu hình, chọn Đặt vị trí trên mê cung; hoặc ở Arena chọn Đặt điểm xuất phát và robot trong dropdown, rồi click ô trống. Độc lập cho từng robot. Không đặt lên tường, đích, robot khác. Hướng xuất phát chọn trên màn hình thiết kế.
5. Run/Pause/Step/Reset: Run hoặc Step tự về Arena. Pause dừng sau tick hiện tại; Reset xóa memory và trạng thái trận, mở khóa chỉnh sửa. Giới hạn 500 tick; tốc độ điều chỉnh delay, không đổi bước. Các robot dùng thân tròn R=.32 ô, bước 1 ô, quay 90°. Bản đồ 14×22, edit tường, đặt đích. Toàn cảnh cho người quan sát; góc nhìn robot hiện ô đã dò và hit cục bộ.
6. Từng thẻ robot có checkbox Cảm biến để bật/tắt tia đo riêng, mặc định bật cả hai; chỉ thay đổi cách nhìn, không ảnh hưởng dữ liệu cho thuật toán, không bị thay đổi khi chọn robot. Góc nhìn robot vẫn chỉ hiển thị robot được chọn theo nguyên tắc góc nhìn cục bộ. Nhấn nút Lưu của từng thẻ để xuất chính robot đó, kể cả đang chạy; không đổi robot được xem và không lưu trạng thái trận. Nút Lưu robot chọn và nút Lưu robot & về mê cung vẫn có chức năng tương ứng. Xuất .aibot JSON v2 lưu cảm biến, code, tên, màu, vị trí, hướng. Import tạo ID riêng, nếu spawn bị trùng thì chọn vị trí trống. Tương thích file v2 của PoC 0.2, không tương thích v1. Bản 0.4 dùng lại khóa localStorage v0.3 vì cấu hình v2 không đổi, giữ nháp đang có. Checkbox là tùy chọn hiển thị phiên hiện tại, không lưu vào file robot. Nếu chuyển từ 0.2, xuất .aibot rồi nhập. Không tài khoản, không backend. Giảng viên/sinh viên dùng cùng app, tối đa 4 robot/trận. Không xuất .arena hoặc bảng xếp hạng tự động.
## Mô hình toán học và API
Đọc MODEL.md: hệ tọa độ, giao tia, đĩa tròn, va chạm đồng bộ, tiêu chí sai số và giới hạn. Các phép đo chạy trên lõi hình học chứ không lấy pixel Canvas. Robot biết vị trí, hướng, tọa độ đích (giả định định vị lý tưởng). Không cung cấp sơ đồ tường hoặc trạng thái toàn cục robot khác.
```python
def decide(obs, memory):
    s = obs["sensors"].get("S1")
    if not s:
        return "WAIT"
    # Chọn tia trung tâm (ví dụ S1 hướng trước, offset 0, N lẻ).
    readings = s["readings"]
    r = readings[len(readings)//2]
    if r["distance"] > 1.32:
        return "FORWARD"
    return "TURN_LEFT"
```
`obs.position/goal` [x,y], x Đông y Bắc, heading 0=Đông/90=Bắc/180=Tây/270=Nam. `obs.tick` tick đầu; `obs.last` kết quả lệnh trước; `obs.radius` .32. `obs.sensors.S1` gồm type, origin [x,y], angle tuyệt đối CCW, range, fov và readings[]. Mỗi reading: angle tuyệt đối, distance, hit = wall/bot/boundary/null, point [x,y] tại hit hoặc đầu mút tầm đo. Các hàm dùng dict memory riêng, giá trị JSON. Lệnh FORWARD/BACKWARD/TURN_LEFT/TURN_RIGHT/WAIT. Không import, class, file/network; giới hạn code 20.000 ký tự, memory JSON khoảng 64 KiB, mỗi quyết định 700ms. Hai mẫu đã kiểm thử trên bản đồ mặc định (45 và 117 tick), đổi vị trí hai robot (34 và 156 tick), và cặp vị trí mới (47 và 123 tick), không đảm bảo tới đích ở mọi bản đồ. Cảm biến tùy chỉnh có thể không còn tương thích mẫu.
## Xây dựng từ nguồn
Node 24, Python 3.12 dùng kiểm thử. Kết nối npm registry khi cài:
```sh
npm ci
npm run dev
npm test
node --test tests/pyodide.test.mjs
node --experimental-strip-types --test tests/examples.test.mjs
npm run build
```
Vite base './', asset Worker và runtime tương đối. scripts/assets.mjs lấy runtime từ đúng bản npm. src/geometry.ts: toán hình; src/core.ts: world, robot, sensor, chuyển động; src/pack.ts: schema; src/examples.ts: Python baseline; src/runtime.ts + public/robot-worker.js + public/sandbox.py: Python; src/main.ts + src/style.css: UI. 
Kiểm thử browser tùy chọn: cài Playwright Python và Chromium; chạy HTTP server tại port 4178, `python tests/browser_test.py`. Có thể dùng ARENA_URL và ARENA_CHROMIUM. Xem tests/QA.md.
## Triển khai GitHub Pages
1. Giữ nguyên toàn bộ thư mục dist (kể cả runtime/, assets/, sandbox.py, robot-worker.js). Không sao chép riêng index.html vào Blogger. App cần được phục vụ tại HTTP(S) origin và path có dấu / cuối.
2. Kiểm thử local bằng lệnh trên. Có thể đưa dist vào host tĩnh/GitHub Pages hoặc tạo repository từ mã nguồn này. Không cần backend. Không đưa file học viên hay dữ liệu cá nhân vào repo.
3. Nếu dùng GitHub Pages: workflow mẫu .github/workflows/pages.yml chỉ chạy thủ công workflow_dispatch. Settings → Pages → Source: GitHub Actions; Actions → Deploy Arena manually. Kiểm tra URL HTTPS thật. Không cần chỉnh đường dẫn hardcode. Các chức năng cần smoke test trên URL: Step hai robot, Hardware, Python, import/export, Reset; thử từ path con. Nếu nhúng Site/Blogger, ưu tiên link mở ứng dụng trong tab riêng, hoặc iframe chỉ khi host cho phép fullscreen, download và origin phù hợp. Không đảm bảo iframe tùy nền tảng trước kiểm thử.
4. Với web server tùy chọn, phục vụ .wasm Content-Type application/wasm; .js text/javascript; .zip application/zip; không rewrite các file static vào index.html. Không ép tải runtime từ CDN.
Tài liệu: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site ; https://v6.vite.dev/guide/static-deploy
## An toàn / giới hạn
Cảm biến lý tưởng hóa hình học, không phải radar vật lý, không mô phỏng nhiễu/SLAM/động lực học. Chuyển động theo ô, hướng cardinal, thân tròn; cảm biến ở trong thân (tự thân được bỏ qua theo giả thiết). Sector lấy mẫu rời rạc, vật mỏng có thể nằm giữa tia. Không áp dụng giới hạn điểm tài nguyên chưa được duyệt. Mục tiêu là mô phỏng giáo dục, không kết nối máy thật.
Worker riêng và hạn thời gian nhằm giảm lỗi vô ý; bộ lọc AST không phải sandbox chống mã độc/gian lận. Không chạy mã chưa kiểm duyệt trên máy giảng viên, không dùng origin có dữ liệu nhạy cảm. Chưa hard memory cap WASM, chưa chống tấn công tài nguyên. Cần threat model và đánh giá độc lập trước thi chính thức.
