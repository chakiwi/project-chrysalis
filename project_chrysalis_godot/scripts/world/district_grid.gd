class_name DistrictGrid
extends Node3D

# Phân tầng cao độ Y tuyệt đối (Triệt tiêu 100% Z-fighting):
# 1. Base Ground:    top y = 0.00 (đáy -0.40)
# 2. Main Road:      top y = 0.02 (đáy -0.02, rộng 8.0m: Z ∈ [-4.0, +4.0])
# 3. Road Markings:  top y = 0.03 (dày 0.006: y ∈ [0.024, 0.030], cast_shadow = OFF)
# 4. Sidewalk & Lot: top y = 0.08 (đáy  0.00, vỉa hè rộng 2.5m: Z ∈ [-6.5, -4.0] & [+4.0, +6.5])
# 5. Building Floor: top y = 0.12 (lot_y 0.08 + local 0.04, đáy chôn xuống 0.06)
# 6. Threshold Ramp: nối êm từ y = 0.08 lên y = 0.12 ngay cửa công trình

const DISTRICT_SIZE: float = 160.0
const ROAD_WIDTH: float = 8.0
const SIDEWALK_WIDTH: float = 2.5
const LOT_W: float = 15.0
const LOT_D: float = 20.0
const ALLEY_W: float = 3.0
const LOT_TOP_Y: float = 0.08

var state: GameState
var _lots: Dictionary = {}
var _lot_signs: Dictionary = {}

var _world_env: WorldEnvironment
var _env: Environment
var _day_light: DirectionalLight3D
var _night_street_spot: SpotLight3D
var _lamp_bulb_mat: StandardMaterial3D
var _flicker_t: float = 0.0


func setup(game_state: GameState) -> void:
	state = game_state
	_init_lot_registry()
	_build_environment_and_lights()
	_build_district_geometry()
	_build_ground_foliage()
	_build_empty_lot_signs()

	state.lighting_mode_changed.connect(_on_env_changed)
	state.graphics_quality_changed.connect(_on_env_changed)
	_apply_lighting_and_quality()


func _process(delta: float) -> void:
	if state != null and state.lighting_mode == "night_neon" and _night_street_spot != null:
		_flicker_t += delta
		_night_street_spot.light_energy = 9.2 + sin(_flicker_t * 17.0) * 0.25


func get_player_spawn() -> Vector3:
	# Vỉa hè phía Bắc ngay giữa LOT_A1 (-18.0) và LOT_A2 (0.0), nhìn thấy cả Phòng Gym lẫn Tiệm Tạp Hóa
	return Vector3(-9.0, LOT_TOP_Y + 0.04, -4.2)


func place_building_on_lot(lot_id: String, building_node: Node3D, depth_for_setback: float = 12.0) -> void:
	if not _lots.has(lot_id):
		push_error("DistrictGrid: Không tìm thấy ô đất " + lot_id)
		return
	var lot: Dictionary = _lots[lot_id]
	var lx: float = float(lot["x"])
	var rot_y: float = float(lot["rot_y"])
	var is_north: bool = bool(lot["is_north"])
	# Tự căn khoảng lùi sân trước 3.2m tính từ mép trong vỉa hè (Z = ±6.5) để biển hiệu nhô thoải mái
	var setback: float = 3.2
	var bz: float = -(6.5 + setback + depth_for_setback * 0.5) if is_north else (6.5 + setback + depth_for_setback * 0.5)
	building_node.position = Vector3(lx, LOT_TOP_Y, bz)
	building_node.rotation.y = rot_y
	if _lot_signs.has(lot_id):
		var old_sign: Node3D = _lot_signs[lot_id]
		if is_instance_valid(old_sign):
			old_sign.queue_free()
		_lot_signs.erase(lot_id)


func _init_lot_registry() -> void:
	var pitch: float = LOT_W + ALLEY_W # 18.0m
	_lots = {
		"LOT_A1": {"x": -pitch, "z": -16.5, "rot_y": 0.0, "is_north": true, "empty_label": ""},
		"LOT_A2": {"x": 0.0, "z": -16.5, "rot_y": 0.0, "is_north": true, "empty_label": ""},
		"LOT_A3": {"x": pitch, "z": -16.5, "rot_y": 0.0, "is_north": true, "empty_label": "LOT A3 — DỰ KIẾN: NHÀ THUỐC"},
		"LOT_B1": {"x": -pitch, "z": 16.5, "rot_y": PI, "is_north": false, "empty_label": "LOT B1 — DỰ KIẾN: VẬT LIỆU XÂY DỰNG"},
		"LOT_B2": {"x": 0.0, "z": 16.5, "rot_y": PI, "is_north": false, "empty_label": "LOT B2 — DỰ KIẾN: TRẠM XĂNG"},
		"LOT_B3": {"x": pitch, "z": 16.5, "rot_y": PI, "is_north": false, "empty_label": "LOT B3 — ĐẤT THƯƠNG MẠI"},
	}


func _build_environment_and_lights() -> void:
	_world_env = WorldEnvironment.new()
	_env = Environment.new()
	_env.background_mode = Environment.BG_COLOR
	_env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	_env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	_env.tonemap_exposure = 1.0
	_env.fog_enabled = true
	_env.fog_mode = Environment.FOG_MODE_DEPTH
	_env.glow_enabled = false
	_env.ssr_enabled = false
	_env.ssao_enabled = false
	_env.ssil_enabled = false
	_env.sdfgi_enabled = false
	_env.volumetric_fog_enabled = false
	_world_env.environment = _env
	add_child(_world_env)

	_day_light = DirectionalLight3D.new()
	_day_light.light_color = Color("#F5F7FA")
	_day_light.light_energy = 0.90
	_day_light.shadow_bias = 0.03
	_day_light.shadow_normal_bias = 1.5
	add_child(_day_light)
	_day_light.look_at_from_position(Vector3(18.0, 28.0, 16.0), Vector3(-6.0, 0.0, -8.0), Vector3.UP)

	# Đèn cao áp đường phố ban đêm (1 SpotLight3D chính chiếu xuống ngã vỉa hè giữa LOT_A1 & LOT_A2)
	_night_street_spot = SpotLight3D.new()
	_night_street_spot.light_color = Color("#ffc46b")
	_night_street_spot.light_energy = 9.2
	_night_street_spot.spot_range = 24.0
	_night_street_spot.spot_angle = 68.0
	_night_street_spot.spot_angle_attenuation = 1.35
	_night_street_spot.spot_attenuation = 1.3
	_night_street_spot.shadow_bias = 0.03
	_night_street_spot.shadow_normal_bias = 1.4
	add_child(_night_street_spot)
	_night_street_spot.look_at_from_position(Vector3(-9.0, 5.6, -4.4), Vector3(-9.0, 0.0, -8.5), Vector3.FORWARD)


func _build_district_geometry() -> void:
	var static_body := StaticBody3D.new()
	static_body.name = "DistrictStaticBody"
	static_body.collision_layer = 1
	static_body.collision_mask = 0
	add_child(static_body)

	var f := BuildingForge.new()
	var ground_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#64734F", 0.96, 0.0)
	var road_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#34383e", 0.90, 0.02, "concrete")
	var walk_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#686d73", 0.89, 0.02, "concrete")
	var curb_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#52575e", 0.88, 0.04, "concrete")
	var lot_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#5c6168", 0.90, 0.02, "concrete")
	var pole_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#3a4047", 0.66, 0.38, "metal")
	_lamp_bulb_mat = MeshBuilder.make_unique_material("#fff0cc", 0.55, 0.0)

	# 1. Base Ground: mặt trên đúng y = 0.00 (khối dày từ -0.40 đến 0.00)
	f.add_box_with_collider(Vector3(0.0, -0.20, 0.0), Vector3(DISTRICT_SIZE, 0.40, DISTRICT_SIZE), "ground", ground_mat, static_body)
	# Tường biên vô hình giới hạn bản đồ 160x160m
	var half_d: float = DISTRICT_SIZE * 0.5 - 1.0
	MeshBuilder.add_box_collider(static_body, Vector3(DISTRICT_SIZE, 4.0, 0.5), Vector3(0.0, 2.0, -half_d))
	MeshBuilder.add_box_collider(static_body, Vector3(DISTRICT_SIZE, 4.0, 0.5), Vector3(0.0, 2.0, half_d))
	MeshBuilder.add_box_collider(static_body, Vector3(0.5, 4.0, DISTRICT_SIZE), Vector3(-half_d, 2.0, 0.0))
	MeshBuilder.add_box_collider(static_body, Vector3(0.5, 4.0, DISTRICT_SIZE), Vector3(half_d, 2.0, 0.0))

	# 2. Mặt đường nhựa chính rộng 8m: mặt trên đúng y = 0.02 (chôn đáy -0.02)
	f.add_box_with_collider(Vector3(0.0, 0.00, 0.0), Vector3(110.0, 0.04, ROAD_WIDTH), "road", road_mat, static_body)

	# 4. Vỉa hè 2 bên (rộng 2.5m): mặt trên đúng y = 0.08 (chôn đáy 0.00) + bó vỉa
	for side: float in [-1.0, 1.0]:
		var sw_z: float = side * (ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH * 0.5) # ±5.25
		f.add_box_with_collider(Vector3(0.0, 0.04, sw_z), Vector3(96.0, 0.08, SIDEWALK_WIDTH), "walk", walk_mat, static_body)
		# Bó vỉa (cao 0.088 nhẹ ở mép đường, rộng 0.16m)
		var curb_z: float = side * (ROAD_WIDTH * 0.5 + 0.08)
		f.add_box(Vector3(0.0, 0.044, curb_z), Vector3(96.0, 0.088, 0.16), "curb", curb_mat)

	# 6 Ô Đất (Lot Pads): mặt trên đúng y = 0.08 (chôn đáy 0.00), cách nhau hẻm 3m (Z không chồng lấn vỉa hè!)
	for lot_id: String in _lots.keys():
		var lot: Dictionary = _lots[lot_id]
		var lx: float = float(lot["x"])
		var lz: float = float(lot["z"]) # ±16.5 (Z ∈ [-26.5, -6.5] và [+6.5, +26.5], tiếp giáp khít vỉa hè ±6.5!)
		var sign_z: float = -1.0 if bool(lot["is_north"]) else 1.0
		f.add_box_with_collider(Vector3(lx, 0.04, lz), Vector3(LOT_W, 0.08, LOT_D), "lot", lot_mat, static_body)

		# Dốc vát bó vỉa nối êm từ đường (y = 0.02) lên vỉa hè (y = 0.08) trước mỗi ô đất
		var ramp_z: float = sign_z * (ROAD_WIDTH * 0.5 - 0.22)
		var ramp_col := CollisionShape3D.new()
		var ramp_shape := BoxShape3D.new()
		ramp_shape.size = Vector3(3.2, 0.04, 0.52)
		ramp_col.shape = ramp_shape
		ramp_col.position = Vector3(lx, 0.045, ramp_z)
		ramp_col.rotation.x = -sign_z * 0.115
		static_body.add_child(ramp_col)
		f.add_box(Vector3(lx, 0.035, ramp_z), Vector3(3.2, 0.03, 0.44), "curb", curb_mat)

	# 4 Trụ đèn đường dọc vỉa hè
	for px: float in [-27.0, -9.0, 9.0, 27.0]:
		f.add_box_with_collider(Vector3(px, 2.85, -4.35), Vector3(0.14, 5.7, 0.14), "pole", pole_mat, static_body)
		f.add_box(Vector3(px, 5.68, -3.95), Vector3(0.12, 0.10, 0.95), "pole", pole_mat)
		MeshBuilder.add_box(self, Vector3(0.24, 0.06, 0.42), Vector3(px, 5.62, -3.65), _lamp_bulb_mat, false)

	var built_main: Dictionary = f.commit_mesh()
	var main_mi := MeshInstance3D.new()
	main_mi.name = "DistrictMergedMesh"
	main_mi.mesh = built_main["mesh"]
	main_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	static_body.add_child(main_mi)

	# 3. Vạch kẻ đường nét đứt: mặt trên đúng y = 0.03 (dày 0.006 -> tâm y = 0.027), tắt cast_shadow
	var mf := BuildingForge.new()
	var line_white: StandardMaterial3D = BuildingForge.get_matte_mat("#e2e6ec", 0.86, 0.0)
	var line_amber: StandardMaterial3D = BuildingForge.get_matte_mat("#d9a441", 0.86, 0.0)
	var x_cur: float = -46.0
	while x_cur <= 46.0:
		mf.add_box(Vector3(x_cur, 0.027, 0.0), Vector3(2.2, 0.006, 0.14), "amber", line_amber)
		x_cur += 4.4
	mf.add_box(Vector3(0.0, 0.027, -3.72), Vector3(96.0, 0.006, 0.10), "white", line_white)
	mf.add_box(Vector3(0.0, 0.027, 3.72), Vector3(96.0, 0.006, 0.10), "white", line_white)

	var built_marks: Dictionary = mf.commit_mesh()
	var marks_mi := MeshInstance3D.new()
	marks_mi.name = "RoadMarkingsMesh"
	marks_mi.mesh = built_marks["mesh"]
	marks_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(marks_mi)


func _build_ground_foliage() -> void:
	# Vùng cấm rải cỏ (đường nhựa chính, 2 vỉa hè và toàn bộ 6 ô đất LOT_A1..B3)
	var excl: Array = [
		Rect2(-55.0, -ROAD_WIDTH * 0.5, 110.0, ROAD_WIDTH),
		Rect2(-48.0, -(ROAD_WIDTH * 0.5 + SIDEWALK_WIDTH), 96.0, ROAD_WIDTH + SIDEWALK_WIDTH * 2.0),
	]
	for lot_id: String in _lots.keys():
		var lot: Dictionary = _lots[lot_id]
		excl.append(Rect2(float(lot["x"]) - LOT_W * 0.5, float(lot["z"]) - LOT_D * 0.5, LOT_W, LOT_D))
	var foliage := GroundFoliage.new()
	foliage.name = "GroundFoliage"
	add_child(foliage)
	foliage.setup(excl)


func _build_empty_lot_signs() -> void:
	var post_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#3a4047", 0.70, 0.36, "metal")
	var board_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#1e293b", 0.82, 0.08)
	for lot_id: String in _lots.keys():
		var lot: Dictionary = _lots[lot_id]
		var txt: String = str(lot["empty_label"])
		if txt == "":
			continue
		var lx: float = float(lot["x"])
		var is_north: bool = bool(lot["is_north"])
		var sz: float = -9.2 if is_north else 9.2
		var sign_root := Node3D.new()
		sign_root.position = Vector3(lx, LOT_TOP_Y, sz)
		sign_root.rotation.y = float(lot["rot_y"])
		add_child(sign_root)

		MeshBuilder.add_box(sign_root, Vector3(0.08, 1.5, 0.08), Vector3(-1.1, 0.75, 0.0), post_mat, false)
		MeshBuilder.add_box(sign_root, Vector3(0.08, 1.5, 0.08), Vector3(1.1, 0.75, 0.0), post_mat, false)
		MeshBuilder.add_box(sign_root, Vector3(2.8, 0.68, 0.08), Vector3(0.0, 1.25, 0.0), board_mat, false)

		var lbl := Label3D.new()
		lbl.text = txt
		lbl.position = Vector3(0.0, 1.25, 0.05)
		lbl.font = UiTheme.font_bold()
		lbl.font_size = 36
		lbl.pixel_size = 0.0042
		lbl.modulate = Color("#fcd34d")
		lbl.outline_size = 0
		sign_root.add_child(lbl)
		_lot_signs[lot_id] = sign_root


func _on_env_changed(_arg: Variant = null) -> void:
	_apply_lighting_and_quality()


func _apply_lighting_and_quality() -> void:
	var is_day: bool = (state.lighting_mode == "overcast_day")
	var q: String = state.graphics_quality

	if is_day:
		_env.background_color = Color("#9AA3AC")
		_env.ambient_light_color = Color("#E4E9EE")
		_env.ambient_light_energy = 0.50
		_env.fog_light_color = Color("#9AA3AC")
		_env.fog_depth_begin = 32.0
		_env.fog_depth_end = 105.0
		_day_light.visible = true
		_day_light.light_energy = 0.90
		_day_light.shadow_enabled = true
		_day_light.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL if q == "low" else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
		_day_light.directional_shadow_max_distance = 32.0 if q == "low" else 56.0
		_night_street_spot.visible = false
		_night_street_spot.shadow_enabled = false
		_lamp_bulb_mat.emission_enabled = false
	else:
		_env.background_color = Color("#0D1117")
		_env.ambient_light_color = Color("#34445C")
		_env.ambient_light_energy = 0.30
		_env.fog_light_color = Color("#0D1117")
		_env.fog_depth_begin = 10.0
		_env.fog_depth_end = 48.0
		_day_light.visible = false
		_day_light.shadow_enabled = false
		_night_street_spot.visible = true
		_night_street_spot.shadow_enabled = (q != "low")
		_lamp_bulb_mat.emission_enabled = true
		_lamp_bulb_mat.emission = Color("#FFBF5E")
		_lamp_bulb_mat.emission_energy_multiplier = 1.25

	_env.glow_enabled = false
	_env.ssr_enabled = false
	_env.ssao_enabled = false
	_env.ssil_enabled = false
	_env.sdfgi_enabled = false
	_env.volumetric_fog_enabled = false

	var vp: Viewport = get_viewport()
	if vp != null:
		vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR
		vp.msaa_3d = Viewport.MSAA_DISABLED
		match q:
			"low":
				vp.scaling_3d_scale = 0.65
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
			"balanced":
				vp.scaling_3d_scale = 0.75
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
			"high":
				vp.scaling_3d_scale = 0.92
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
