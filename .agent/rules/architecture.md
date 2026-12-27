# Luật Kiến Trúc Bắt Buộc — Dự Án "Khu Phố Kín (Project Chrysalis)"

Mọi giai đoạn phát triển (Giai đoạn 1 → Giai đoạn 5) bắt buộc tuân thủ các nguyên tắc kiến trúc dưới đây để đảm bảo dễ mở rộng sang Prefab tòa nhà, Random Loot, Bản đồ lớn và Online Co-op.

## 1. Phân Tách Thư Mục Tuyệt Đối (Separation of Concerns)

- `src/data/*.json`:
  - Toàn bộ thông số vật phẩm, nhãn manh mối, tần số radio, trọng lượng, màu sắc cơ sở, vị trí khởi tạo mẫu hoặc bảng loot (`test_items.json`, về sau có `loot_tables.json`, `story_clues.json`).
  - **Cấm hardcode** thông số nghiệp vụ/nội dung cốt truyện trực tiếp trong các component `.tsx`.
- `src/store/`:
  - Quản lý trạng thái toàn cục bằng **Zustand** (`useGameStore.ts`).
  - Tách biệt state UI/tương tác (camera mode, lighting mode, hotbar 5 ô, vật đang cầm trên tay, modal inspect/radio, mục tiêu đang ngắm) khỏi vòng lặp `useFrame` 60fps để tránh re-render không cần thiết.
- `src/engine/`:
  - Chứa hệ thống nền tảng tái sử dụng: điều khiển nhân vật & vật lý Rapier (`PlayerController`), hệ thống A/B Camera (`FPS` & `3/4 Low-Angle`), xử lý Input/Raycast tương tác, và bộ sinh Procedural Canvas Textures (`proceduralTextures.ts`).
- `src/components/world/`:
  - Chỉ chứa các thực thể 3D hiển thị và collider vật lý trong không gian (`ArenaFloor`, `LightingRig`, `DynamicProps`, `ShelfStation`, `DoorAndDrawer`, `ClueAndDeviceProps`).
  - Mọi đồ vật tương tác phải gắn metadata tương tác chuẩn (`userData.interactable`) để hệ thống Raycast/Proximity nhận diện thống nhất.
- `src/components/ui/`:
  - Toàn bộ giao diện 2D phủ ngoài Canvas: `DebugHud`, `Hotbar`, `InteractionPrompt`, `Crosshair`, `InspectModal`, `RadioModal`.

## 2. Giới Hạn Độ Phức Tạp File

- **Không viết bất kỳ component hay module nào dài quá 250 dòng.**
- Khi một nhóm vật thể hoặc hệ thống vượt quá ngưỡng này, bắt buộc tách nhỏ thành sub-component hoặc helper trong `src/engine/`.

## 3. Tối Ưu Hóa Cho GPU Tích Hợp (iGPU 60 FPS Budget)

- **Giới hạn đèn đổ bóng (`castShadow`):**
  - Toàn cảnh chỉ được phép bật `castShadow` tối đa trên **2 nguồn sáng cùng lúc** (1 đèn chính của môi trường/đèn tuýp khu vực + 1 đèn pin của người chơi).
  - Các đèn phụ (đèn bàn nhỏ, đèn dịu quanh nhân vật ở góc 3/4, đèn báo radio) **không bật `castShadow`**.
  - Kích thước shadow map giữ ở mức hợp lý (`1024x1024`), cấu hình `shadow-camera` ôm sát khu vực hoạt động.
- **Chất liệu Stylized Matte & Procedural Canvas Texture:**
  - Không dùng màu đơn sắc phẳng gây cảm giác "nhựa", cũng không tải texture ảnh nặng nhiều MB.
  - Sinh texture nhám hạt (bê tông ô gạch, bìa carton, vân gỗ mờ, kim loại xước, nhãn giấy cũ) bằng HTML5 `<canvas>` kích thước `256x256` hoặc `512x512`, cache một lần dùng chung cho mọi mesh.
  - Khóa `roughness` cao (`0.75 – 0.94`) để bề mặt lì, ăn ánh sáng ấm/lạnh rõ khối.
- **Sẵn sàng cho Giai đoạn 2–5:**
  - Sử dụng `InstancedMesh` khi lặp lại vật kiến trúc số lượng lớn ở GĐ2–3.
  - Tách rời ID vật phẩm và trạng thái đóng/mở để dễ đồng bộ state qua mạng ở GĐ4 (Co-op).
