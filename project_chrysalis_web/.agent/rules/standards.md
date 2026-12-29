# Quy Chuẩn Kỹ Thuật Gốc (Baseline Standard — Khóa Từ Giai Đoạn 1)

Tài liệu này ghi cứng toàn bộ thông số đồ họa, ánh sáng, camera, vật lý và hệ thống Container/Slot đã được nghiệm thu ở **Giai đoạn 1 (Test Gym)**. Mọi Prefab tòa nhà, vật phẩm và bản đồ từ Giai đoạn 2 → 5 **bắt buộc kế thừa trực tiếp** các thông số này, tuyệt đối không viết lại từ đầu hay phá vỡ trải nghiệm gốc.

---

## 1. Đồ Họa Stylized Matte 3D & Procedural Canvas Texture

- **Renderer & Canvas (`src/App.tsx`):**
  - `shadows="soft"` (`PCFSoftShadowMap`), `dpr={[1, 1.25]}`, `gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}`.
  - Không bọc `React.StrictMode` quanh WebGL/Rapier để tránh khởi tạo kép context trên card tích hợp; luôn bọc `SceneErrorBoundary`.
- **Chất liệu PBR Bề Mặt Lì (`MeshStandardMaterial`):**
  - Nhóm phi kim (bê tông, gỗ, bìa carton, nhựa mờ, tường vữa): `roughness: 0.75 – 0.94`, `metalness: 0.0 – 0.06`.
  - Nhóm kim loại xước (kệ sắt V-lỗ, xà beng, cửa cuốn, khung tủ mát): `roughness: 0.50 – 0.78`, `metalness: 0.32 – 0.58`.
  - Viền sáng tương tác khi ngắm trúng (`isHovered`): `emissive="#66522e"` hoặc `"#5c4626"`, `emissiveIntensity: 0.50 – 0.60`.
- **Procedural Textures (`src/engine/proceduralTextures.ts`):**
  - Sinh một lần trên CPU bằng mảng byte `ImageData` (`< 1ms`), lưu cache `Map<string, THREE.CanvasTexture>` dùng chung toàn dự án (`concrete`, `wood`, `cardboard`, `metal`, `plastic_matte`, nhãn chữ).
- **Bảng màu chủ đạo:**
  - Nền xi măng/gạch: `#565b61` / `#4c5157`; Gỗ nội thất lì: `#5e4b3c` / `#6e523d`; Sắt tĩnh điện: `#464d54` / `#636c75`; Điểm nhấn đèn vàng ấm: `#ffc46b` / `#ffd180`; Tối lạnh ngoài trời: `#0b0e14` / `#2c3b52`.

---

## 2. Thiết Lập Ánh Sáng Ngày / Đêm & Ngân Sách Bóng Đổ iGPU

- **Phím chuyển nhanh `[L]`:**
  - **Ban ngày u ám (`overcast_day`):** Nền & `fog` `#949ea8` (`near: 18, far: 52`), `ambientLight` (`#dce4ed`, `0.45`), `hemisphereLight` (`#e2ebf5` / `#565b61`, `1.15`), 1 `directionalLight` (`#f2f6fa`, `intensity: 1.35`, `castShadow`, shadow map `512x512`).
  - **Đêm tối + Đèn tuýp (`night_neon`):** Nền & `fog` `#0b0e14` (`near: 5, far: 25`), `ambientLight` (`#303c4f`, `0.14`), `hemisphereLight` (`#2c3b52` / `#141212`, `0.35`), kết hợp bóng đèn tuýp vàng ấm (`#ffc46b`) có dao động cường độ nhẹ theo hàm sin tạo cảm giác hồi hộp.
- **Kỷ luật Shadow Map cho iGPU (60 FPS):**
  - Chỉ dùng **tối đa 2 nguồn `castShadow`** (`512x512`) tại một thời điểm: 1 đèn môi trường/đèn trần chính (`DirectionalLight` hoặc `SpotLight` chiếu xuống) + 1 `SpotLight` đèn pin của người chơi.
  - Tuyệt đối không dùng `PointLight` có `castShadow` (vì tốn 6 pass cubemap). Mọi đèn nội thất phụ (đèn tuýp phòng sau, đèn bàn, đèn hắt tủ lạnh) dùng `PointLight` với `castShadow={false}`.

---

## 3. Điều Khiển Nhân Vật, Vật Lý Rapier & Hệ Thống Camera A/B

- **Vật lý nhân vật (`PlayerController.tsx`):**
  - `<Physics gravity={[0, -14.5, 0]}>`.
  - Nhân vật: `RigidBody type="dynamic"`, `CapsuleCollider args={[0.5, 0.34]}` tại `[0, 0.84, 0]`, `mass={65}`, `linearDamping={4.5}`, `enabledRotations={[false, false, false]}`.
  - Tốc độ: Đi bộ `4.3 m/s`, Chạy nhanh (`Shift`) `6.8 m/s`, Nhảy (`Space`) `5.4 m/s`.
- **2 Chế độ Góc nhìn chuyển trực tiếp bằng `[V]`:**
  1. **Mode FPS (`fps`):** `fov = 68`, mắt cao `1.56m`, Pointer Lock, head-bob hình sin nhẹ khi di chuyển, tay cầm đèn pin góc dưới phải, tâm ngắm giữa màn hình đổi sang vàng hổ phách khi trúng vật tương tác (`far = 3.1m`).
  2. **Mode 3/4 Phối cảnh thấp (`low_angle`):** `fov = 46`, góc nghiêng **~40°** (`horizDist = 6.6m, height = 5.55m`), giữ **Chuột phải** xoay nhẹ quanh nhân vật, nhân vật và đèn pin tự hướng theo con trỏ chuột trên mặt phẳng `y = 0.9m`.
  3. **Quy tắc Trần & Tường cho Kiến trúc Modular (GĐ2+):** Khi ở góc nhìn `low_angle` (3/4), mái/trần nhà tự động ẩn và các mảng tường mặt trước chắn camera tự động hạ thấp (cutaway) để không che khuất nhân vật bên trong tiệm; khi nhấn `[V]` sang `fps`, trần và tường hiện đầy đủ 100% để giữ không khí kín đáo, ngột ngạt.
- **Tối ưu Raycast & Zustand v5:**
  - Raycast tương tác chạy ở chu kỳ `20 Hz (50ms)` và chỉ quét nhánh `playerRuntime.interactablesRoot`.
  - **Cấm** gọi `.filter()` hoặc `.map()` trực tiếp bên trong selector `useGameStore(...)` (luôn chọn slice gốc rồi lọc bằng `useMemo`).

---

## 4. Quy Chuẩn Tương Tác, Container & Discrete Slot System

- **Phím tương tác chuẩn:**
  - `[E]`: Tương tác chính (Nhặt đồ trên slot vào Hotbar / Đặt đồ từ Hotbar lên slot trống / Nhặt vật lý dynamic / Đóng-mở cửa bản lề, ngăn kéo, cửa cuốn, cánh tủ lạnh / Soi manh mối / Mở Radio / Bật-tắt đèn).
  - `[I]`: Soi cận cảnh (`InspectModal`) bất kỳ vật phẩm nào đang ngắm tới hoặc đang cầm ở ô Hotbar được chọn.
  - `[Q]` hoặc `[Chuột trái]`: Ném vật lý dynamic đang cầm trên tay.
  - `[R]`: Đặt nhẹ vật đang cầm hoặc thả vật ở ô Hotbar đang chọn xuống sàn trước mặt.
  - `[1] – [5]`: Chọn ô trên thanh Hotbar 5 ô.
- **Chuẩn hóa Container & Slot rời rạc (Discrete Slots):**
  - **Kệ tiêu chuẩn (Kệ tạp hóa / Kệ kho sắt):** Chia tầng rõ ràng (3–4 tầng), **mỗi tầng cố định 3 slot rời rạc** (`Trái - Giữa - Phải`), hiển thị ống/khung dẫn hướng mờ khi người chơi đang chọn vật phẩm trên Hotbar để đặt ngược lên kệ.
  - **Tủ mát / Tủ lạnh đồ uống:** Có cánh cửa kính xoay bản lề đóng/mở bằng `[E]`; bên trong chia tầng chuẩn **3 slot/tầng** (chỉ tương tác lấy/đặt đồ bên trong khi cửa tủ đã mở).
  - **Quầy thu ngân:** Tích hợp **ngăn kéo trượt** (`1–2 slot` gắn theo chuyển động kinematic của ngăn kéo) + **hộc gầm quầy (`under_counter`, `2–3 slot`)** + **mặt bàn quầy**.
  - **Tối ưu vật lý cho hàng chục vật phẩm trong tiệm:** Vật phẩm khi nằm yên trên slot kệ/tủ ở trạng thái mesh tĩnh nhẹ (0 chi phí Rapier dynamic body), chỉ gắn metadata `userData.interactTarget` để raycast nhận diện mượt ở 60 FPS.
- **Bảo toàn Scene Gốc:** Luôn giữ nguyên `TestGymScene` (Step 1) và cho phép chuyển đổi qua lại tức thì với các Prefab tòa nhà mới thông qua **Scene Switcher** trên bảng Debug HUD.

---

## 5. Khóa Baseline 4 Prefab Cửa Tiệm Thương Mại (Chốt Từ Giai Đoạn 2C)

- **4 Prefab thương mại đã nghiệm thu và khóa bố cục gốc:**
  1. `GroceryStore.tsx` (`grocery_store_01`): Tiệm Tạp Hóa Bạch Dương (10m x 12m).
  2. `HardwareStore.tsx` (`hardware_store_01`): Tiệm VLXD & Kim Khí Minh Tâm (12m x 13m).
  3. `PharmacyStore.tsx` (`pharmacy_store_01`): Nhà Thuốc Bạch Dương — Chuẩn GPP (10.4m x 12m).
  4. `MiniMart.tsx` (`mini_mart_01`): Siêu Thị Mini 24H — Bách Hóa Tổng Hợp (16m x 16m).
- **Nguyên tắc bảo toàn cho các giai đoạn tiếp theo:**
  - Giữ nguyên kiến trúc, mặt tiền, hệ thống Cutaway góc nhìn 3/4 (`ModularWall` `cutawayInLowAngle` & `UpperCutawayGroup`), hệ thống kệ/tủ 3-slot, static props và `pinnedSlots` manh mối của cả 4 cửa tiệm trên trừ khi có yêu cầu chỉnh sửa trực tiếp.
  - Cấu trúc module hóa tách bạch giữa vỏ kiến trúc (`ModularShell`), kệ/quầy container (`GroceryContainers`, `SpecialtyCounters`) và dữ liệu manifest (`buildingManifests.ts`) sẵn sàng mở rộng cho cơ chế **tương tác di dời / bố trí lại nội thất & gia cố nhà cửa** ở các giai đoạn sau.

---

## 6. Quy Chuẩn Dựng Hình 3D Chi Tiết Giật Cấp (Shape Layering & Detail Standard)

Mọi model 3D tạo mới hoặc nâng cấp (rương, kệ, cửa, tủ, quầy, thiết bị, vật phẩm, phương tiện) **bắt buộc** giữ nguyên chất liệu **Stylized Matte PBR** (Mục 1) và **60 FPS iGPU** (Mục 2), đồng thời áp dụng nguyên tắc dựng hình giật cấp thay cho khối hộp trơn (blockout):

- **4 Kỹ thuật dựng hình bắt buộc cho đồ tương tác (Hero / Interactive Props):**
  1. **Giật cấp 2 lớp (Stepped Silhouettes):** Mặt bàn, nóc tủ, nắp rương, mặt ngăn kéo, khung cửa và chụp đèn luôn chia ít nhất 2 lớp giật cấp (ví dụ: mặt chính + phào đỡ dưới, nắp viền + gờ nổi trên, pano âm sâu giữa khung đố).
  2. **Khung viền & Phụ kiện kim loại (Trims & Hardware):** Thêm nẹp khuôn bao 2 mặt cho cửa, khung nhôm 4 cạnh cho cánh kính (tuyệt đối không để tấm kính trơn bay lơ lửng), bo góc kim loại, ke góc, thanh giằng chéo chữ X cho kệ sắt, đế chân cao su/đế sắt chống ẩm nâng khỏi mặt sàn.
  3. **Khớp nối & Chi tiết cơ học thực (Mechanical Affordance):** Cửa và nắp mở bắt buộc có **trụ bản lề** đặt đúng mép xoay; ngăn kéo trượt có **ray trượt kim loại** + vách đủ 5 mặt; tay nắm/quai xách dựng tối thiểu 2–3 mảnh (đế ốp + trụ đỡ + thanh nắm) kèm ổ khóa nhỏ nếu là tủ/quầy/rương; máy móc có lưới loa/khe tản nhiệt nổi, nút bấm và kim/đèn hiển thị gắn trực tiếp với state thực.
  4. **Lòng rỗng có chiều sâu (Interior Depth):** Rương chứa đồ, tủ đông, ngăn kéo và hốc mặt máy dựng 4 vách + đáy tối màu (`#2c1d14` / `#181a1d`) để khi mở ra nhìn rõ độ sâu bên trong.

- **Phân tầng ngân sách Mesh để bảo toàn 60 FPS trên iGPU:**
  - **Tầng 1 — Đồ tương tác / Hero Props** (Rương, Quầy thu ngân, Radio, Cửa, Tủ mát, Xe máy, Bàn kiểm chứng): `15 – 45 mesh/món`, dùng **1 Static/Kinematic Collider đơn giản** (`CuboidCollider`), không thêm `castShadow` cho phụ kiện nhỏ li ti (chỉ bật `castShadow` cho thân/khối lớn).
  - **Tầng 2 — Kệ lặp & Vật phẩm Loot trên slot** (`RetailShelfUnit`, `CatalogItemVisual`): giữ tinh gọn (`4 – 8 mesh/vật phẩm` trên slot, `20 – 32 mesh/kệ`), tái sử dụng `getMatteSurfaceTexture(...)` từ cache `proceduralTextures.ts`, không tạo texture hay geometry động trong `useFrame`.
- **Kỷ luật tọa độ & Pivot khi ghép `<group>`:**
  - Tuyệt đối không lặp `position` 2 lần ở cả `<RigidBody>` lẫn `<group>` con bên trong.
  - Khi nâng cấp hình khối các Fixture/Container đã khóa (Kệ, Bàn, Quầy, Tủ), **bắt buộc giữ nguyên cao độ mặt đặt đồ (`y`) và `CuboidCollider`** để không làm lún hoặc bay lơ lửng các `SlotLootNode` và vật phẩm đang đặt sẵn.
