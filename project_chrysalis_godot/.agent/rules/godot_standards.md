# Quy Chuẩn Kỹ Thuật Godot 4.8 (Code-First GDScript — Project Chrysalis)

Tài liệu này ghi cứng kiến trúc **Code-First 100% GDScript** cho `project_chrysalis_godot/` (**Godot 4.8 Standard**, Forward Plus) để duy trì hiệu năng 60 FPS trên laptop iGPU và bảo đảm AI có thể đọc, sửa, mở rộng sạch sẽ qua mọi phiên làm việc.

---

## 1. Triết Lý Code-First & Cấu Trúc Scene
- **1 Scene Tối Giản Duy Nhất (`res://scenes/main.tscn`):** Chỉ chứa 1 `Node3D` gốc gắn `res://scripts/main.gd`. Tuyệt đối không nhồi cây node phức tạp, SubResource hoặc asset nhị phân vào `.tscn`.
- **Không dùng asset tải ngoài:** Toàn bộ hình khối 3D, texture procedural (`Image` + `FastNoiseLite`), âm thanh tổng hợp (`AudioStreamGenerator`) và UI (`CanvasLayer` + `Control`) đều sinh bằng GDScript sạch, chia module rõ ràng.
- **Không phụ thuộc Input Map thủ công:** Mọi phím điều khiển (`WASD`, `Shift`, `Space`, `E`, `I`, `Q`, `R`, `V`, `L`, `F`, `1-5`, `Esc`) được tự đăng ký hoặc xử lý trực tiếp qua `KEY_*` để mở dự án bấm `F5` là chơi ngay.

---

## 2. Chuẩn Đồ Họa Stylized Matte PBR & Shape Layering
- **Renderer:** `Forward Plus`, `tonemap_mode = Environment.TONE_MAPPER_ACES`, `tonemap_exposure = 1.1`, `SSAO` nhẹ (tự tắt ở mức đồ họa Thấp), `Glow` nhẹ cho đèn/màn hình Radio (không lóa).
- **Vật liệu PBR bề mặt lì (`StandardMaterial3D`):**
  - **Phi kim** (bê tông, gỗ, bìa carton, nhựa mờ, tường vữa): `roughness: 0.75 – 0.94`, `metallic: 0.0 – 0.06`.
  - **Kim loại xước** (kệ sắt V-lỗ, xà beng, bản lề, ray trượt, khung đèn): `roughness: 0.50 – 0.78`, `metallic: 0.32 – 0.58`.
  - **Hover highlight:** `emission = Color("#66522e")` hoặc `Color("#5c4626")`, `emission_energy_multiplier = 0.50 – 0.60`.
  - **Chia sẻ Material Cache:** Luôn lấy material từ `MeshBuilder.get_material(...)` và texture từ `ProceduralTextures` để giảm draw calls và trạng thái shader.
- **Bảng màu chuẩn:**
  - Nền xi măng: `#565b61` / `#4c5157`; Gỗ nội thất lì: `#5e4b3c` / `#6e523d`; Sắt tĩnh điện: `#464d54` / `#636c75`; Đèn vàng ấm: `#ffc46b` / `#ffd180`; Đêm lạnh: `#0b0e14` / `#2c3b52`.
- **4 Kỹ thuật dựng hình giật cấp (Shape Layering) bắt buộc:**
  1. **Giật cấp 2 lớp:** Mặt bàn, nóc tủ, nắp rương, mặt ngăn kéo, khung cửa, chụp đèn luôn có ít nhất 2 lớp giật cấp.
  2. **Khung viền & Phụ kiện kim loại:** Khuôn bao 2 mặt, bo góc kim loại, giằng chéo X cho kệ sắt, đế chân cao su/sắt.
  3. **Khớp nối cơ học thực:** Trụ bản lề đặt đúng mép xoay, ray trượt kim loại cho ngăn kéo, tay nắm tối thiểu 2–3 mảnh, kim dò sóng trượt theo tần số thực.
  4. **Lòng rỗng có chiều sâu:** Rương, ngăn kéo, hốc mặt Radio có đủ vách và đáy tối màu (`#2c1d14` / `#181a1d`).

---

## 3. Ngân Sách Ánh Sáng & Bóng Đổ iGPU (60 FPS)
- **Tối đa 2 nguồn `shadow_enabled = true` cùng lúc:**
  - **Ngày (`overcast_day`):** 1 `DirectionalLight3D` (`shadow_bias = 0.03`, `shadow_normal_bias = 1.5`).
  - **Đêm (`night_neon`):** 1 `SpotLight3D` đèn tuýp trần có flicker sin nhẹ + 1 `SpotLight3D` đèn pin người chơi.
- **Cấm `OmniLight3D` có `shadow_enabled = true`:** Mọi đèn phụ (đèn đứng bàn kiểm chứng, đèn rim nhân vật) phải đặt `shadow_enabled = false`.
- **3 Mức Đồ Họa (`low` / `balanced` / `high`):** Điều chỉnh trực tiếp `ssao_enabled`, `glow_enabled`, `shadow_enabled`, và `viewport.scaling_3d_scale`.
- **Instancing cho vật thể lặp:** Dùng `MultiMeshInstance3D` cho Stress Test hoặc cụm kệ/hàng hóa số lượng lớn.

---

## 4. Kỷ Luật GDScript 4.8
- Chỉ sử dụng API Godot 4.8 (`CharacterBody3D`, `StaticBody3D`, `AnimatableBody3D`, `RigidBody3D`, `StandardMaterial3D`, `velocity` + `move_and_slide()`, `Input.MOUSE_MODE_CAPTURED`, `Image.create_empty(...)`).
- Tuyệt đối không dùng API Godot 3 (`Spatial`, `KinematicBody`, `SpatialMaterial`, `move_and_slide(vec)`).
- **Tránh lỗi suy diễn `Variant` trên Godot 4.8:** Không dùng `:=` với biểu thức có chứa biến `Variant` (như biến vòng lặp `for x in [...]` hoặc `dict.keys()` / JSON); luôn khai báo kiểu tường minh (`var x: float = ...`, `var flag: bool = ...`, hoặc `for k: String in dict.keys():`).
- Thụt lề thống nhất 100% bằng ký tự Tab, luôn kiểm tra `is_instance_valid(...)` trước khi thao tác node động, tránh biến chưa dùng và tránh lỗi null reference.
