class_name HardwareExterior
extends Node3D

# Vỏ kiến trúc Tiệm VLXD & Kim Khí Minh Tâm — Số 18 (12.0m x 13.0m: X ∈ [-6.00, 6.00], Z ∈ [-6.50, 6.50])
# Dựng 100% bằng BuildingForge.add_box_minmax (tường đặc 1 lớp 0.24m, ray cửa cuốn dày 0.28m nhô ±0.02m, 0% chồng khối)
const FLOOR_BOT_Y: float = -0.02
const FLOOR_Y: float = 0.04
const WALL_TOP_Y: float = 3.24
const ROOF_TOP_Y: float = 3.44
const CUT_Y: float = 0.78

var state: GameState
var shell_body: StaticBody3D

var _upper_cutaway_mi: MeshInstance3D
var _upper_props_node: Node3D
var _roof_mi: MeshInstance3D
var _bulb_mat: StandardMaterial3D
var _banner_face_mat: StandardMaterial3D
var _flood_cone_mat: StandardMaterial3D


func setup(game_state: GameState) -> void:
	state = game_state
	_build_clean_monolithic_shell()
	_build_exterior_signage_and_yard_displays()

	state.camera_mode_changed.connect(_on_camera_changed)
	state.lighting_mode_changed.connect(_on_light_changed)
	state.fixture_changed.connect(_on_fixture_changed)
	_on_camera_changed(state.camera_mode)
	_apply_emissive_states()


func _build_clean_monolithic_shell() -> void:
	shell_body = StaticBody3D.new()
	shell_body.name = "HardwareShellBody"
	shell_body.collision_layer = 1
	shell_body.collision_mask = 0
	add_child(shell_body)

	var lf := BuildingForge.new()
	var uf := BuildingForge.new()

	var wall_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#8D8980", 0.96, 0.0)
	var lintel_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#75736D", 0.96, 0.0)
	var floor_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#7E7B74", 0.96, 0.0)
	var ceil_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#A8A39A", 0.96, 0.0)
	var rail_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#3D434A", 0.90, 0.0)
	var beam_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#3A4047", 0.90, 0.0)
	var haz_yel: StandardMaterial3D = BuildingForge.get_matte_mat("#C7982C", 0.95, 0.0)
	var haz_blk: StandardMaterial3D = BuildingForge.get_matte_mat("#2B2F34", 0.95, 0.0)

	_bulb_mat = MeshBuilder.make_unique_material("#FFF0CC", 0.90, 0.0)
	_bulb_mat.metallic_specular = 0.0

	# 1. SÀN XƯỞNG NỘI THẤT (local Y ∈ [-0.02, +0.04] => world y ∈ [0.06, 0.12], nằm dưới đáy tường)
	lf.box_minmax(Vector3(-6.00, FLOOR_BOT_Y, -6.50), Vector3(6.00, FLOOR_Y, 6.50), "floor", floor_mat, shell_body)

	# Dốc bậc thềm bê tông cửa cuốn lớn (Z >= 6.50, nối êm 0.08 -> 0.12)
	var ramp_col := CollisionShape3D.new()
	var ramp_shape := BoxShape3D.new()
	ramp_shape.size = Vector3(4.80, 0.04, 0.78)
	ramp_col.shape = ramp_shape
	ramp_col.position = Vector3(-1.60, 0.008, 6.89)
	ramp_col.rotation.x = 0.052
	shell_body.add_child(ramp_col)
	lf.box_minmax(Vector3(-4.00, 0.00, 6.50), Vector3(0.80, 0.032, 7.26), "floor", floor_mat)

	# 2. TƯỜNG HẬU (Z ∈ [-6.50, -6.26], dày 0.24m, chạy hết chiều ngang [-6.00, +6.00])
	lf.box_minmax(Vector3(-6.00, FLOOR_Y, -6.50), Vector3(6.00, WALL_TOP_Y, -6.26), "wall", wall_mat, shell_body)

	# 3. TƯỜNG MẶT TIỀN (Z ∈ [+6.26, +6.50], dày 0.24m) + RAY DẪN HƯỚNG CỬA CUỐN DÀY 0.28m (Z ∈ [6.24, 6.52], nhô ±0.02m!)
	# Ô cửa cuốn rộng 4.60m: X ∈ [-3.90, +0.70] | Ray trái [-3.98, -3.90] | Ray phải [0.70, 0.78] | Đỉnh khung [2.58, 2.66]
	_add_split_wall(Vector3(-6.00, FLOOR_Y, 6.26), Vector3(-3.98, WALL_TOP_Y, 6.50), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(0.78, FLOOR_Y, 6.26), Vector3(6.00, WALL_TOP_Y, 6.50), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(-3.98, FLOOR_Y, 6.24), Vector3(-3.90, 2.58, 6.52), "rail", rail_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(0.70, FLOOR_Y, 6.24), Vector3(0.78, 2.58, 6.52), "rail", rail_mat, lf, uf, shell_body)
	uf.box_minmax(Vector3(-3.98, 2.58, 6.24), Vector3(0.78, 2.66, 6.52), "rail", rail_mat, shell_body)
	uf.box_minmax(Vector3(-3.98, 2.66, 6.26), Vector3(0.78, WALL_TOP_Y, 6.50), "lintel", lintel_mat, shell_body)

	# 2 Cột Vạch Cảnh Báo Sọc Vàng-Đen đặt ngoài mặt tường Z ∈ [6.506, 6.526] (tự hạ thấp theo cutaway 3/4, 0% chạm ray/tường)
	for hx: float in [-4.16, 0.96]:
		for seg: int in range(10):
			var sy0: float = FLOOR_Y + float(seg) * 0.254
			var sy1: float = sy0 + 0.254
			var h_mat: StandardMaterial3D = haz_yel if (seg % 2 == 0) else haz_blk
			var h_key: String = "hy" if (seg % 2 == 0) else "hb"
			if sy1 <= CUT_Y + 0.02:
				lf.box_minmax(Vector3(hx - 0.13, sy0, 6.506), Vector3(hx + 0.13, sy1, 6.526), h_key, h_mat)
			else:
				uf.box_minmax(Vector3(hx - 0.13, sy0, 6.506), Vector3(hx + 0.13, sy1, 6.526), h_key, h_mat)

	# 4. TƯỜNG TRÁI & TƯỜNG PHẢI (dày 0.24m, chạy LỌT LÒNG Z ∈ [-6.26, +6.26])
	lf.box_minmax(Vector3(-6.00, FLOOR_Y, -6.26), Vector3(-5.76, WALL_TOP_Y, 6.26), "wall", wall_mat, shell_body)
	lf.box_minmax(Vector3(5.76, FLOOR_Y, -6.26), Vector3(6.00, WALL_TOP_Y, 6.26), "wall", wall_mat, shell_body)

	# 5. TƯỜNG NGĂN KHO VẬT TƯ NẶNG (Z ∈ [-3.02, -2.78], dày 0.24m, lọt lòng X ∈ [-5.76, +5.76], chừa cửa X ∈ [0.22, 1.48])
	_add_split_wall(Vector3(-5.76, FLOOR_Y, -3.02), Vector3(0.22, WALL_TOP_Y, -2.78), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(1.48, FLOOR_Y, -3.02), Vector3(5.76, WALL_TOP_Y, -2.78), "wall", wall_mat, lf, uf, shell_body)
	uf.box_minmax(Vector3(0.22, 2.24, -3.02), Vector3(1.48, WALL_TOP_Y, -2.78), "wall", wall_mat, shell_body)

	# 6. BỐN DẦM SẮT I-BEAM TRẦN & 5 ĐÈN CHỤP SẮT NHÀ XƯỞNG (nằm dưới trần Y = 3.24)
	_upper_props_node = Node3D.new()
	add_child(_upper_props_node)
	for bz: float in [-4.50, -1.20, 2.20, 5.00]:
		uf.box_minmax(Vector3(-5.76, 3.08, bz - 0.07), Vector3(5.76, WALL_TOP_Y, bz + 0.07), "beam", beam_mat)

	var lamp_pts: Array = [Vector2(-2.20, 3.40), Vector2(2.40, 3.40), Vector2(-2.20, -0.40), Vector2(2.60, -0.40), Vector2(-1.20, -4.60)]
	for lp_var: Variant in lamp_pts:
		var lp: Vector2 = lp_var
		MeshBuilder.add_cylinder(_upper_props_node, 0.012, 0.012, 0.34, Vector3(lp.x, 3.04, lp.y), beam_mat, 6, false)
		MeshBuilder.add_cylinder(_upper_props_node, 0.05, 0.25, 0.18, Vector3(lp.x, 2.80, lp.y), rail_mat, 12, false)
		MeshBuilder.add_sphere(_upper_props_node, 0.068, Vector3(lp.x, 2.71, lp.y), _bulb_mat, false)

	var built_low: Dictionary = lf.commit_mesh()
	var low_mi := MeshInstance3D.new()
	low_mi.name = "HardwareLowerShellMesh"
	low_mi.mesh = built_low["mesh"]
	low_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	shell_body.add_child(low_mi)

	var built_up: Dictionary = uf.commit_mesh()
	_upper_cutaway_mi = MeshInstance3D.new()
	_upper_cutaway_mi.name = "HardwareUpperCutawayMesh"
	_upper_cutaway_mi.mesh = built_up["mesh"]
	_upper_cutaway_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	shell_body.add_child(_upper_cutaway_mi)

	# 7. TRẦN / MÁI XƯỞNG (Y ∈ [3.24, 3.44]) + DIỀM TÔN & MÁI CHE TÔN NHÔ VỈA HÈ (neo ngoài Z >= 6.52)
	var rf := BuildingForge.new()
	var tin_top: StandardMaterial3D = BuildingForge.get_matte_mat("#6E6257", 0.94, 0.0)
	var tin_band: StandardMaterial3D = BuildingForge.get_matte_mat("#565E66", 0.94, 0.0)
	rf.box_minmax(Vector3(-6.06, WALL_TOP_Y, -6.56), Vector3(6.06, ROOF_TOP_Y, 6.56), "ceil", ceil_mat)
	rf.box_minmax(Vector3(-6.04, 2.96, 6.52), Vector3(6.04, 3.36, 6.60), "band", tin_band)
	rf.box_minmax(Vector3(-5.90, 2.96, 6.60), Vector3(5.90, 3.04, 7.64), "tin", tin_top)
	rf.box_minmax(Vector3(-5.92, 2.93, 7.64), Vector3(5.92, 3.04, 7.70), "rail", rail_mat)
	for sx: float in [-5.25, -4.15, 0.95, 5.25]:
		rf.add_rotated_box(Vector3(sx, 2.66, 6.92), Vector3(0.06, 0.86, 0.06), Vector3(-0.66, 0.0, 0.0), "rail", rail_mat)

	var built_rf: Dictionary = rf.commit_mesh()
	_roof_mi = MeshInstance3D.new()
	_roof_mi.name = "HardwareRoofAndAwningMesh"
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


func _build_exterior_signage_and_yard_displays() -> void:
	var rust_frame: StandardMaterial3D = BuildingForge.get_matte_mat("#4F3528", 0.94, 0.0)
	var badge_rust: StandardMaterial3D = BuildingForge.get_matte_mat("#8C432B", 0.95, 0.0)
	var band_dark: StandardMaterial3D = BuildingForge.get_matte_mat("#2E343B", 0.95, 0.0)
	var wood_pal: StandardMaterial3D = BuildingForge.get_matte_mat("#755A40", 0.96, 0.0)
	var brick_a: StandardMaterial3D = BuildingForge.get_matte_mat("#9C4735", 0.96, 0.0)
	var brick_b: StandardMaterial3D = BuildingForge.get_matte_mat("#8A3D2D", 0.96, 0.0)
	var block_g: StandardMaterial3D = BuildingForge.get_matte_mat("#7E8388", 0.96, 0.0)
	var cement_m: StandardMaterial3D = BuildingForge.get_matte_mat("#968F82", 0.96, 0.0)
	var tarp_m: StandardMaterial3D = BuildingForge.get_matte_mat("#2F5A80", 0.94, 0.0)
	var tub_m: StandardMaterial3D = BuildingForge.get_matte_mat("#485D53", 0.94, 0.0)
	var bucket_w: StandardMaterial3D = BuildingForge.get_matte_mat("#DFE4E8", 0.95, 0.0)
	var pvc_bl: StandardMaterial3D = BuildingForge.get_matte_mat("#316A94", 0.94, 0.0)

	_banner_face_mat = MeshBuilder.make_unique_material("#EFE1C6", 0.96, 0.0)
	_banner_face_mat.metallic_specular = 0.0
	_flood_cone_mat = MeshBuilder.make_unique_material("#363C42", 0.92, 0.0)
	_flood_cone_mat.metallic_specular = 0.0

	# 1. Biển tôn lớn "VLXD & KIM KHÍ MINH TÂM — SỐ 18" + 3 đèn pha chụp sắt (neo ngoài Z = 6.82)
	var banner := Node3D.new()
	banner.position = Vector3(0.0, 3.74, 6.82)
	banner.rotation.x = 0.08
	_upper_props_node.add_child(banner)
	MeshBuilder.add_box(banner, Vector3(10.80, 1.26, 0.18), Vector3.ZERO, rust_frame, true)
	MeshBuilder.add_box(banner, Vector3(10.56, 1.08, 0.02), Vector3(0.0, 0.0, 0.10), _banner_face_mat, false)
	MeshBuilder.add_box(banner, Vector3(10.56, 0.26, 0.01), Vector3(0.0, -0.40, 0.114), band_dark, false)
	MeshBuilder.add_box(banner, Vector3(1.38, 0.58, 0.01), Vector3(-4.42, 0.13, 0.114), badge_rust, false)
	for lx: float in [-3.40, 0.0, 3.40]:
		MeshBuilder.add_box(banner, Vector3(0.05, 0.05, 0.30), Vector3(lx, 0.68, 0.10), band_dark, false)
		MeshBuilder.add_cylinder(banner, 0.04, 0.13, 0.14, Vector3(lx, 0.68, 0.24), _flood_cone_mat, 10, false)
	_add_label3d(banner, "KHU PHỐ 4\nSỐ 18", Vector3(-4.42, 0.14, 0.125), 34, Color("#FFF4E0"))
	_add_label3d(banner, "VLXD & KIM KHÍ MINH TÂM", Vector3(0.62, 0.14, 0.125), 76, Color("#291E18"))
	_add_label3d(banner, "SẮT THÉP  •  XI MĂNG  •  ĐỒ NGHỀ CƠ KHÍ  •  ỐNG NƯỚC", Vector3(0.0, -0.40, 0.125), 34, Color("#F5D08A"))

	# 2. Cụm hàng sân trước bên trái (Pallet gạch đỏ, gạch block & Xe rùa sắt) — nằm trọn trên sân trước LOT_B1 (Z ∈ [6.75, 8.45])
	var yf := BuildingForge.new()
	var lp := Vector3(-4.95, 0.00, 7.55)
	MeshBuilder.add_box_collider(shell_body, Vector3(1.96, 0.96, 1.68), lp + Vector3(0.10, 0.48, 0.05))
	yf.box_minmax(lp + Vector3(-0.84, 0.00, -0.72), lp + Vector3(0.12, 0.10, 0.10), "wp", wood_pal)
	for lyr: int in range(3):
		var y0: float = 0.10 + float(lyr) * 0.15
		for col: int in range(3):
			var bx: float = -0.72 + float(col) * 0.24
			yf.box_minmax(lp + Vector3(bx, y0, -0.64 + float(lyr) * 0.03), lp + Vector3(bx + 0.19, y0 + 0.14, 0.02 - float(lyr) * 0.03), "ba" if col % 2 == 0 else "bb", brick_a if col % 2 == 0 else brick_b)
	yf.box_minmax(lp + Vector3(-0.80, 0.00, 0.22), lp + Vector3(0.04, 0.08, 0.86), "wp", wood_pal)
	yf.box_minmax(lp + Vector3(-0.74, 0.08, 0.28), lp + Vector3(-0.02, 0.40, 0.80), "blk", block_g)
	# Xe rùa sắt cũ cạnh chồng gạch
	yf.box_minmax(lp + Vector3(0.32, 0.26, -0.18), lp + Vector3(0.90, 0.54, 0.58), "tub", tub_m)
	for hx: float in [0.40, 0.82]:
		yf.box_minmax(lp + Vector3(hx - 0.02, 0.24, 0.00), lp + Vector3(hx + 0.02, 0.28, 0.86), "bd", band_dark)
		yf.box_minmax(lp + Vector3(hx - 0.02, 0.00, 0.52), lp + Vector3(hx + 0.02, 0.24, 0.56), "bd", band_dark)
	MeshBuilder.add_cylinder(self, 0.18, 0.18, 0.08, lp + Vector3(0.61, 0.18, -0.22), band_dark, 12, false, Vector3(0.0, 0.0, PI * 0.5))

	# 3. Cụm hàng sân trước bên phải (Bao xi măng phủ bạt, Thùng sơn 18L & Giá ống PVC/Thép cây)
	var rp := Vector3(3.35, 0.00, 7.45)
	MeshBuilder.add_box_collider(shell_body, Vector3(4.30, 1.25, 1.44), rp + Vector3(0.0, 0.62, 0.0))
	yf.box_minmax(rp + Vector3(-1.95, 0.00, -0.50), rp + Vector3(-0.80, 0.10, 0.40), "wp", wood_pal)
	for idx: int in range(4):
		var cy: float = 0.10 + float(idx) * 0.12
		yf.box_minmax(rp + Vector3(-1.86 + float(idx) * 0.02, cy, -0.42 + float(idx) * 0.02), rp + Vector3(-0.89 - float(idx) * 0.02, cy + 0.115, 0.32 - float(idx) * 0.02), "cm", cement_m)
	yf.box_minmax(rp + Vector3(-1.88, 0.58, -0.40), rp + Vector3(-1.02, 0.63, 0.34), "tarp", tarp_m)
	for bp_off: Array in [[Vector3(-0.22, 0.19, -0.05), badge_rust], [Vector3(0.18, 0.19, -0.10), pvc_bl], [Vector3(0.14, 0.19, 0.26), tarp_m], [Vector3(-0.02, 0.58, -0.06), tub_m]]:
		var bpos: Vector3 = rp + (bp_off[0] as Vector3)
		MeshBuilder.add_cylinder(self, 0.16, 0.145, 0.37, bpos, bucket_w, 10, false)
		MeshBuilder.add_cylinder(self, 0.17, 0.17, 0.03, bpos + Vector3(0.0, 0.19, 0.0), bp_off[1], 10, false)
	yf.box_minmax(rp + Vector3(0.95, 0.00, -0.48), rp + Vector3(2.05, 0.08, 0.28), "bd", band_dark)
	yf.box_minmax(rp + Vector3(0.95, 0.08, -0.48), rp + Vector3(2.05, 1.12, -0.40), "bd", band_dark)
	for px: float in [1.14, 1.32, 1.50]:
		MeshBuilder.add_cylinder(self, 0.045, 0.045, 1.78, rp + Vector3(px, 0.90, -0.22), pvc_bl, 8, false, Vector3(0.16, 0.0, 0.0))
	for rx: float in [1.72, 1.84, 1.94]:
		MeshBuilder.add_cylinder(self, 0.018, 0.018, 1.95, rp + Vector3(rx, 0.96, -0.24), rust_frame, 6, false, Vector3(0.15, 0.0, 0.0))

	var built_yf: Dictionary = yf.commit_mesh()
	var yf_mi := MeshInstance3D.new()
	yf_mi.mesh = built_yf["mesh"]
	yf_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(yf_mi)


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
	if fid == "hw_store_lights":
		_apply_emissive_states()


func _apply_emissive_states() -> void:
	var is_night: bool = (state.lighting_mode == "night_neon")
	var on: bool = state.is_fixture_open("hw_store_lights")

	_bulb_mat.emission_enabled = on
	_bulb_mat.emission = Color("#FFBE63")
	_bulb_mat.emission_energy_multiplier = (0.95 if is_night else 0.35) if on else 0.0

	_banner_face_mat.emission_enabled = on
	_banner_face_mat.emission = Color("#FFD699")
	_banner_face_mat.emission_energy_multiplier = (0.50 if is_night else 0.16) if on else 0.0

	_flood_cone_mat.emission_enabled = on and is_night
	_flood_cone_mat.emission = Color("#FFC46B")
	_flood_cone_mat.emission_energy_multiplier = 0.65 if (on and is_night) else 0.0
