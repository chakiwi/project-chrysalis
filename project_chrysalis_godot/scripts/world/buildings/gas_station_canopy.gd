class_name GasStationCanopy
extends Node3D

# Khu Mái Che Trụ Bơm Lớn Phía Trước (sát trục đường chính trên LOT_B2, lot_top_y = 0.08):
# - Đảo bê tông nhô từ y = 0.08 lên 0.18 (local -0.02..+0.10), cột đỡ chạm nền và dừng đúng mặt dưới mái che (local 3.90)
# - Viền màu mái che đặt cách biên mái 0.01m hoàn toàn ra ngoài (0% Z-fighting)
# - 4 Trụ bơm xăng tương tác [E], Cột bảng giá xăng 24H, Trạm bơm hơi + Bình PCCC & Ghế chờ ngoài hiên
const ISLAND_BOT_Y: float = -0.02
const ISLAND_TOP_Y: float = 0.10
const CANOPY_UNDERSIDE_Y: float = 3.90
const CANOPY_TOP_Y: float = 4.30

var state: GameState
var forecourt_body: StaticBody3D

var _canopy_upper_node: Node3D
var _canopy_led_mat: StandardMaterial3D
var _banner_face_mat: StandardMaterial3D
var _totem_face_mat: StandardMaterial3D
var _pump_lcd_mat: StandardMaterial3D
var _pump_hover_mats: Dictionary = {} # pump_id -> StandardMaterial3D


func setup(game_state: GameState) -> void:
	state = game_state
	_build_canopy_and_islands()
	_build_four_interactive_fuel_pumps()
	_build_totem_and_service_stations()

	state.camera_mode_changed.connect(_on_camera_changed)
	state.lighting_mode_changed.connect(_on_light_changed)
	state.fixture_changed.connect(_on_fixture_changed)
	state.hovered_target_changed.connect(_on_hovered_changed)
	_on_camera_changed(state.camera_mode)
	_apply_emissive_states()


func _build_canopy_and_islands() -> void:
	forecourt_body = StaticBody3D.new()
	forecourt_body.name = "GasForecourtBody"
	forecourt_body.collision_layer = 1
	forecourt_body.collision_mask = 0
	add_child(forecourt_body)

	var lf := BuildingForge.new() # Đảo bơm, cọc bảo vệ, cột trụ chống mái (luôn hiện)
	var cf := BuildingForge.new() # Nóc mái che & diềm màu cách biên 0.01m (ẩn ở góc 3/4)

	var island_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#767C82", 0.96, 0.0)
	var col_white: StandardMaterial3D = BuildingForge.get_matte_mat("#D6DCE0", 0.95, 0.0)
	var col_base: StandardMaterial3D = BuildingForge.get_matte_mat("#3A4148", 0.92, 0.0)
	var blue_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#244E7C", 0.95, 0.0)
	var orange_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#C26328", 0.95, 0.0)
	var deck_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#CBD2D8", 0.95, 0.0)
	var haz_yel: StandardMaterial3D = BuildingForge.get_matte_mat("#C99A2E", 0.95, 0.0)
	var haz_blk: StandardMaterial3D = BuildingForge.get_matte_mat("#292D32", 0.95, 0.0)
	var sand_red: StandardMaterial3D = BuildingForge.get_matte_mat("#9C382E", 0.95, 0.0)

	_canopy_led_mat = MeshBuilder.make_unique_material("#FFF6E0", 0.92, 0.0)
	_canopy_led_mat.metallic_specular = 0.0
	_banner_face_mat = MeshBuilder.make_unique_material("#204975", 0.95, 0.0)
	_banner_face_mat.metallic_specular = 0.0

	# 1. HAI ĐẢO BÊ TÔNG TRỤ BƠM (nhô từ y = 0.08 lên y = 0.18 => local -0.02..+0.10) + TRỤ CHỐNG MÁI DỪNG ĐÚNG Y = 3.90
	for ix: float in [-3.10, 3.10]:
		lf.box_minmax(Vector3(ix - 0.61, ISLAND_BOT_Y, 3.25), Vector3(ix + 0.61, ISLAND_TOP_Y, 7.15), "isl", island_mat, forecourt_body)
		# Mũi đảo sơn vàng-đen (nối tiếp Z = 7.15..7.19 & 3.21..3.25, 0% trùng mặt)
		for seg: int in range(4):
			var x0: float = (ix - 0.60) + float(seg) * 0.30
			var h_m: StandardMaterial3D = haz_yel if (seg % 2 == 0) else haz_blk
			var h_k: String = "hy" if (seg % 2 == 0) else "hb"
			lf.box_minmax(Vector3(x0, 0.00, 7.15), Vector3(x0 + 0.30, ISLAND_TOP_Y, 7.19), h_k, h_m)
			lf.box_minmax(Vector3(x0, 0.00, 3.21), Vector3(x0 + 0.30, ISLAND_TOP_Y, 3.25), h_k, h_m)

		# Chân trụ chạm thẳng xuống nền ô đất y = 0.08 (local 0.00) -> thân cột phân đốt màu nối tiếp dừng đúng mặt dưới mái Y = 3.90!
		var cz: float = 5.20
		MeshBuilder.add_box_collider(forecourt_body, Vector3(0.50, CANOPY_UNDERSIDE_Y, 0.50), Vector3(ix, CANOPY_UNDERSIDE_Y * 0.5, cz))
		lf.box_minmax(Vector3(ix - 0.25, 0.00, cz - 0.25), Vector3(ix + 0.25, 0.72, cz + 0.25), "cbase", col_base)
		lf.box_minmax(Vector3(ix - 0.20, 0.72, cz - 0.20), Vector3(ix + 0.20, 1.62, cz + 0.20), "cw", col_white)
		lf.box_minmax(Vector3(ix - 0.20, 1.62, cz - 0.20), Vector3(ix + 0.20, 1.72, cz + 0.20), "org", orange_mat)
		lf.box_minmax(Vector3(ix - 0.20, 1.72, cz - 0.20), Vector3(ix + 0.20, 1.96, cz + 0.20), "blu", blue_mat)
		lf.box_minmax(Vector3(ix - 0.20, 1.96, cz - 0.20), Vector3(ix + 0.20, CANOPY_UNDERSIDE_Y, cz + 0.20), "cw", col_white)

		# Thùng cát chữa cháy PCCC trên đảo + 4 Cọc sắt vàng chống va
		lf.box_minmax(Vector3(ix + 0.16, ISLAND_TOP_Y, cz + 0.34), Vector3(ix + 0.52, ISLAND_TOP_Y + 0.44, cz + 0.78), "sand", sand_red)
		for bz: float in [3.42, 6.98]:
			for bx: float in [-0.42, 0.42]:
				MeshBuilder.add_cylinder(self, 0.052, 0.052, 0.68, Vector3(ix + bx, ISLAND_TOP_Y + 0.34, bz), haz_yel, 10, false)

	var built_lf: Dictionary = lf.commit_mesh()
	var lmi := MeshInstance3D.new()
	lmi.name = "GasIslandsAndColumnsMesh"
	lmi.mesh = built_lf["mesh"]
	lmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	forecourt_body.add_child(lmi)

	# 2. KẾT CẤU MÁI CHE LỚN (X ∈ [-5.90, 5.90], Y ∈ [3.90, 4.30], Z ∈ [2.20, 8.20])
	# Dải viền màu xanh & cam đặt cách biên mái che đúng 0.01m hoàn toàn ra ngoài (±5.91..5.95 và 2.15..2.19 / 8.21..8.25)
	_canopy_upper_node = Node3D.new()
	add_child(_canopy_upper_node)

	cf.box_minmax(Vector3(-5.90, CANOPY_UNDERSIDE_Y, 2.20), Vector3(5.90, CANOPY_TOP_Y, 8.20), "deck", deck_mat)
	# Viền xanh trên (Y ∈ [3.92, 4.40]) cách 0.01m ngoài lõi mái
	cf.box_minmax(Vector3(-5.95, 3.92, 8.21), Vector3(5.95, 4.40, 8.25), "blu", blue_mat)
	cf.box_minmax(Vector3(-5.95, 3.92, 2.15), Vector3(5.95, 4.40, 2.19), "blu", blue_mat)
	cf.box_minmax(Vector3(-5.95, 3.92, 2.19), Vector3(-5.91, 4.40, 8.21), "blu", blue_mat)
	cf.box_minmax(Vector3(5.91, 3.92, 2.19), Vector3(5.95, 4.40, 8.21), "blu", blue_mat)
	# Viền cam dưới (Y ∈ [3.78, 3.92]) nối khít dưới viền xanh, cách 0.01m ngoài lõi mái
	cf.box_minmax(Vector3(-5.95, 3.78, 8.21), Vector3(5.95, 3.92, 8.25), "org", orange_mat)
	cf.box_minmax(Vector3(-5.95, 3.78, 2.15), Vector3(5.95, 3.92, 2.19), "org", orange_mat)
	cf.box_minmax(Vector3(-5.95, 3.78, 2.19), Vector3(-5.91, 3.92, 8.21), "org", orange_mat)
	cf.box_minmax(Vector3(5.91, 3.78, 2.19), Vector3(5.95, 3.92, 8.21), "org", orange_mat)

	var built_cf: Dictionary = cf.commit_mesh()
	var cmi := MeshInstance3D.new()
	cmi.mesh = built_cf["mesh"]
	cmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_canopy_upper_node.add_child(cmi)

	# Mặt biển hiệu chính trên diềm trước mái che (Z = 8.27, cách ngoài viền xanh 0.02m) + 4 Đèn LED âm trần mái che
	MeshBuilder.add_box(_canopy_upper_node, Vector3(10.80, 0.56, 0.02), Vector3(0.0, 4.12, 8.27), _banner_face_mat, false)
	MeshBuilder.add_box(_canopy_upper_node, Vector3(0.92, 0.40, 0.012), Vector3(-4.72, 4.14, 8.286), haz_yel, false)
	_add_label(_canopy_upper_node, "24H", Vector3(-4.72, 4.14, 8.30), 42, Color("#183A63"))
	_add_label(_canopy_upper_node, "TRẠM XĂNG DẦU BẠCH DƯƠNG", Vector3(0.45, 4.18, 8.30), 66, Color("#FFF8EB"))
	_add_label(_canopy_upper_node, "RON 95-III  •  E5 RON 92  •  DẦU DO 0.05S  •  TIỆN ÍCH 24/7", Vector3(0.45, 3.94, 8.30), 28, Color("#FFE2A8"))

	for lx: float in [-3.10, 3.10]:
		for lz: float in [3.95, 6.45]:
			MeshBuilder.add_box(_canopy_upper_node, Vector3(1.50, 0.024, 0.52), Vector3(lx, CANOPY_UNDERSIDE_Y - 0.014, lz), _canopy_led_mat, false)


func _build_four_interactive_fuel_pumps() -> void:
	_pump_lcd_mat = MeshBuilder.make_unique_material("#80CFA9", 0.92, 0.0)
	_pump_lcd_mat.metallic_specular = 0.0
	var dark_m: StandardMaterial3D = BuildingForge.get_matte_mat("#262B31", 0.94, 0.0)
	var head_m: StandardMaterial3D = BuildingForge.get_matte_mat("#323A43", 0.92, 0.0)
	var cap_org: StandardMaterial3D = BuildingForge.get_matte_mat("#C26328", 0.95, 0.0)
	var noz_grn: StandardMaterial3D = BuildingForge.get_matte_mat("#2B7D58", 0.94, 0.0)
	var noz_yel: StandardMaterial3D = BuildingForge.get_matte_mat("#C48E2A", 0.94, 0.0)

	var specs: Array = [
		[1, Vector3(-3.10, ISLAND_TOP_Y, 6.35), "#245488"],
		[2, Vector3(-3.10, ISLAND_TOP_Y, 4.05), "#245488"],
		[3, Vector3(3.10, ISLAND_TOP_Y, 6.35), "#B85A26"],
		[4, Vector3(3.10, ISLAND_TOP_Y, 4.05), "#B85A26"],
	]
	for sp: Array in specs:
		var num: int = int(sp[0])
		var p_id: String = "gs_fuel_pump_%d" % num
		var p_body := StaticBody3D.new()
		p_body.position = sp[1]
		p_body.collision_layer = 1
		p_body.collision_mask = 0
		add_child(p_body)
		MeshBuilder.add_box_collider(p_body, Vector3(0.80, 1.62, 0.52), Vector3(0.0, 0.81, 0.0))

		var body_m: StandardMaterial3D = MeshBuilder.make_unique_material("#D6DDE2", 0.95, 0.0)
		body_m.metallic_specular = 0.0
		_pump_hover_mats[p_id] = body_m
		var acc_m: StandardMaterial3D = BuildingForge.get_matte_mat(str(sp[2]), 0.95, 0.0)

		MeshBuilder.add_box(p_body, Vector3(0.78, 0.10, 0.52), Vector3(0.0, 0.05, 0.0), dark_m, false)
		MeshBuilder.add_box(p_body, Vector3(0.72, 0.88, 0.44), Vector3(0.0, 0.54, 0.0), body_m, true)
		MeshBuilder.add_box(p_body, Vector3(0.74, 0.18, 0.456), Vector3(0.0, 0.34, 0.0), acc_m, false)
		MeshBuilder.add_box(p_body, Vector3(0.76, 0.52, 0.46), Vector3(0.0, 1.24, 0.0), head_m, true)
		MeshBuilder.add_box(p_body, Vector3(0.82, 0.12, 0.50), Vector3(0.0, 1.56, 0.0), cap_org, false)
		for sx: float in [-0.388, 0.388]:
			MeshBuilder.add_box(p_body, Vector3(0.014, 0.28, 0.34), Vector3(sx, 1.24, 0.0), dark_m, false)
			MeshBuilder.add_box(p_body, Vector3(0.01, 0.15, 0.28), Vector3(sx + (0.01 if sx > 0.0 else -0.01), 1.27, 0.0), _pump_lcd_mat, false)
		for sz: float in [-0.24, 0.24]:
			MeshBuilder.add_box(p_body, Vector3(0.06, 0.20, 0.045), Vector3(0.0, 0.94, sz), noz_grn if sz < 0.0 else noz_yel, false)
			MeshBuilder.add_cylinder(p_body, 0.016, 0.016, 0.68, Vector3(0.15, 0.68, sz), dark_m, 8, false)

		p_body.set_meta("interact_target", {
			"id": p_id,
			"label": "Trụ Bơm Xăng #%d (RON 95 / DO)" % num,
			"actionHint": "Nhấn [E] kiểm tra đồng hồ Trụ Bơm #%d" % num,
			"kind": "toggle_fixture",
			"payload": {
				"fixtureId": p_id,
				"lockedMessage": "Trụ bơm #%d: Mất điện lưới, đồng hồ đã tắt. Bể ngầm còn khoảng %d%% nhiên liệu — cần máy phát hoặc bơm tay." % [num, 10 + num * 4],
			},
		})


func _build_totem_and_service_stations() -> void:
	# 1. Cột Bảng Giá Xăng 24H hai mặt ở góc trước LOT_B2 (-6.15, 0.00, 8.85), nằm trọn trong biên ô đất [-7.5, 7.5]
	var tf := BuildingForge.new()
	var base_m: StandardMaterial3D = BuildingForge.get_matte_mat("#686E75", 0.96, 0.0)
	var post_m: StandardMaterial3D = BuildingForge.get_matte_mat("#2E343B", 0.92, 0.0)
	var blue_m: StandardMaterial3D = BuildingForge.get_matte_mat("#1E4673", 0.95, 0.0)
	var air_bl: StandardMaterial3D = BuildingForge.get_matte_mat("#285D88", 0.94, 0.0)
	var fire_rd: StandardMaterial3D = BuildingForge.get_matte_mat("#A6382C", 0.94, 0.0)
	var bin_grn: StandardMaterial3D = BuildingForge.get_matte_mat("#2A6E52", 0.95, 0.0)

	_totem_face_mat = MeshBuilder.make_unique_material("#17375C", 0.95, 0.0)
	_totem_face_mat.metallic_specular = 0.0

	var totem := StaticBody3D.new()
	totem.position = Vector3(-6.15, 0.0, 8.85)
	totem.rotation.y = 0.24
	totem.collision_layer = 1
	totem.collision_mask = 0
	add_child(totem)
	MeshBuilder.add_box_collider(totem, Vector3(1.50, 3.85, 0.64), Vector3(0.0, 1.92, 0.0))
	MeshBuilder.add_box(totem, Vector3(1.54, 0.26, 0.66), Vector3(0.0, 0.13, 0.0), base_m, false)
	for px: float in [-0.46, 0.46]:
		MeshBuilder.add_box(totem, Vector3(0.14, 1.40, 0.18), Vector3(px, 0.96, 0.0), post_m, false)
	MeshBuilder.add_box(totem, Vector3(1.48, 2.22, 0.28), Vector3(0.0, 2.77, 0.0), blue_m, true)
	for sz: Array in [[0.152, 0.0], [-0.152, PI]]:
		MeshBuilder.add_box(totem, Vector3(1.36, 2.08, 0.012), Vector3(0.0, 2.77, float(sz[0])), _totem_face_mat, false)
		var l_node := Node3D.new()
		l_node.position = Vector3(0.0, 2.77, float(sz[0]) + (0.014 if float(sz[0]) > 0.0 else -0.014))
		l_node.rotation.y = float(sz[1])
		totem.add_child(l_node)
		_add_label(l_node, "BẠCH DƯƠNG 24H\nRON 95-III   23.450\nE5 RON 92    22.180\nDO 0.05S     20.690", Vector3.ZERO, 34, Color("#FFE8B8"))

	# 2. Bệ Trạm Bơm Hơi Miễn Phí + Bình PCCC xe đẩy (6.35, 0.00, 4.80) & Ghế chờ + Thùng rác hiên cửa hàng (-4.15, 0.00, -0.05)
	var sp := Vector3(6.35, 0.0, 4.80)
	MeshBuilder.add_box_collider(forecourt_body, Vector3(0.82, 1.24, 2.04), sp + Vector3(0.0, 0.62, 0.0))
	tf.box_minmax(sp + Vector3(-0.40, 0.00, -1.00), sp + Vector3(0.40, 0.10, 1.00), "bs", base_m)
	tf.box_minmax(sp + Vector3(-0.20, 0.10, -0.72), sp + Vector3(0.20, 1.18, -0.26), "air", air_bl)
	MeshBuilder.add_cylinder(self, 0.14, 0.14, 0.78, sp + Vector3(0.0, 0.50, 0.46), fire_rd, 10, false)

	var bp := Vector3(-3.95, 0.0, -0.02)
	MeshBuilder.add_box_collider(forecourt_body, Vector3(1.76, 0.72, 0.48), bp + Vector3(0.0, 0.36, 0.0))
	tf.box_minmax(bp + Vector3(-0.88, 0.38, -0.20), bp + Vector3(0.34, 0.44, 0.20), "ps", post_m)
	tf.box_minmax(bp + Vector3(-0.78, 0.00, -0.18), bp + Vector3(-0.72, 0.38, 0.18), "ps", post_m)
	tf.box_minmax(bp + Vector3(0.18, 0.00, -0.18), bp + Vector3(0.24, 0.38, 0.18), "ps", post_m)
	tf.box_minmax(bp + Vector3(0.48, 0.00, -0.18), bp + Vector3(0.86, 0.68, 0.18), "bin", bin_grn)

	var built_tf: Dictionary = tf.commit_mesh()
	var tmi := MeshInstance3D.new()
	tmi.mesh = built_tf["mesh"]
	tmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(tmi)


func _add_label(parent: Node3D, txt: String, pos: Vector3, fsize: int, col: Color) -> void:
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
	if _canopy_upper_node != null:
		_canopy_upper_node.visible = (mode == "fps")


func _on_light_changed(_mode: String) -> void:
	_apply_emissive_states()


func _on_fixture_changed(fid: String, _is_open: bool) -> void:
	if fid == "gs_canopy_lights":
		_apply_emissive_states()


func _apply_emissive_states() -> void:
	var is_night: bool = (state.lighting_mode == "night_neon")
	var on: bool = state.is_fixture_open("gs_canopy_lights")

	_canopy_led_mat.emission_enabled = on
	_canopy_led_mat.emission = Color("#FFDFA0")
	_canopy_led_mat.emission_energy_multiplier = (0.95 if is_night else 0.32) if on else 0.0

	for smat: StandardMaterial3D in [_banner_face_mat, _totem_face_mat]:
		smat.emission_enabled = on
		smat.emission = Color("#8EB8E5")
		smat.emission_energy_multiplier = (0.45 if is_night else 0.14) if on else 0.0

	_pump_lcd_mat.emission_enabled = on
	_pump_lcd_mat.emission = Color("#48B884")
	_pump_lcd_mat.emission_energy_multiplier = (0.50 if is_night else 0.18) if on else 0.0


func _on_hovered_changed(target: Dictionary) -> void:
	var hid: String = str(target.get("id", ""))
	for p_id: String in _pump_hover_mats.keys():
		var mat: StandardMaterial3D = _pump_hover_mats[p_id]
		MeshBuilder.set_hover_emission(mat, hid == p_id, "#5C4626", 0.48)
