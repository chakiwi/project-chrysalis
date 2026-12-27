# MASTER PLAN: KHU PHỐ KÍN – DỰ ÁN KÉN (3D SURVIVAL & MYSTERY)

> **Mục đích tài liệu:** Đây là tài liệu định hướng kỹ thuật, nghệ thuật và lộ trình phát triển chuẩn để nạp trực tiếp vào AI Coding Agent (Antigravity). Mọi quyết định code đều phải tuân thủ kiến trúc và thứ tự giai đoạn trong file này.

---

## PHẦN 1: ĐÁNH GIÁ & CHỐT QUYẾT ĐỊNH KỸ THUẬT

### 1. Đánh giá Đồ họa (Từ ảnh tham khảo *Survival Log*)

* **Bản chất đồ họa trong ảnh:** Đây không phải pixel art mà là phong cách **Stylized Low-Poly 3D** (3D khối gọn, bề mặt mịn/nhám rõ ràng, không dùng texture ảnh chụp phức tạp mà ăn điểm nhờ **ánh sáng động, đổ bóng mềm và phối màu tương phản** giữa đèn vàng ấm trong nhà và bóng tối lạnh ngoài phố).
* **Khả năng Antigravity làm được:** **Rất khả thi** nếu dùng **Three.js / React Three Fiber (R3F)**. AI có thể code ra các mô hình 3D khối ghép (procedural geometry) sạch sẽ, sắc nét ở độ phân giải cao (không răng cưa), hoặc nạp thêm model `.glb` nhẹ (từ Kenney/Sketchfab) về sau mà không cần viết lại code.

### 2. Chốt Góc Nhìn: Góc nhìn Thứ Nhất (FPS) vs Thứ Ba (TPS) vs Xiên (Isometric)

* **Loại bỏ góc nhìn xiên (Isometric):** Đúng như cảm nhận của bạn, góc nhìn này hợp với game quản lý/xây dựng nhưng làm giảm độ hồi hộp, mất cảm giác rợn gáy khi trốn trong tiệm tạp hóa và soi manh mối trinh thám.
* **Chốt Góc nhìn Thứ Nhất (FPS) làm mặc định (Có thể mở rộng góc nhìn thứ 3 sau):**
  * **Về trải nghiệm:** Cực kỳ kịch tính cho thể loại sinh tồn + kinh dị trinh thám. Cảm giác cầm đèn pin soi từng kệ hàng, ghé mắt nhìn qua khe cửa cuốn xem zombie đi qua, hay cầm tờ giấy nhớ lên sát mặt đọc sẽ "đã" hơn gấp nhiều lần.
  * **Về kỹ thuật vibe code:** FPS dễ làm hơn TPS rất nhiều ở giai đoạn đầu vì **chưa cần hệ thống xương/animation nhân vật phức tạp** (đi, chạy, xoay người, cầm đồ). Chỉ cần một Camera + Capsule Collider + hệ thống Raycast (nhìn vào đâu tương tác đó).

### 3. Tech Stack Tối Ưu Cho Web 3D & Co-op

* **Core:** React + Vite + TypeScript + Tailwind CSS (UI túi đồ, Radio, Bảng Án cực đẹp và nhanh).
* **3D Engine:** **React Three Fiber (R3F)** + `@react-three/drei` (hỗ trợ sẵn đèn, bóng đổ, camera, skybox, pointer lock).
* **Vật lý (Physics):** **`@react-three/rapier`** (Engine vật lý viết bằng Rust chạy WebAssembly — cực nhẹ, xử lý va chạm, cầm/ném đồ vật, đi cầu thang mượt mà).
* **Quản lý State:** **Zustand** (tách biệt logic game khỏi vòng lặp render 3D để không bị tụt FPS).
* **Multiplayer Co-op (Giai đoạn sau):** Firebase Realtime Database / PartyKit / Socket.io.

---

## PHẦN 2: LUẬT THÉP CHO ANTIGRAVITY (AI CODING RULES)

1. **Kiến trúc Modular (Tách biệt tuyệt đối):**
   * Mọi đồ vật tương tác phải kế thừa từ 1 hệ thống `Interactable` chung (có ID, tên, trọng lượng, hành động: Nhặt / Kiểm tra / Sử dụng / Đóng-Mở).
   * Mọi tòa nhà phải là một Component độc lập (Prefab) có thể đặt ở bất kỳ tọa độ `(x, y, z)` nào trên bản đồ.
2. **Tối ưu hiệu năng cho Map Lớn (Bắt buộc từ Giai đoạn 2–3):**
   * Dùng `InstancedMesh` cho các vật thể lặp lại nhiều (gạch lát, cột đèn, cây cối, kệ hàng).
   * Giới hạn số lượng đèn chiếu có đổ bóng (`castShadow`), ưu tiên dùng đèn môi trường + 1 đèn pin của người chơi + đèn điểm không đổ bóng cho nội thất.
3. **Data-Driven:** Toàn bộ danh sách vật phẩm, tỷ lệ rớt đồ (Loot Table), manh mối và cốt truyện phải nằm trong thư mục `src/data/*.json`, cấm hardcode trong file `.tsx`.
4. **Không nhảy cóc giai đoạn:** Chỉ chuyển sang giai đoạn tiếp theo khi giai đoạn hiện tại đã chạy ổn định, không lỗi console và đạt đủ tiêu chí kiểm thử.

---

## PHẦN 3: LỘ TRÌNH PHÁT TRIỂN 5 GIAI ĐOẠN (SANDBOX-FIRST)

### GIAI ĐOẠN 1: PHÒNG LAB VẬT LÝ & TƯƠNG TÁC (THE SANDBOX)

* **Bối cảnh:** Chỉ có một mặt sàn phẳng rộng (kiểu sân tập lưới ô vuông) + ánh sáng cơ bản. **Chưa làm nhà, cây cối hay địa hình.**
* **Mục tiêu kỹ thuật:**
  1. **FPS Controller:** Di chuyển `WASD`, chạy nhanh `Shift`, ngồi `Ctrl`, nhảy `Space`, xoay góc nhìn mượt bằng chuột (Pointer Lock), có va chạm vật lý chuẩn (Rapier).
  2. **Hệ thống Nhìn & Tương tác (Raycast):** Tâm ngắm ở giữa màn hình. Khi nhìn vào vật thể trong tầm tay, hiện viền sáng (highlight) + chữ gợi ý (`[E] Nhặt`, `[F] Kiểm tra`, `[Chuột trái] Sử dụng`).
  3. **Tương tác vật lý thực:**
     * Nhặt, cầm lơ lửng trước mặt và ném đồ vật (thùng carton, chai nước, hộp đồ hộp) có trọng lực và va chạm lăn lóc.
     * Tương tác cửa bản lề (mở/đóng xoay trục) và ngăn kéo tủ (trượt ra/vào).
     * Chế độ **Inspect (Soi đồ):** Đưa một tờ giấy/vật phẩm lại gần camera, cho phép xoay 360 độ để đọc chữ trên đó (nền tảng cho gameplay trinh thám sau này).
  4. **Đèn pin & Túi đồ cơ bản:** Bật/tắt đèn pin (`T` hoặc `F`), thanh Hotbar 5 ô bên dưới màn hình.
* **Tiêu chí hoàn thành:** Nhân vật đi lại mượt, cầm/ném/đọc được ít nhất 5 loại đồ vật mẫu, mở được cửa mẫu trên mặt sàn phẳng mà không bị xuyên tường hay kẹt vật lý.

---

### GIAI ĐOẠN 2: XÂY DỰNG MODEL NHÀ ĐỘC LẬP & THUẬT TOÁN RANDOM LOOT

* **Mục tiêu kỹ thuật:**
  1. **Hệ thống Prefab Tòa Nhà (Làm từng cái riêng lẻ để test):**
     * **Prefab 1:** *Tiệm Tạp Hóa* (quầy thu ngân, 4 dãy kệ hàng, tủ đông, cửa cuốn mặt tiền, kho nhỏ phía sau).
     * **Prefab 2:** *Tiệm Vật Liệu Xây Dựng* (kệ sắt, bàn chế tạo, cửa sau).
     * **Prefab 3:** *Hiệu Thuốc / Siêu Thị Mini* (nhiều lối vào, cửa kính).
  2. **Thuật toán Spawn Đồ & Random Loot:**
     * Mỗi tòa nhà có các **Spawn Point** (điểm đặt đồ trên kệ, trong ngăn kéo, dưới gầm quầy) được gắn tag: `food_shelf`, `medical_cabinet`, `hardware_rack`, `clue_spot`.
     * Khi khởi tạo màn chơi, thuật toán đọc `loot_tables.json` + **Seed ngẫu nhiên** để tự động rải đồ vật 3D lên đúng các kệ hàng (đảm bảo mỗi lần chơi mới hoặc vào nhà mới, vị trí và số lượng đồ loot đều khác nhau nhưng hợp lý với loại cửa tiệm).
* **Tiêu chí hoàn thành:** Load được từng ngôi nhà riêng lẻ, đi vào bên trong không bị kẹt va chạm, đồ vật tự động xuất hiện ngẫu nhiên trên các kệ và có thể nhặt/tương tác bình thường.

---

### GIAI ĐOẠN 3: ĐỊA HÌNH BẢN ĐỒ LỚN (KHU PHỐ 4 – QUẬN BẠCH DƯƠNG)

* **Mục tiêu kỹ thuật:**
  1. **Hệ thống Map Rộng & Phân Khu Đặc Trưng:**
     * Xây dựng trục đường nhựa chính, vỉa hè, ngã tư đèn đỏ, hẻm nhỏ, bãi đất trống, khu chung cư, bệnh viện và **Bức tường bê tông cách ly cao 6m** bao quanh rìa map.
     * Tích hợp hệ thống **Chunking / Frustum Culling** hoặc ẩn nội thất nhà ở xa để map rộng nhưng vẫn giữ vững 60 FPS.
  2. **Chu kỳ Ngày – Đêm & Thời tiết:**
     * Ánh sáng mặt trời chuyển dần từ Sáng → Chiều tà → Đêm tối đen (bắt buộc dùng đèn pin).
     * Hiệu ứng sương mù (Fog) giúp tăng độ bí ẩn, đồng thời che tầm nhìn xa để tối ưu hiệu năng.
  3. **Lắp ráp Prefab:** Đặt các tòa nhà từ Giai đoạn 2 vào đúng vị trí quy hoạch trên bản đồ.
* **Tiêu chí hoàn thành:** Người chơi đi bộ khám phá tự do quanh Khu phố 4 rộng lớn, đi từ ngoài đường vào trong từng cửa tiệm mượt mà, chu kỳ ngày đêm hoạt động tốt.

---

### GIAI ĐOẠN 4: SINH TỒN, AI ZOMBIE & CO-OP ONLINE

* **Mục tiêu kỹ thuật:**
  1. **Chỉ số sinh tồn:** Đói, Khát, Máu, Stamina, Tinh thần (Sanity). Ăn/uống đồ nhặt được để hồi phục.
  2. **Gia cố căn cứ:** Dùng ván gỗ/thép nhặt được đóng đinh chặn cửa cuốn, cửa sổ.
  3. **AI Zombie cơ bản:** Đi lang thang ngoài phố, phản ứng với **Tiếng ồn** và **Ánh đèn pin**, biết đập phá cửa gỗ/cửa cuốn.
  4. **Co-op Online (3–4 người):** Tạo phòng mã 4 ký tự, đồng bộ vị trí người chơi khác (hiển thị model đơn giản), đồng bộ trạng thái cửa đóng/mở và vật phẩm đã bị nhặt.

---

### GIAI ĐOẠN 5: TÍCH HỢP CỐT TRUYỆN "DỰ ÁN KÉN" (STORY INTEGRATION)

* **Nguyên tắc:** Tái sử dụng toàn bộ hệ thống map, nhà và vật phẩm ở Giai đoạn 1–4, chỉ bổ sung/tùy biến các địa điểm đặc biệt và nạp dữ liệu từ `STORY_BIBLE.md`.
* **Các tính năng cốt truyện cần lắp ghép:**
  1. **Cố định manh mối khởi đầu (Fixed Story Spawns):** Đè lên thuật toán random loot để luôn đặt đúng 2 thùng nước *K-00* dưới quầy Tiệm Tạp Hóa, sổ đơn hàng ở Tiệm Vật Liệu, băng CCTV ở Siêu Thị Mini.
  2. **Máy Radio & Audio Forensics:** Đặt máy Radio 3D trong tiệm; bấm `[E]` mở UI vặn tần số (94.5 MHz của Chú Lâm) và thanh chỉnh tốc độ 0.4x (giải mã Twist #1).
  3. **Bảng Án (Evidence Board):** Bảng ghim treo tường trong tiệm cho phép ghim manh mối đã soi và kéo dây đỏ nối các mâu thuẫn.
  4. **Tùy biến địa điểm cốt truyện:** Mở khóa dần theo 5 Chương (Xe cứu thương lật ở Ngã Tư, Chung cư Tòa B – Hội Bàn Cân, Tầng hầm Bệnh viện Bạch Dương, Nắp cống dẫn xuống Hầm Quan Sát 04).

---

## PHẦN 4: BỘ PROMPT COPY-PASTE CHO ANTIGRAVITY

### Prompt 0: Khởi tạo dự án & Nạp kế hoạch (Chạy đầu tiên)

> Hãy đọc kỹ file `MASTER_PLAN_PROJECT_CHRYSALIS.md`. Đây là kế hoạch tổng thể cho dự án game 3D sinh tồn trinh thám của chúng ta. Bước đầu tiên, hãy khởi tạo dự án bằng **Vite + React + TypeScript + Tailwind CSS**, cài đặt sẵn `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/rapier`, `zustand` và `lucide-react`. Tạo cấu trúc thư mục rõ ràng (`src/components/3d`, `src/components/ui`, `src/store`, `src/data`, `src/systems`) và chưa cần viết logic phức tạp. Xác nhận lại với tôi khi đã setup xong và hiểu rõ luật ở Phần 2.

### Prompt 1: Bắt đầu Giai đoạn 1 (Phòng Lab Vật Lý & Tương Tác)

> Bây giờ chúng ta bắt đầu **Giai đoạn 1: Phòng Lab Vật Lý & Tương Tác**. Hãy tạo một cảnh 3D theo phong cách Stylized Low-Poly sắc nét (ánh sáng ấm kết hợp đổ bóng mềm) chỉ gồm một mặt sàn phẳng có lưới ô vuông lớn và tường bao thấp để test. Xây dựng các tính năng sau:
>
> 1. **FPS Player Controller** dùng `@react-three/rapier` (WASD di chuyển, Shift chạy, Space nhảy, Pointer Lock xoay chuột mượt).
> 2. **Đèn pin** gắn theo góc nhìn camera (bật/tắt bằng phím `F`).
> 3. **Hệ thống Raycast Interactable** với tâm ngắm giữa màn hình. Đặt sẵn 5 vật thể mẫu trên sàn để test:
>    * 1 thùng carton & 1 chai nước (có thể bấm `E` cầm lên trước mặt và bấm chuột trái ném đi có vật lý rơi/lăn).
>    * 1 mảnh giấy ghi chú (bấm `E` để đưa sát camera vào chế độ **Inspect**, xoay được để đọc chữ, bấm `Esc` hoặc `E` để bỏ xuống).
>    * 1 cánh cửa bản lề mẫu (bấm `E` để đóng/mở xoay mượt có va chạm vật lý).
>    * 1 đồ hộp (bấm `E` để cất vào thanh Hotbar 5 ô bên dưới màn hình). Hãy đảm bảo tách rõ component `Player.tsx`, `InteractableItem.tsx`, `InspectModal.tsx` và quản lý state bằng Zustand.

### Prompt 2: Bắt đầu Giai đoạn 2 (Sau khi Giai đoạn 1 đã chạy mượt)

> Giai đoạn 1 đã chạy tốt. Bây giờ sang **Giai đoạn 2: Prefab Tòa Nhà & Random Loot**.
>
> 1. Hãy tạo một Prefab 3D độc lập là `ConvenienceStore.tsx` (Tiệm Tạp Hóa) theo phong cách Low-Poly 3D sắc nét giống *Survival Log*: có tường, sàn gạch, quầy thu ngân, 3 dãy kệ hàng, tủ đông, cửa cuốn mặt tiền đóng mở được và đèn trần ánh sáng vàng ấm.
> 2. Tạo hệ thống `LootSpawner` đọc dữ liệu từ `src/data/loot_tables.json`. Định nghĩa các tọa độ `SpawnPoint` trên các kệ hàng và dưới quầy thu ngân. Mỗi khi tải lại trang, hệ thống sẽ tự động sinh ngẫu nhiên các vật phẩm 3D (chai nước, đồ hộp, pin, thùng hàng) lên đúng các kệ đó và tất cả đều tương tác được bằng hệ thống của Giai đoạn 1.