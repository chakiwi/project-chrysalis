class_name GymBuilding
extends Node3D

# Công trình PHÒNG GYM trên LOT_A1 (13.6m x 12.0m, đặt tại lot_top_y = 0.08)
# Sàn nội thất: local top y = 0.04 => world y = 0.12 (chôn đáy local -0.02 => world 0.06, 0% Z-fighting!)
const GYM_W: float = 13.6
const GYM_D: float = 12.0
const WALL_H: float = 3.4
const WALL_T: float = 0.22
const FLOOR_LOCAL_Y: float = 0.04

var state: GameState
var props_anchor: Node3D
var _roof_mi: MeshInstance3D
var _front_upper_mi: MeshInstance3D


func setup(game_state: GameState) -> DynamicPropsGroup:
	state = game_state
	_build_shell()
	_build_signage_and_light()
	var dyn_group: DynamicPropsGroup = _mount_test_gym_props()

	state.camera_mode_changed.connect(_on_camera_mode_changed)
	_on_camera_mode_changed(state.camera_mode)
	return dyn_group


func _build_shell() -> void:
	var body := StaticBody3D.new()
	body.name = "GymShellBody"
	body.collision_layer = 1
	body.collision_mask = 0
	add_child(body)

	var f := BuildingForge.new()
	var hw: float = GYM_W * 0.5
	var hd: float = GYM_D * 0.5

	var wall_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#686f77", 0.91, 0.02, "concrete")
	var front_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#5b626a", 0.90, 0.02, "concrete")
	var base_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#343940", 0.90, 0.04)
	var border_floor: StandardMaterial3D = BuildingForge.get_matte_mat("#75797e", 0.88, 0.02, "concrete")
	var rubber_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#2c333d", 0.92, 0.02, "plastic_matte")
	var trim_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#2d333b", 0.66, 0.38, "metal")
	var accent_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#d99b38", 0.76, 0.12)
	var sign_bg: StandardMaterial3D = BuildingForge.get_matte_mat("#1c2229", 0.80, 0.08)
	var glass_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#9dc3d4", 0.24, 0.05, "", 0.26)
	var tube_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#fff2d6", 0.60, 0.0, "", 1.0, "#ffd485", 1.35)

	# 1. Sàn nội thất chia vùng không chồng mặt (đỉnh đúng local 0.04 -> world 0.12, đáy local -0.02 -> world 0.06)
	MeshBuilder.add_box_collider(body, Vector3(GYM_W, 0.06, GYM_D), Vector3(0.0, 0.01, 0.0))
	# Thảm cao su trung tâm (9.6m x 8.4m) + 4 dải viền bê tông xung quanh ghép khít không đè mặt phẳng!
	var mat_w: float = 9.6
	var mat_d: float = 8.4
	var side_strip_w: float = (GYM_W - mat_w) * 0.5 # 2.0m
	var fb_strip_d: float = (GYM_D - mat_d) * 0.5 # 1.8m
	f.add_box(Vector3(0.0, 0.01, 0.0), Vector3(mat_w, 0.06, mat_d), "rubber", rubber_mat)
	f.add_box(Vector3(-(mat_w * 0.5 + side_strip_w * 0.5), 0.01, 0.0), Vector3(side_strip_w, 0.06, mat_d), "bfloor", border_floor)
	f.add_box(Vector3(mat_w * 0.5 + side_strip_w * 0.5, 0.01, 0.0), Vector3(side_strip_w, 0.06, mat_d), "bfloor", border_floor)
	f.add_box(Vector3(0.0, 0.01, -(mat_d * 0.5 + fb_strip_d * 0.5)), Vector3(GYM_W, 0.06, fb_strip_d), "bfloor", border_floor)
	f.add_box(Vector3(0.0, 0.01, mat_d * 0.5 + fb_strip_d * 0.5), Vector3(GYM_W, 0.06, fb_strip_d), "bfloor", border_floor)

	# 2. Dốc bậc thềm cửa (Threshold Ramp): nối êm từ y_local = 0.00 (world 0.08) lên y_local = 0.04 (world 0.12)
	var ramp_col := CollisionShape3D.new()
	var ramp_shape := BoxShape3D.new()
	ramp_shape.size = Vector3(2.8, 0.04, 0.72)
	ramp_col.shape = ramp_shape
	ramp_col.position = Vector3(0.0, 0.005, hd + 0.34)
	ramp_col.rotation.x = 0.058
	body.add_child(ramp_col)
	f.add_box(Vector3(0.0, 0.012, hd + 0.32), Vector3(2.8, 0.028, 0.68), "bfloor", border_floor)

	# 3. Tường Tây, Đông, Bắc (gối mép 0.02m từ y_local = 0.02 lên 3.44)
	f.add_solid_wall(Vector3(-hw, WALL_H * 0.5 + 0.02, 0.0), Vector3(WALL_T, WALL_H + 0.02, GYM_D + WALL_T), "wall", wall_mat, "base", base_mat, body)
	f.add_solid_wall(Vector3(hw, WALL_H * 0.5 + 0.02, 0.0), Vector3(WALL_T, WALL_H + 0.02, GYM_D + WALL_T), "wall", wall_mat, "base", base_mat, body)
	f.add_solid_wall(Vector3(0.0, WALL_H * 0.5 + 0.02, -hd), Vector3(GYM_W + WALL_T, WALL_H + 0.02, WALL_T), "wall", wall_mat, "base", base_mat, body)

	# 4. Mặt tiền (+Z): Cửa chính mở rộng 2.4m (X ∈ [-1.2, +1.2]) + 2 ô kính lớn hai bên
	for side: float in [-1.0, 1.0]:
		var seg_cx: float = side * 4.0 # đoạn rộng 5.6m từ ±1.2 đến ±6.8
		# Bệ tường dưới ô kính cao 0.72m (giữ hiển thị cả ở góc 3/4)
		f.add_solid_wall(Vector3(seg_cx, 0.38, hd), Vector3(5.6, 0.72, WALL_T), "front", front_mat, "base", base_mat, body)
		# Cột biên ngoài rộng 1.0m
		f.add_solid_wall(Vector3(side * 6.3, WALL_H * 0.5 + 0.02, hd), Vector3(1.0, WALL_H + 0.02, WALL_T), "front", front_mat, "base", base_mat, body)
		# Trụ khung cửa chính rộng 0.5m
		f.add_solid_wall(Vector3(side * 1.45, WALL_H * 0.5 + 0.02, hd), Vector3(0.5, WALL_H + 0.02, WALL_T), "front", front_mat, "base", base_mat, body)
		# Tấm kính mặt tiền (rộng 4.1m, từ y = 0.74 đến 2.44)
		f.add_box_with_collider(Vector3(side * 3.75, 1.59, hd), Vector3(4.1, 1.70, 0.05), "glass", glass_mat, body)

	# Khung bao thép lối vào rộng 2.4m x cao 2.45m
	f.add_box(Vector3(-1.20, 1.24, hd), Vector3(0.08, 2.46, WALL_T + 0.05), "trim", trim_mat)
	f.add_box(Vector3(1.20, 1.24, hd), Vector3(0.08, 2.46, WALL_T + 0.05), "trim", trim_mat)
	f.add_box(Vector3(0.0, 2.47, hd), Vector3(2.48, 0.08, WALL_T + 0.05), "trim", trim_mat)

	var built_low: Dictionary = f.commit_mesh()
	var low_mi := MeshInstance3D.new()
	low_mi.mesh = built_low["mesh"]
	low_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	body.add_child(low_mi)

	# Phần trên mặt tiền + mái hiên + bảng hiệu + máng đèn trần (tự ẩn khi sang góc 3/4)
	var uf := BuildingForge.new()
	uf.add_box_with_collider(Vector3(0.0, 2.95, hd), Vector3(GYM_W, 0.98, WALL_T), "front", front_mat, body)
	uf.add_box(Vector3(0.0, 2.58, hd + 0.55), Vector3(GYM_W + 0.24, 0.12, 1.10), "trim", trim_mat)
	uf.add_box(Vector3(0.0, 2.54, hd + 1.08), Vector3(GYM_W + 0.24, 0.14, 0.05), "accent", accent_mat)
	uf.add_box(Vector3(0.0, 3.45, hd + 0.36), Vector3(7.4, 0.96, 0.18), "sign_bg", sign_bg)
	uf.add_box(Vector3(0.0, 3.92, hd + 0.38), Vector3(7.46, 0.06, 0.22), "accent", accent_mat)
	uf.add_box(Vector3(0.0, 2.98, hd + 0.38), Vector3(7.46, 0.06, 0.22), "accent", accent_mat)
	for tz: float in [-2.4, 2.0]:
		uf.add_box(Vector3(0.0, WALL_H - 0.06, tz), Vector3(2.2, 0.06, 0.20), "trim", trim_mat)
		uf.add_box(Vector3(0.0, WALL_H - 0.10, tz), Vector3(2.0, 0.04, 0.06), "tube", tube_mat)
	var built_up: Dictionary = uf.commit_mesh()
	_front_upper_mi = MeshInstance3D.new()
	_front_upper_mi.mesh = built_up["mesh"]
	_front_upper_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	body.add_child(_front_upper_mi)

	# Mái nhà tách riêng ẩn ở góc 3/4
	var rf := BuildingForge.new()
	var roof_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#4f555d", 0.92, 0.02, "concrete")
	rf.add_box(Vector3(0.0, WALL_H + 0.10, 0.0), Vector3(GYM_W + 0.32, 0.20, GYM_D + 0.32), "roof", roof_mat)
	var built_rf: Dictionary = rf.commit_mesh()
	_roof_mi = MeshInstance3D.new()
	_roof_mi.mesh = built_rf["mesh"]
	_roof_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(_roof_mi)


func _build_signage_and_light() -> void:
	var hd: float = GYM_D * 0.5
	var lbl := Label3D.new()
	lbl.text = "PHÒNG GYM"
	lbl.position = Vector3(0.0, 3.55, hd + 0.47)
	lbl.font = UiTheme.font_bold()
	lbl.font_size = 86
	lbl.pixel_size = 0.0055
	lbl.modulate = Color("#fbbf24")
	lbl.outline_size = 0
	add_child(lbl)

	var sub := Label3D.new()
	sub.text = "KHU KIỂM ĐỊNH CƠ CHẾ TƯƠNG TÁC & VẬT LÝ"
	sub.position = Vector3(0.0, 3.16, hd + 0.47)
	sub.font = UiTheme.font_bold()
	sub.font_size = 34
	sub.pixel_size = 0.0045
	sub.modulate = Color("#e4e4e7")
	sub.outline_size = 0
	add_child(sub)

	var omni := OmniLight3D.new()
	omni.position = Vector3(0.0, 3.05, 0.0)
	omni.light_color = Color("#fff1d6")
	omni.light_energy = 1.45
	omni.omni_range = 9.5
	omni.shadow_enabled = false
	add_child(omni)


func _mount_test_gym_props() -> DynamicPropsGroup:
	# Toàn bộ 6 cụm prop Test Gym cũ đặt gọn gàng trên đúng mặt sàn y_local = 0.04 (world y = 0.12)
	props_anchor = Node3D.new()
	props_anchor.name = "GymTestPropsAnchor"
	props_anchor.position = Vector3(0.0, FLOOR_LOCAL_Y, 0.0)
	add_child(props_anchor)

	var chest := StorageChestProp.new()
	chest.name = "StorageChest"
	props_anchor.add_child(chest)
	chest.setup(state, "chest_test_gym_01", Vector3(3.4, 0.0, 2.6))

	var door_cab := DoorAndCabinetProp.new()
	door_cab.name = "DoorAndCabinet"
	props_anchor.add_child(door_cab)
	door_cab.setup(state)

	var shelf := ShelfAndStorablesProp.new()
	shelf.name = "ShelfAndStorables"
	props_anchor.add_child(shelf)
	shelf.setup(state)

	var clues := CluesAndDevicesProp.new()
	clues.name = "CluesAndDevices"
	props_anchor.add_child(clues)
	clues.setup(state)

	var dynamic_props := DynamicPropsGroup.new()
	dynamic_props.name = "DynamicPropsGroup"
	props_anchor.add_child(dynamic_props)
	dynamic_props.setup(state)
	return dynamic_props


func _on_camera_mode_changed(mode: String) -> void:
	var is_fps: bool = (mode == "fps")
	if _roof_mi != null:
		_roof_mi.visible = is_fps
	if _front_upper_mi != null:
		_front_upper_mi.visible = is_fps
