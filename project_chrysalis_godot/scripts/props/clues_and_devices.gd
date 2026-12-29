class_name CluesAndDevicesProp
extends Node3D

var state: GameState

var _bottle_hover_mats: Dictionary = {} # id -> Array[StandardMaterial3D]
var _radio_id: String = ""
var _radio_name: String = ""
var _radio_area: Area3D
var _radio_hover_mat: StandardMaterial3D
var _radio_dial_mat: StandardMaterial3D
var _radio_led_mat: StandardMaterial3D
var _radio_needle: MeshInstance3D
var _radio_dial_w: float = 0.34

var _lamp_id: String = ""
var _lamp_name: String = ""
var _lamp_body: StaticBody3D
var _lamp_hover_mats: Array[StandardMaterial3D] = []
var _lamp_bulb_mat: StandardMaterial3D
var _lamp_light: OmniLight3D


func setup(game_state: GameState) -> void:
	state = game_state
	var fixtures: Dictionary = state.db.get("fixtures", {})
	var tpos: Array = fixtures.get("inspectionTablePosition", [-2.6, 0.0, 2.2])
	_build_inspection_table(Vector3(float(tpos[0]), float(tpos[1]), float(tpos[2])))

	var items: Array = state.db.get("cluesAndDevices", [])
	for item_def in items:
		var cat: String = str(item_def.get("category", ""))
		match cat:
			"clue_inspect":
				_build_clue_bottle(item_def)
			"device_radio":
				_build_radio(item_def)
			"device_lamp":
				_build_standing_lamp(item_def)

	state.radio_frequency_changed.connect(_on_radio_freq_changed)
	state.desk_lamp_changed.connect(_on_desk_lamp_changed)
	state.hovered_target_changed.connect(_on_hovered_changed)

	_apply_radio_state()
	_apply_lamp_state()


func _build_inspection_table(pos: Vector3) -> void:
	var table_w := 1.9
	var table_d := 0.96

	var body := StaticBody3D.new()
	body.position = pos
	body.collision_layer = 1
	body.collision_mask = 0
	add_child(body)

	MeshBuilder.add_box_collider(body, Vector3(table_w, 0.84, table_d), Vector3(0.0, 0.42, 0.0))

	var wood_top := MeshBuilder.get_material("#634f3f", 0.86, 0.0, "wood")
	var wood_sub := MeshBuilder.get_material("#4c3c2f", 0.89, 0.0, "wood")
	var wood_seam := MeshBuilder.get_material("#3c2e24", 0.94, 0.0)
	var wood_apron := MeshBuilder.get_material("#4f3e31", 0.89, 0.0, "wood")
	var wood_leg := MeshBuilder.get_material("#47382c", 0.90, 0.0, "wood")
	var wood_brace := MeshBuilder.get_material("#45362b", 0.90, 0.0, "wood")
	var metal_corner := MeshBuilder.get_material("#464d54", 0.62, 0.46, "metal")
	var metal_foot := MeshBuilder.get_material("#3a4047", 0.66, 0.42, "metal")

	# Mặt bàn 2 lớp giật cấp (đỉnh y = 0.84) + 2 đường rãnh ghép ván
	MeshBuilder.add_box(body, Vector3(table_w, 0.036, table_d), Vector3(0.0, 0.822, 0.0), wood_top, true)
	MeshBuilder.add_box(body, Vector3(table_w - 0.04, 0.022, table_d - 0.04), Vector3(0.0, 0.794, 0.0), wood_sub)
	for sz in [-0.16, 0.16]:
		MeshBuilder.add_box(body, Vector3(table_w - 0.04, 0.002, 0.006), Vector3(0.0, 0.8405, sz), wood_seam)

	# 4 Ốp bo góc kim loại mặt bàn
	for corner in [
		Vector2(-table_w * 0.5 + 0.02, -table_d * 0.5 + 0.02),
		Vector2(table_w * 0.5 - 0.02, -table_d * 0.5 + 0.02),
		Vector2(-table_w * 0.5 + 0.02, table_d * 0.5 - 0.02),
		Vector2(table_w * 0.5 - 0.02, table_d * 0.5 - 0.02),
	]:
		MeshBuilder.add_box(body, Vector3(0.056, 0.042, 0.056), Vector3(corner.x, 0.822, corner.y), metal_corner)

	# Khung yếm bàn 4 phía
	MeshBuilder.add_box(body, Vector3(1.64, 0.095, 0.035), Vector3(0.0, 0.735, -0.38), wood_apron)
	MeshBuilder.add_box(body, Vector3(1.64, 0.095, 0.035), Vector3(0.0, 0.735, 0.38), wood_apron)
	MeshBuilder.add_box(body, Vector3(0.035, 0.095, 0.72), Vector3(-0.84, 0.735, 0.0), wood_apron)
	MeshBuilder.add_box(body, Vector3(0.035, 0.095, 0.72), Vector3(0.84, 0.735, 0.0), wood_apron)

	# 4 Chân bàn + đai sắt trên + đế sắt sát sàn
	for leg in [Vector2(-0.84, -0.38), Vector2(0.84, -0.38), Vector2(-0.84, 0.38), Vector2(0.84, 0.38)]:
		MeshBuilder.add_box(body, Vector3(0.076, 0.72, 0.076), Vector3(leg.x, 0.42, leg.y), wood_leg, true)
		MeshBuilder.add_box(body, Vector3(0.084, 0.065, 0.084), Vector3(leg.x, 0.735, leg.y), metal_corner)
		MeshBuilder.add_box(body, Vector3(0.084, 0.064, 0.084), Vector3(leg.x, 0.032, leg.y), metal_foot)

	# Khung giằng chữ H tầm thấp
	MeshBuilder.add_box(body, Vector3(0.045, 0.05, 0.72), Vector3(-0.84, 0.2, 0.0), wood_brace)
	MeshBuilder.add_box(body, Vector3(0.045, 0.05, 0.72), Vector3(0.84, 0.2, 0.0), wood_brace)
	MeshBuilder.add_box(body, Vector3(1.64, 0.05, 0.055), Vector3(0.0, 0.2, 0.0), wood_brace)


func _build_clue_bottle(item: Dictionary) -> void:
	var item_id: String = str(item.get("id", ""))
	var item_name: String = str(item.get("name", "Chai Nước"))
	var init_pos: Array = item.get("initialPosition", [-3.0, 0.84, 2.15])
	var color_hex: String = str(item.get("color", "#6a959e"))
	var accent_hex: String = str(item.get("accentColor", "#c95b42"))

	var root := Node3D.new()
	root.position = Vector3(float(init_pos[0]), float(init_pos[1]), float(init_pos[2]))
	add_child(root)

	var body_mat := MeshBuilder.make_unique_material(color_hex, 0.76, 0.0, "plastic_matte")
	var cap_mat := MeshBuilder.get_material(accent_hex, 0.75, 0.0)
	_bottle_hover_mats[item_id] = [body_mat]

	var short_code := "LÔ K-00" if item_id.contains("k00") else "LÔ K-09"
	var label_mat := StandardMaterial3D.new()
	label_mat.albedo_texture = ProceduralTextures.get_bottle_label_texture(short_code, accent_hex)
	label_mat.roughness = 0.88

	# Đế, thân, 2 gờ gân, nhãn, vai, cổ, vòng niêm phong & nắp giật cấp
	MeshBuilder.add_cylinder(root, 0.056, 0.052, 0.036, Vector3(0.0, 0.018, 0.0), body_mat, 14)
	MeshBuilder.add_cylinder(root, 0.052, 0.055, 0.225, Vector3(0.0, 0.145, 0.0), body_mat, 14, true)
	MeshBuilder.add_cylinder(root, 0.0565, 0.0565, 0.012, Vector3(0.0, 0.062, 0.0), body_mat, 14)
	MeshBuilder.add_cylinder(root, 0.0565, 0.0565, 0.012, Vector3(0.0, 0.205, 0.0), body_mat, 14)

	var label_cyl := CylinderMesh.new()
	label_cyl.top_radius = 0.0558
	label_cyl.bottom_radius = 0.0572
	label_cyl.height = 0.105
	label_cyl.radial_segments = 16
	label_cyl.cap_top = false
	label_cyl.cap_bottom = false
	var label_mi := MeshInstance3D.new()
	label_mi.mesh = label_cyl
	label_mi.material_override = label_mat
	label_mi.position = Vector3(0.0, 0.132, 0.0)
	root.add_child(label_mi)

	MeshBuilder.add_cylinder(root, 0.026, 0.051, 0.042, Vector3(0.0, 0.275, 0.0), body_mat, 14, true)
	MeshBuilder.add_cylinder(root, 0.023, 0.025, 0.022, Vector3(0.0, 0.304, 0.0), body_mat, 12)
	MeshBuilder.add_cylinder(root, 0.0275, 0.0275, 0.008, Vector3(0.0, 0.312, 0.0), cap_mat, 12)
	MeshBuilder.add_cylinder(root, 0.0265, 0.0265, 0.028, Vector3(0.0, 0.33, 0.0), cap_mat, 12, true)
	MeshBuilder.add_cylinder(root, 0.023, 0.025, 0.006, Vector3(0.0, 0.345, 0.0), cap_mat, 12)

	MeshBuilder.add_interact_area(root, Vector3(0.16, 0.38, 0.16), Vector3(0.0, 0.18, 0.0), {
		"id": item_id,
		"label": item_name,
		"actionHint": "Nhấn [E] để soi cận cảnh \"%s\"" % item_name,
		"kind": "inspect_clue",
	})


func _build_radio(item: Dictionary) -> void:
	_radio_id = str(item.get("id", "old_analog_radio"))
	_radio_name = str(item.get("name", "Máy Radio Bán Dẫn National Cũ"))
	var init_pos: Array = item.get("initialPosition", [-2.1, 0.84, 2.18])
	var dims: Array = item.get("dimensions", [0.42, 0.25, 0.18])
	var w: float = float(dims[0])
	var h: float = float(dims[1])
	var d: float = float(dims[2])
	var foot_h := 0.012
	var body_cy := foot_h + h * 0.5
	_radio_dial_w = w * 0.82

	var root := Node3D.new()
	root.position = Vector3(float(init_pos[0]), float(init_pos[1]), float(init_pos[2]))
	root.rotation = Vector3(0.0, 0.15, 0.0)
	add_child(root)

	_radio_hover_mat = MeshBuilder.make_unique_material(str(item.get("color", "#453930")), 0.86, 0.0, "wood")
	var wood_frame := MeshBuilder.get_material("#473629", 0.88, 0.0, "wood")
	var rubber_mat := MeshBuilder.get_material("#22252a", 0.92, 0.0)
	var metal_dark := MeshBuilder.get_material("#464d54", 0.62, 0.46, "metal")
	var metal_panel := MeshBuilder.get_material("#262a2e", 0.82, 0.22, "metal")
	var grille_bg := MeshBuilder.get_material("#181a1d", 0.94, 0.0)
	var grille_slat := MeshBuilder.get_material("#585f66", 0.62, 0.44, "metal")
	var brass_mat := MeshBuilder.get_material("#bfa67a", 0.54, 0.50, "metal")
	var ant_lo := MeshBuilder.get_material("#8f98a1", 0.52, 0.56, "metal")
	var ant_hi := MeshBuilder.get_material("#adb6bf", 0.50, 0.58, "metal")
	var needle_mat := MeshBuilder.get_material("#c94436", 0.70, 0.0)
	var handle_grip := MeshBuilder.get_material("#34383d", 0.84, 0.0)

	# 4 Chân đế cao su
	for fp in [Vector2(-w * 0.38, -d * 0.34), Vector2(w * 0.38, -d * 0.34), Vector2(-w * 0.38, d * 0.34), Vector2(w * 0.38, d * 0.34)]:
		MeshBuilder.add_cylinder(root, 0.016, 0.018, foot_h, Vector3(fp.x, foot_h * 0.5, fp.y), rubber_mat, 8)

	# Thân vỏ gỗ & khung viền giật cấp 4 cạnh mặt tiền
	MeshBuilder.add_box(root, Vector3(w, h, d), Vector3(0.0, body_cy, 0.0), _radio_hover_mat, true)
	MeshBuilder.add_box(root, Vector3(w + 0.008, 0.022, 0.014), Vector3(0.0, foot_h + h - 0.01, d * 0.5 + 0.007), wood_frame)
	MeshBuilder.add_box(root, Vector3(w + 0.008, 0.022, 0.014), Vector3(0.0, foot_h + 0.01, d * 0.5 + 0.007), wood_frame)
	MeshBuilder.add_box(root, Vector3(0.022, h, 0.014), Vector3(-w * 0.5 + 0.01, body_cy, d * 0.5 + 0.007), wood_frame)
	MeshBuilder.add_box(root, Vector3(0.022, h, 0.014), Vector3(w * 0.5 - 0.01, body_cy, d * 0.5 + 0.007), wood_frame)

	# 4 Ốp bo góc kim loại
	for cp in [Vector2(-w * 0.5 - 0.002, -d * 0.5 - 0.002), Vector2(w * 0.5 + 0.002, -d * 0.5 - 0.002), Vector2(-w * 0.5 - 0.002, d * 0.5 + 0.002), Vector2(w * 0.5 + 0.002, d * 0.5 + 0.002)]:
		MeshBuilder.add_box(root, Vector3(0.018, h + 0.006, 0.018), Vector3(cp.x, body_cy, cp.y), metal_dark)

	# Tấm điều khiển âm mặt tiền
	MeshBuilder.add_box(root, Vector3(w - 0.036, h - 0.036, 0.004), Vector3(0.0, body_cy, d * 0.5 + 0.002), metal_panel)

	# Hốc loa nan nổi 3D
	var spk := Node3D.new()
	spk.position = Vector3(-w * 0.14, foot_h + h * 0.38, d * 0.5 + 0.006)
	root.add_child(spk)
	MeshBuilder.add_box(spk, Vector3(w * 0.52, h * 0.52, 0.004), Vector3.ZERO, grille_bg)
	for ratio in [-0.4, -0.2, 0.0, 0.2, 0.4]:
		MeshBuilder.add_box(spk, Vector3(w * 0.51, 0.007, 0.006), Vector3(0.0, ratio * h * 0.44, 0.005), grille_slat)
	MeshBuilder.add_box(spk, Vector3(0.008, h * 0.5, 0.006), Vector3(0.0, 0.0, 0.006), brass_mat)

	# Thang dò tần số + kim đỏ trượt theo tần số thực
	var dial := Node3D.new()
	dial.position = Vector3(0.0, foot_h + h * 0.78, d * 0.5 + 0.007)
	root.add_child(dial)
	MeshBuilder.add_box(dial, Vector3(_radio_dial_w + 0.016, 0.048, 0.006), Vector3.ZERO, metal_dark)

	_radio_dial_mat = MeshBuilder.make_unique_material("#f5deb3", 0.78, 0.0)
	MeshBuilder.add_box(dial, Vector3(_radio_dial_w, 0.034, 0.002), Vector3(0.0, 0.0, 0.004), _radio_dial_mat)
	MeshBuilder.add_box(dial, Vector3(_radio_dial_w * 0.9, 0.0025, 0.001), Vector3(0.0, -0.004, 0.0055), wood_frame)
	_radio_needle = MeshBuilder.add_box(dial, Vector3(0.0045, 0.032, 0.003), Vector3(0.0, 0.0, 0.0065), needle_mat)

	# 2 Núm vặn analog giật cấp
	for ny in [foot_h + h * 0.48, foot_h + h * 0.22]:
		var knob := Node3D.new()
		knob.position = Vector3(w * 0.31, ny, d * 0.5 + 0.006)
		root.add_child(knob)
		MeshBuilder.add_cylinder(knob, 0.027, 0.029, 0.006, Vector3.ZERO, metal_dark, 12, false, Vector3(PI * 0.5, 0.0, 0.0))
		MeshBuilder.add_cylinder(knob, 0.021, 0.023, 0.02, Vector3(0.0, 0.0, 0.011), brass_mat, 12, false, Vector3(PI * 0.5, 0.0, 0.0))
		MeshBuilder.add_box(knob, Vector3(0.004, 0.012, 0.003), Vector3(0.0, 0.009, 0.022), rubber_mat)

	# Đèn báo nguồn & Công tắc gạt
	_radio_led_mat = MeshBuilder.make_unique_material("#f2b85c", 0.45, 0.0)
	MeshBuilder.add_sphere(root, 0.006, Vector3(w * 0.22, foot_h + h * 0.62, d * 0.5 + 0.007), _radio_led_mat)
	MeshBuilder.add_cylinder(root, 0.0035, 0.0045, 0.016, Vector3(w * 0.35, foot_h + h * 0.62, d * 0.5 + 0.011), ant_lo, 8, false, Vector3(0.35, 0.0, 0.0))

	# Quai xách gập trên đỉnh máy
	for hx in [-w * 0.34, w * 0.34]:
		MeshBuilder.add_box(root, Vector3(0.022, 0.016, 0.024), Vector3(hx, foot_h + h + 0.008, 0.0), metal_dark)
		MeshBuilder.add_box(root, Vector3(0.008, 0.044, 0.01), Vector3(hx, foot_h + h + 0.032, 0.0), ant_lo)
	MeshBuilder.add_box(root, Vector3(w * 0.72, 0.014, 0.018), Vector3(0.0, foot_h + h + 0.054, 0.0), handle_grip)

	# Ăng-ten 2 khúc + đầu bi
	var ant_base := Node3D.new()
	ant_base.position = Vector3(-w * 0.38, foot_h + h, -d * 0.28)
	root.add_child(ant_base)
	MeshBuilder.add_cylinder(ant_base, 0.013, 0.015, 0.018, Vector3(0.0, 0.009, 0.0), metal_dark, 10)
	var ant_rod := Node3D.new()
	ant_rod.rotation = Vector3(0.0, 0.0, -0.26)
	ant_base.add_child(ant_rod)
	MeshBuilder.add_cylinder(ant_rod, 0.007, 0.0085, 0.24, Vector3(0.0, 0.12, 0.0), ant_lo, 8)
	MeshBuilder.add_cylinder(ant_rod, 0.0045, 0.0055, 0.22, Vector3(0.0, 0.32, 0.0), ant_hi, 8)
	MeshBuilder.add_sphere(ant_rod, 0.008, Vector3(0.0, 0.435, 0.0), ant_hi)

	_radio_area = MeshBuilder.add_interact_area(root, Vector3(w + 0.06, h + 0.1, d + 0.06), Vector3(0.0, body_cy + 0.02, 0.0), {})
	_update_radio_meta()


func _build_standing_lamp(item: Dictionary) -> void:
	_lamp_id = str(item.get("id", "standing_tube_lamp"))
	_lamp_name = str(item.get("name", "Đèn Tuýp Đứng Bàn Kiểm Chứng"))
	var init_pos: Array = item.get("initialPosition", [-1.25, 0.0, 2.2])
	var lamp_color: String = str(item.get("color", "#3d434a"))

	_lamp_body = StaticBody3D.new()
	_lamp_body.position = Vector3(float(init_pos[0]), float(init_pos[1]), float(init_pos[2]))
	_lamp_body.collision_layer = 1
	_lamp_body.collision_mask = 0
	add_child(_lamp_body)

	MeshBuilder.add_box_collider(_lamp_body, Vector3(0.36, 1.58, 0.36), Vector3(0.0, 0.79, 0.0))

	var base_lo_mat := MeshBuilder.make_unique_material("#353a40", 0.74, 0.38, "metal")
	var base_hi_mat := MeshBuilder.make_unique_material(lamp_color, 0.70, 0.42, "metal")
	var shade_mat := MeshBuilder.make_unique_material("#343940", 0.72, 0.38, "metal")
	_lamp_hover_mats = [base_lo_mat, base_hi_mat, shade_mat]

	var metal_mid := MeshBuilder.get_material("#464d54", 0.64, 0.46, "metal")
	var metal_hi := MeshBuilder.get_material("#545c65", 0.66, 0.44, "metal")
	var brass_mat := MeshBuilder.get_material("#bfa67a", 0.56, 0.50, "metal")

	# Đế đúc 2 tầng + cổ trụ
	MeshBuilder.add_cylinder(_lamp_body, 0.205, 0.22, 0.04, Vector3(0.0, 0.02, 0.0), base_lo_mat, 16, true)
	MeshBuilder.add_cylinder(_lamp_body, 0.13, 0.17, 0.028, Vector3(0.0, 0.052, 0.0), base_hi_mat, 14)
	MeshBuilder.add_cylinder(_lamp_body, 0.042, 0.052, 0.055, Vector3(0.0, 0.09, 0.0), metal_mid, 12)

	# Thân trụ 2 đoạn + vòng khóa đồng
	MeshBuilder.add_cylinder(_lamp_body, 0.028, 0.032, 0.72, Vector3(0.0, 0.44, 0.0), base_hi_mat, 10, true)
	MeshBuilder.add_cylinder(_lamp_body, 0.036, 0.036, 0.048, Vector3(0.0, 0.8, 0.0), brass_mat, 12)
	MeshBuilder.add_cylinder(_lamp_body, 0.02, 0.022, 0.7, Vector3(0.0, 1.16, 0.0), metal_hi, 10, true)

	# Khớp cổ ngỗng & tay đòn
	var neck := Node3D.new()
	neck.position = Vector3(0.0, 1.52, 0.0)
	_lamp_body.add_child(neck)
	MeshBuilder.add_cylinder(neck, 0.03, 0.03, 0.06, Vector3.ZERO, metal_mid, 10, false, Vector3(PI * 0.5, 0.0, 0.0))
	MeshBuilder.add_cylinder(neck, 0.016, 0.016, 0.018, Vector3(0.0, 0.0, 0.038), brass_mat, 8, false, Vector3(PI * 0.5, 0.0, 0.0))
	MeshBuilder.add_cylinder(neck, 0.014, 0.014, 0.16, Vector3(-0.075, 0.02, 0.0), metal_mid, 8, false, Vector3(0.0, 0.0, -0.22))

	# Chụp đèn công nghiệp giật cấp
	var shade := Node3D.new()
	shade.position = Vector3(-0.16, 1.49, 0.0)
	shade.rotation = Vector3(0.0, 0.0, 0.45)
	_lamp_body.add_child(shade)
	MeshBuilder.add_box(shade, Vector3(0.26, 0.028, 0.11), Vector3(0.0, 0.046, 0.0), metal_mid)
	MeshBuilder.add_box(shade, Vector3(0.38, 0.07, 0.17), Vector3.ZERO, shade_mat, true)
	MeshBuilder.add_box(shade, Vector3(0.41, 0.014, 0.195), Vector3(0.0, -0.036, 0.0), metal_mid)

	_lamp_bulb_mat = MeshBuilder.make_unique_material("#fff2d6", 0.55, 0.0)
	MeshBuilder.add_box(shade, Vector3(0.32, 0.018, 0.11), Vector3(0.0, -0.04, 0.0), _lamp_bulb_mat)

	# OmniLight3D không castShadow bảo toàn 60 FPS iGPU
	_lamp_light = OmniLight3D.new()
	_lamp_light.position = Vector3(-0.3, 1.38, 0.0)
	_lamp_light.light_color = Color("#ffc875")
	_lamp_light.light_energy = 2.4
	_lamp_light.omni_range = 5.4
	_lamp_light.omni_attenuation = 1.6
	_lamp_light.shadow_enabled = false
	_lamp_body.add_child(_lamp_light)

	_update_lamp_meta()


func _update_radio_meta() -> void:
	if _radio_area == null:
		return
	_radio_area.set_meta("interact_target", {
		"id": _radio_id,
		"label": _radio_name,
		"actionHint": "Nhấn [E] để dò tần số %s (%.1f MHz)" % [_radio_name, state.radio_frequency],
		"kind": "open_radio",
	})


func _update_lamp_meta() -> void:
	if _lamp_body == null:
		return
	_lamp_body.set_meta("interact_target", {
		"id": _lamp_id,
		"label": _lamp_name,
		"actionHint": "Nhấn [E] để %s %s" % ["tắt" if state.desk_lamp_on else "bật", _lamp_name],
		"kind": "toggle_lamp",
	})


func _apply_radio_state() -> void:
	if _radio_needle == null:
		return
	var radio_cfg: Dictionary = state.db.get("radioConfig", {})
	var target_freq: float = float(radio_cfg.get("targetFreq", 94.5))
	var locked := absf(state.radio_frequency - target_freq) <= 0.3
	var ratio := clampf((state.radio_frequency - 88.0) / 20.0, 0.0, 1.0)
	_radio_needle.position.x = (ratio - 0.5) * (_radio_dial_w * 0.86)

	_radio_dial_mat.emission_enabled = true
	_radio_dial_mat.emission = Color("#52e088") if locked else Color("#e0a94f")
	_radio_dial_mat.emission_energy_multiplier = 1.4 if locked else 0.75

	_radio_led_mat.albedo_color = Color("#6ee7a0") if locked else Color("#f2b85c")
	_radio_led_mat.emission_enabled = true
	_radio_led_mat.emission = Color("#52e088") if locked else Color("#e09b3d")
	_radio_led_mat.emission_energy_multiplier = 1.3
	_update_radio_meta()


func _apply_lamp_state() -> void:
	if _lamp_light == null or _lamp_bulb_mat == null:
		return
	_lamp_light.visible = state.desk_lamp_on
	_lamp_bulb_mat.emission_enabled = state.desk_lamp_on
	_lamp_bulb_mat.emission = Color("#ffc46b")
	_lamp_bulb_mat.emission_energy_multiplier = 2.2 if state.desk_lamp_on else 0.0
	_update_lamp_meta()


func _on_radio_freq_changed(_freq: float) -> void:
	_apply_radio_state()


func _on_desk_lamp_changed(_is_on: bool) -> void:
	_apply_lamp_state()


func _on_hovered_changed(target: Dictionary) -> void:
	var hov_id: String = str(target.get("id", ""))
	for b_id: String in _bottle_hover_mats.keys():
		var is_b: bool = (hov_id == b_id)
		for mat: StandardMaterial3D in _bottle_hover_mats[b_id]:
			MeshBuilder.set_hover_emission(mat, is_b, "#66522e", 0.58)

	if _radio_hover_mat != null:
		MeshBuilder.set_hover_emission(_radio_hover_mat, hov_id == _radio_id, "#5c4626", 0.55)

	var is_lamp := hov_id == _lamp_id
	for mat in _lamp_hover_mats:
		MeshBuilder.set_hover_emission(mat, is_lamp, "#5c4626", 0.55)
