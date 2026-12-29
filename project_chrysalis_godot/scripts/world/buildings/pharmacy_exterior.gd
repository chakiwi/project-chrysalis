class_name PharmacyExterior
extends Node3D

# Vỏ kiến trúc Hiệu Thuốc Bạch Dương — Số 22 (10.4m x 12.0m: X ∈ [-5.20, 5.20], Z ∈ [-6.00, 6.00])
# Dựng 100% bằng BuildingForge.add_box_minmax (tường đặc 1 lớp 0.24m, khung kính dày 0.28m nhô đều ±0.02m, 0% Z-fighting)
const FLOOR_BOT_Y: float = -0.02
const FLOOR_Y: float = 0.04
const WALL_TOP_Y: float = 3.24
const ROOF_TOP_Y: float = 3.44
const CUT_Y: float = 0.76
const WALL_T: float = 0.24

var state: GameState
var shell_body: StaticBody3D

var _upper_cutaway_mi: MeshInstance3D
var _upper_props_node: Node3D
var _roof_mi: MeshInstance3D
var _led_panel_mat: StandardMaterial3D
var _banner_face_mat: StandardMaterial3D
var _cross_body_mat: StandardMaterial3D
var _cross_face_mat: StandardMaterial3D


func setup(game_state: GameState) -> void:
	state = game_state
	_build_clean_monolithic_shell()
	_build_exterior_signage_and_props()

	state.camera_mode_changed.connect(_on_camera_changed)
	state.lighting_mode_changed.connect(_on_light_changed)
	state.fixture_changed.connect(_on_fixture_changed)
	_on_camera_changed(state.camera_mode)
	_apply_emissive_states()


func _build_clean_monolithic_shell() -> void:
	shell_body = StaticBody3D.new()
	shell_body.name = "PharmacyShellBody"
	shell_body.collision_layer = 1
	shell_body.collision_mask = 0
	add_child(shell_body)

	var lf := BuildingForge.new() # Sàn + tường cố định + phần dưới cutaway
	var uf := BuildingForge.new() # Phần trên tường mặt tiền, khung kính 0.28m & tường ngăn (ẩn ở góc 3/4)

	# Bảng màu y tế hạ nhẹ độ bão hòa sang tông lì cũ dịu mắt (roughness 0.94–0.96, metallic_specular = 0.0)
	var wall_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#CEDAD4", 0.96, 0.0)
	var green_wall: StandardMaterial3D = BuildingForge.get_matte_mat("#2D6B55", 0.95, 0.0)
	var floor_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#C6D0CC", 0.95, 0.0)
	var step_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#D3DDD8", 0.95, 0.0)
	var frame_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#8F9E98", 0.90, 0.0)
	var ceil_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#D8E0DC", 0.96, 0.0)
	var glass_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#B6DCD2", 0.32, 0.0, "", 0.26)
	var decal_bg: StandardMaterial3D = BuildingForge.get_matte_mat("#E6EFEA", 0.94, 0.0)
	var hood_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#C7D4CE", 0.94, 0.0)

	_led_panel_mat = MeshBuilder.make_unique_material("#EBF7F2", 0.92, 0.0)
	_led_panel_mat.metallic_specular = 0.0

	# 1. SÀN NỘI THẤT (local Y ∈ [-0.02, +0.04] => world y ∈ [0.06, 0.12], nằm hoàn toàn dưới đáy tường)
	lf.box_minmax(Vector3(-5.20, FLOOR_BOT_Y, -6.00), Vector3(5.20, FLOOR_Y, 6.00), "floor", floor_mat, shell_body)

	# Dốc bậc thềm gạch sáng viền xanh ngoài cửa (Z >= 6.00, nối êm y = 0.08 -> 0.12)
	var ramp_col := CollisionShape3D.new()
	var ramp_shape := BoxShape3D.new()
	ramp_shape.size = Vector3(3.90, 0.04, 0.92)
	ramp_col.shape = ramp_shape
	ramp_col.position = Vector3(-2.15, 0.008, 6.46)
	ramp_col.rotation.x = 0.044
	shell_body.add_child(ramp_col)
	lf.box_minmax(Vector3(-4.10, 0.00, 6.00), Vector3(-0.20, 0.032, 6.88), "step", step_mat)
	lf.box_minmax(Vector3(-4.10, 0.00, 6.88), Vector3(-0.20, 0.034, 6.96), "gwall", green_wall)

	# 2. TƯỜNG HẬU BẮC (Z ∈ [-6.00, -5.76], dày 0.24m, chạy hết bề ngang [-5.20, +5.20], dựng từ Y = 0.04)
	lf.box_minmax(Vector3(-5.20, FLOOR_Y, -6.00), Vector3(5.20, WALL_TOP_Y, -5.76), "wall", wall_mat, shell_body)

	# 3. TƯỜNG MẶT TIỀN NAM (Z ∈ [+5.76, +6.00], dày 0.24m, chia khối rời 0% giao nhau)
	# Trụ trái [-5.20, -3.90] | Ô kính trái [-3.90, -1.96] | Trụ đố [-1.96, -1.80] | Ô cửa chính [-1.80, -0.48] | Trụ đố [-0.48, -0.32] | Vách kính phải [-0.32, 4.30] | Trụ phải [4.30, 5.20]
	_add_split_wall(Vector3(-5.20, FLOOR_Y, 5.76), Vector3(-3.90, WALL_TOP_Y, 6.00), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(4.30, FLOOR_Y, 5.76), Vector3(5.20, WALL_TOP_Y, 6.00), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(-1.96, FLOOR_Y, 5.76), Vector3(-1.80, 2.24, 6.00), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(-0.48, FLOOR_Y, 5.76), Vector3(-0.32, 2.24, 6.00), "wall", wall_mat, lf, uf, shell_body)

	# Bệ tường xanh y tế dưới 2 ô kính (Y ∈ [0.04, 0.76], dày đúng 0.24m)
	lf.box_minmax(Vector3(-3.90, FLOOR_Y, 5.76), Vector3(-1.96, CUT_Y, 6.00), "gwall", green_wall, shell_body)
	lf.box_minmax(Vector3(-0.32, FLOOR_Y, 5.76), Vector3(4.30, CUT_Y, 6.00), "gwall", green_wall, shell_body)

	# Lanh-tô xanh y tế trên cửa & vách kính (Y ∈ [2.24, 3.24], dày đúng 0.24m)
	uf.box_minmax(Vector3(-3.90, 2.24, 5.76), Vector3(4.30, WALL_TOP_Y, 6.00), "gwall", green_wall, shell_body)

	# Khung kính dày 0.28m (Z ∈ [5.74, 6.02], nhô đều mặt trong & mặt ngoài mỗi bên 0.02m chống Z-fighting!)
	_add_protruding_window(uf, shell_body, -3.90, -1.96, CUT_Y, 2.24, 0, frame_mat, glass_mat)
	_add_protruding_window(uf, shell_body, -0.32, 4.30, CUT_Y, 2.24, 3, frame_mat, glass_mat)
	# Decal chữ thập y tế dán trên kính mặt tiền (không chạm mặt kính Z = 5.90)
	for dx: float in [-2.93, 0.25]:
		uf.box_minmax(Vector3(dx - 0.24, 1.34, 5.902), Vector3(dx + 0.24, 1.82, 5.910), "decal", decal_bg)
		uf.box_minmax(Vector3(dx - 0.14, 1.54, 5.910), Vector3(dx + 0.14, 1.62, 5.916), "gwall", green_wall)
		uf.box_minmax(Vector3(dx - 0.04, 1.44, 5.910), Vector3(dx + 0.04, 1.72, 5.916), "gwall", green_wall)

	# 4. TƯỜNG TRÁI & TƯỜNG PHẢI (dày 0.24m, chạy LỌT LÒNG Z ∈ [-5.76, +5.76])
	lf.box_minmax(Vector3(-5.20, FLOOR_Y, -5.76), Vector3(-4.96, WALL_TOP_Y, 5.76), "wall", wall_mat, shell_body)
	lf.box_minmax(Vector3(4.96, FLOOR_Y, -5.76), Vector3(5.20, WALL_TOP_Y, 5.76), "wall", wall_mat, shell_body)

	# 5. TƯỜNG NGĂN KHO DƯỢC (Z ∈ [-2.72, -2.48], dày 0.24m, lọt lòng X ∈ [-4.96, +4.96], chừa cửa X ∈ [-4.23, -3.07])
	_add_split_wall(Vector3(-4.96, FLOOR_Y, -2.72), Vector3(-4.23, WALL_TOP_Y, -2.48), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(-3.07, FLOOR_Y, -2.72), Vector3(4.96, WALL_TOP_Y, -2.48), "wall", wall_mat, lf, uf, shell_body)
	uf.box_minmax(Vector3(-4.23, 2.24, -2.72), Vector3(-3.07, WALL_TOP_Y, -2.48), "wall", wall_mat, shell_body)

	# 6. NĂM MÁNG ĐÈN LED PHẲNG TRÊN TRẦN (nằm hoàn toàn dưới mặt trần Y = 3.24)
	_upper_props_node = Node3D.new()
	add_child(_upper_props_node)
	var led_coords: Array = [Vector2(-2.20, 2.80), Vector2(2.20, 2.80), Vector2(-2.20, -0.40), Vector2(2.20, -0.40), Vector2(0.0, -4.30)]
	for lc_var: Variant in led_coords:
		var lc: Vector2 = lc_var
		uf.box_minmax(Vector3(lc.x - 0.82, 3.19, lc.y - 0.17), Vector3(lc.x + 0.82, WALL_TOP_Y, lc.y + 0.17), "hood", hood_mat)
		MeshBuilder.add_box(_upper_props_node, Vector3(1.52, 0.016, 0.26), Vector3(lc.x, 3.18, lc.y), _led_panel_mat, false)

	var built_low: Dictionary = lf.commit_mesh()
	var low_mi := MeshInstance3D.new()
	low_mi.name = "PharmacyLowerShellMesh"
	low_mi.mesh = built_low["mesh"]
	low_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	shell_body.add_child(low_mi)

	var built_up: Dictionary = uf.commit_mesh()
	_upper_cutaway_mi = MeshInstance3D.new()
	_upper_cutaway_mi.name = "PharmacyUpperCutawayMesh"
	_upper_cutaway_mi.mesh = built_up["mesh"]
	_upper_cutaway_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	shell_body.add_child(_upper_cutaway_mi)

	# 7. TRẦN / MÁI NHÀ (Y ∈ [3.24, 3.44]) + DIỀM MÁI & MÁI HIÊN Y TẾ (neo hoàn toàn ngoài Z >= 6.02)
	var rf := BuildingForge.new()
	var awning_top: StandardMaterial3D = BuildingForge.get_matte_mat("#DCE8E3", 0.96, 0.0)
	rf.box_minmax(Vector3(-5.26, WALL_TOP_Y, -6.06), Vector3(5.26, ROOF_TOP_Y, 6.06), "ceil", ceil_mat)
	rf.box_minmax(Vector3(-5.28, 3.10, 6.07), Vector3(5.28, 3.46, 6.32), "gwall", green_wall)
	rf.box_minmax(Vector3(-5.22, 2.98, 6.02), Vector3(5.22, 3.06, 6.86), "awn", awning_top)
	rf.box_minmax(Vector3(-5.24, 2.95, 6.86), Vector3(5.24, 3.07, 6.91), "gwall", green_wall)

	var built_rf: Dictionary = rf.commit_mesh()
	_roof_mi = MeshInstance3D.new()
	_roof_mi.name = "PharmacyRoofAndAwningMesh"
	_roof_mi.mesh = built_rf["mesh"]
	_roof_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(_roof_mi)


func _add_split_wall(
	min_v: Vector3, max_v: Vector3, m_key: String, w_mat: StandardMaterial3D,
	lf: BuildingForge, uf: BuildingForge, body: StaticBody3D
) -> void:
	MeshBuilder.add_box_collider(body, max_v - min_v, (min_v + max_v) * 0.5)
	lf.box_minmax(Vector3(min_v.x, min_v.y, min_v.z), Vector3(max_v.x, CUT_Y, max_v.z), m_key, w_mat)
	uf.box_minmax(Vector3(min_v.x, CUT_Y, min_v.z), Vector3(max_v.x, max_v.y, max_v.z), m_key, w_mat)


func _add_protruding_window(
	uf: BuildingForge, body: StaticBody3D,
	x0: float, x1: float, y0: float, y1: float, mullions: int,
	frame_mat: StandardMaterial3D, glass_mat: StandardMaterial3D
) -> void:
	var zf0: float = 5.74 # Nhô trong 0.02m so với 5.76
	var zf1: float = 6.02 # Nhô ngoài 0.02m so với 6.00
	var fw: float = 0.05
	MeshBuilder.add_box_collider(body, Vector3(x1 - x0, y1 - y0, 0.16), Vector3((x0 + x1) * 0.5, (y0 + y1) * 0.5, 5.88))
	uf.box_minmax(Vector3(x0, y0, zf0), Vector3(x1, y0 + fw, zf1), "frame", frame_mat)
	uf.box_minmax(Vector3(x0, y1 - fw, zf0), Vector3(x1, y1, zf1), "frame", frame_mat)
	uf.box_minmax(Vector3(x0, y0 + fw, zf0), Vector3(x0 + fw, y1 - fw, zf1), "frame", frame_mat)
	uf.box_minmax(Vector3(x1 - fw, y0 + fw, zf0), Vector3(x1, y1 - fw, zf1), "frame", frame_mat)

	var inner_w: float = (x1 - fw) - (x0 + fw)
	var panes: int = mullions + 1
	var step: float = inner_w / float(panes)
	for i: int in range(panes):
		var px0: float = (x0 + fw) + float(i) * step + (fw * 0.5 if i > 0 else 0.0)
		var px1: float = (x0 + fw) + float(i + 1) * step - (fw * 0.5 if i < mullions else 0.0)
		uf.box_minmax(Vector3(px0, y0 + fw, 5.86), Vector3(px1, y1 - fw, 5.90), "glass", glass_mat)
		if i < mullions:
			var mx: float = (x0 + fw) + float(i + 1) * step
			uf.box_minmax(Vector3(mx - fw * 0.5, y0 + fw, zf0), Vector3(mx + fw * 0.5, y1 - fw, zf1), "frame", frame_mat)


func _build_exterior_signage_and_props() -> void:
	var sign_frame: StandardMaterial3D = BuildingForge.get_matte_mat("#1F5944", 0.94, 0.0)
	var badge_green: StandardMaterial3D = BuildingForge.get_matte_mat("#266E54", 0.95, 0.0)
	var bracket_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#3A4541", 0.90, 0.0)
	var ac_body_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#D6DFDC", 0.95, 0.0)
	var pot_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#DCE6E2", 0.95, 0.0)
	var leaf_a: StandardMaterial3D = BuildingForge.get_matte_mat("#397353", 0.96, 0.0)
	var leaf_b: StandardMaterial3D = BuildingForge.get_matte_mat("#468562", 0.96, 0.0)

	_banner_face_mat = MeshBuilder.make_unique_material("#EAF4EF", 0.96, 0.0)
	_banner_face_mat.metallic_specular = 0.0
	_cross_body_mat = MeshBuilder.make_unique_material("#257357", 0.95, 0.0)
	_cross_body_mat.metallic_specular = 0.0
	_cross_face_mat = MeshBuilder.make_unique_material("#CBEFE1", 0.95, 0.0)
	_cross_face_mat.metallic_specular = 0.0

	# 1. Biển ngang lớn "NHÀ THUỐC BẠCH DƯƠNG — ĐẠT CHUẨN GPP" (neo ngoài Z = 6.52, ẩn cùng cutaway 3/4)
	var banner := Node3D.new()
	banner.position = Vector3(0.0, 3.68, 6.52)
	banner.rotation.x = 0.08
	_upper_props_node.add_child(banner)
	MeshBuilder.add_box(banner, Vector3(9.60, 1.18, 0.20), Vector3.ZERO, sign_frame, true)
	MeshBuilder.add_box(banner, Vector3(9.36, 1.00, 0.02), Vector3(0.0, 0.0, 0.11), _banner_face_mat, false)
	MeshBuilder.add_box(banner, Vector3(9.36, 0.24, 0.01), Vector3(0.0, -0.38, 0.124), badge_green, false)
	MeshBuilder.add_box(banner, Vector3(1.24, 0.56, 0.01), Vector3(-3.88, 0.12, 0.124), badge_green, false)
	_add_label3d(banner, "GPP\nSỐ 22", Vector3(-3.88, 0.13, 0.135), 36, Color("#F2FBF7"))
	_add_label3d(banner, "NHÀ THUỐC BẠCH DƯƠNG", Vector3(0.55, 0.14, 0.135), 76, Color("#183B2E"))
	_add_label3d(banner, "DƯỢC PHẨM KÊ ĐƠN  •  VẬT TƯ Y TẾ  •  TƯ VẤN SỨC KHỎE", Vector3(0.0, -0.38, 0.135), 34, Color("#E9F7F1"))

	# 2. Hộp Đèn Chữ Thập Y Tế Xanh 3D vuông góc mặt tiền bên trụ trái (X <= -5.21, không đâm tường!)
	var cross := Node3D.new()
	cross.position = Vector3(-5.52, 2.48, 6.38)
	_upper_props_node.add_child(cross)
	for by: float in [-0.12, 0.12]:
		MeshBuilder.add_box(cross, Vector3(0.30, 0.06, 0.06), Vector3(0.16, by, -0.16), bracket_mat, false)
	MeshBuilder.add_box(cross, Vector3(0.14, 0.84, 0.28), Vector3.ZERO, _cross_body_mat, false)
	MeshBuilder.add_box(cross, Vector3(0.14, 0.28, 0.84), Vector3.ZERO, _cross_body_mat, false)
	for sx: float in [-0.076, 0.076]:
		MeshBuilder.add_box(cross, Vector3(0.01, 0.76, 0.22), Vector3(sx, 0.0, 0.0), _cross_face_mat, false)
		MeshBuilder.add_box(cross, Vector3(0.01, 0.22, 0.76), Vector3(sx, 0.0, 0.0), _cross_face_mat, false)

	# 3. Cục nóng điều hòa gắn ngoài trụ phải (Z >= 6.03, cách tường ngoài 3cm) + 2 Chậu cây xanh vỉa hè
	var ef := BuildingForge.new()
	ef.box_minmax(Vector3(4.36, 0.36, 6.03), Vector3(5.14, 0.96, 6.35), "ac", ac_body_mat, shell_body)
	ef.box_minmax(Vector3(4.88, 0.72, 6.35), Vector3(5.04, 0.80, 6.365), "g", badge_green)
	for bx: float in [4.46, 5.04]:
		ef.box_minmax(Vector3(bx - 0.025, 0.22, 6.02), Vector3(bx + 0.025, 0.36, 6.34), "br", bracket_mat)
	MeshBuilder.add_cylinder(self, 0.20, 0.20, 0.02, Vector3(4.62, 0.66, 6.36), bracket_mat, 14, false, Vector3(PI * 0.5, 0.0, 0.0))

	for px: float in [-4.55, 0.15]:
		var p_pos := Vector3(px, 0.0, 6.52)
		MeshBuilder.add_box_collider(shell_body, Vector3(0.50, 0.88, 0.50), p_pos + Vector3(0.0, 0.44, 0.0))
		MeshBuilder.add_cylinder(self, 0.24, 0.18, 0.42, p_pos + Vector3(0.0, 0.21, 0.0), pot_mat, 12, false)
		MeshBuilder.add_cylinder(self, 0.25, 0.24, 0.06, p_pos + Vector3(0.0, 0.39, 0.0), badge_green, 12, false)
		MeshBuilder.add_sphere(self, 0.27, p_pos + Vector3(0.0, 0.63, 0.0), leaf_a, false)
		MeshBuilder.add_sphere(self, 0.19, p_pos + Vector3(0.07, 0.82, -0.04), leaf_b, false)

	var built_ef: Dictionary = ef.commit_mesh()
	var ef_mi := MeshInstance3D.new()
	ef_mi.mesh = built_ef["mesh"]
	ef_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(ef_mi)


func _add_label3d(parent: Node3D, txt: String, pos: Vector3, fsize: int, col: Color) -> void:
	var lbl := Label3D.new()
	lbl.text = txt
	lbl.position = pos
	lbl.font = UiTheme.font_bold()
	lbl.font_size = fsize
	lbl.pixel_size = 0.0052
	lbl.modulate = col
	lbl.outline_size = 0
	parent.add_child(lbl)


func _on_camera_changed(mode: String) -> void:
	var is_fps: bool = (mode == "fps")
	if _upper_cutaway_mi != null:
		_upper_cutaway_mi.visible = is_fps
	if _upper_props_node != null:
		_upper_props_node.visible = is_fps
	if _roof_mi != null:
		_roof_mi.visible = is_fps


func _on_light_changed(_mode: String) -> void:
	_apply_emissive_states()


func _on_fixture_changed(fid: String, _is_open: bool) -> void:
	if fid == "ph_store_lights":
		_apply_emissive_states()


func _apply_emissive_states() -> void:
	var is_night: bool = (state.lighting_mode == "night_neon")
	var on: bool = state.is_fixture_open("ph_store_lights")

	_led_panel_mat.emission_enabled = on
	_led_panel_mat.emission = Color("#D8F5EA")
	_led_panel_mat.emission_energy_multiplier = (0.75 if is_night else 0.30) if on else 0.0

	_banner_face_mat.emission_enabled = on
	_banner_face_mat.emission = Color("#D6EFE5")
	_banner_face_mat.emission_energy_multiplier = (0.50 if is_night else 0.16) if on else 0.0

	_cross_body_mat.emission_enabled = on
	_cross_body_mat.emission = Color("#2C8C68")
	_cross_body_mat.emission_energy_multiplier = (0.45 if is_night else 0.15) if on else 0.0

	_cross_face_mat.emission_enabled = on
	_cross_face_mat.emission = Color("#7AD9B6")
	_cross_face_mat.emission_energy_multiplier = (0.85 if is_night else 0.35) if on else 0.0
