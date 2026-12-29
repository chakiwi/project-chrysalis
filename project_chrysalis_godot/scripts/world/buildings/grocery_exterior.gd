class_name GroceryExterior
extends Node3D

# Vỏ Tiệm Tạp Hóa 10m x 12m dựng mới SẠCH TUYỆT ĐỐI (0% chồng khối / 0% ốp 2 lớp / 0% len hay nẹp thừa)
# Lot pad world y = 0.08 => local y = -0.02..+0.04 là sàn (world 0.06..0.12), tường từ +0.04..3.24, mái từ 3.24..3.44
const FLOOR_BOT_Y: float = -0.02
const FLOOR_Y: float = 0.04
const WALL_TOP_Y: float = 3.24
const ROOF_TOP_Y: float = 3.44
const CUT_Y: float = 0.80
const WALL_T: float = 0.24

var state: GameState
var shell_body: StaticBody3D

var _upper_cutaway_mi: MeshInstance3D
var _roof_mi: MeshInstance3D
var _tube_mat: StandardMaterial3D
var _sign_face_mat: StandardMaterial3D
var _blade_face_mat: StandardMaterial3D
var _flood_cone_mat: StandardMaterial3D


func setup(game_state: GameState) -> void:
	state = game_state
	_build_clean_monolithic_shell()
	_build_storefront_signage_trio()

	state.camera_mode_changed.connect(_on_camera_changed)
	state.lighting_mode_changed.connect(_on_light_changed)
	state.fixture_changed.connect(_on_fixture_changed)
	_on_camera_changed(state.camera_mode)
	_apply_emissive_states()


func _build_clean_monolithic_shell() -> void:
	shell_body = StaticBody3D.new()
	shell_body.name = "GroceryShellBody"
	shell_body.collision_layer = 1
	shell_body.collision_mask = 0
	add_child(shell_body)

	var lf := BuildingForge.new() # Sàn + tường cố định + nửa dưới tường cutaway
	var uf := BuildingForge.new() # Nửa trên tường mặt tiền & tường ngăn (ẩn ở góc 3/4)

	var wall_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#CBBCA8", 0.96, 0.0)
	var floor_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#8F8A82", 0.96, 0.0)
	var ceil_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#D8D1C4", 0.96, 0.0)
	var glass_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#A9C9D6", 0.35, 0.0, "", 0.24)
	var plank_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#785A40", 0.96, 0.0)
	var hood_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#585E66", 0.92, 0.0)

	_tube_mat = MeshBuilder.make_unique_material("#FFF4DC", 0.90, 0.0)
	_tube_mat.metallic_specular = 0.0

	# 1. SÀN NỘI THẤT: nằm hoàn toàn dưới đáy tường (local Y ∈ [-0.02, +0.04] => world y ∈ [0.06, 0.12])
	lf.box_minmax(Vector3(-5.00, FLOOR_BOT_Y, -6.00), Vector3(5.00, FLOOR_Y, 6.00), "floor", floor_mat, shell_body)

	# Dốc bậc thềm ngoài cửa (Z >= 6.00, không chạm chồng tấm sàn)
	var ramp_col := CollisionShape3D.new()
	var ramp_shape := BoxShape3D.new()
	ramp_shape.size = Vector3(3.60, 0.04, 0.68)
	ramp_col.shape = ramp_shape
	ramp_col.position = Vector3(-1.40, 0.006, 6.35)
	ramp_col.rotation.x = 0.056
	shell_body.add_child(ramp_col)
	lf.box_minmax(Vector3(-3.20, 0.00, 6.00), Vector3(0.40, 0.028, 6.68), "floor", floor_mat)

	# 2. TƯỜNG SAU (Back, Z ∈ [-6.00, -5.76], dày 0.24m, chạy hết bề ngang [-5.00, +5.00], bắt đầu từ Y = 0.04)
	# Chừa đúng ô Cửa Sắt Hẻm Sau + khung: X ∈ [-2.18, -1.02], Y ∈ [0.04, 2.24]
	lf.box_minmax(Vector3(-5.00, FLOOR_Y, -6.00), Vector3(-2.18, WALL_TOP_Y, -5.76), "wall", wall_mat, shell_body)
	lf.box_minmax(Vector3(-1.02, FLOOR_Y, -6.00), Vector3(5.00, WALL_TOP_Y, -5.76), "wall", wall_mat, shell_body)
	lf.box_minmax(Vector3(-2.18, 2.24, -6.00), Vector3(-1.02, WALL_TOP_Y, -5.76), "wall", wall_mat, shell_body)
	# Thanh gỗ chèn cửa hậu cách mặt trong tường 0.05m (Z ∈ [-5.71, -5.64])
	lf.box_minmax(Vector3(-2.24, 1.14, -5.71), Vector3(-0.96, 1.24, -5.64), "plank", plank_mat)

	# 3. TƯỜNG TRƯỚC (Front, Z ∈ [+5.76, +6.00], dày 0.24m, chạy hết bề ngang [-5.00, +5.00], chia khối rời 0% chồng)
	# Ô kính trưng bày: X ∈ [-4.10, -1.70], Y ∈ [0.80, 2.24] | Trụ giữa: [-1.70, -1.58] | Ô cửa chính + khung: [-1.58, -0.26], Y ∈ [0.04, 2.24]
	_add_split_wall(Vector3(-5.00, FLOOR_Y, 5.76), Vector3(-4.10, WALL_TOP_Y, 6.00), wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(-0.26, FLOOR_Y, 5.76), Vector3(5.00, WALL_TOP_Y, 6.00), wall_mat, lf, uf, shell_body)
	# Khối dưới cửa sổ kính (Y ∈ [0.04, 0.80], nối khít từ -4.10 đến -1.58)
	lf.box_minmax(Vector3(-4.10, FLOOR_Y, 5.76), Vector3(-1.58, CUT_Y, 6.00), "wall", wall_mat, shell_body)
	# Trụ đặc giữa cửa sổ và cửa chính (Y ∈ [0.80, 2.24])
	uf.box_minmax(Vector3(-1.70, CUT_Y, 5.76), Vector3(-1.58, 2.24, 6.00), "wall", wall_mat, shell_body)
	# Tấm kính trưng bày lọt lòng hoàn toàn trong ô cửa sổ [-4.10, -1.70] x [0.80, 2.24]
	uf.box_minmax(Vector3(-4.10, CUT_Y, 5.86), Vector3(-1.70, 2.24, 5.90), "glass", glass_mat)
	MeshBuilder.add_box_collider(shell_body, Vector3(2.40, 1.44, 0.16), Vector3(-2.90, 1.52, 5.88))
	# Khối trên cửa sổ & cửa chính (Y ∈ [2.24, 3.24], nối khít từ -4.10 đến -0.26)
	uf.box_minmax(Vector3(-4.10, 2.24, 5.76), Vector3(-0.26, WALL_TOP_Y, 6.00), "wall", wall_mat, shell_body)

	# 4. TƯỜNG TRÁI & TƯỜNG PHẢI (dày 0.24m, chạy LỌT LÒNG giữa mép trong tường sau & tường trước: Z ∈ [-5.76, +5.76])
	lf.box_minmax(Vector3(-5.00, FLOOR_Y, -5.76), Vector3(-4.76, WALL_TOP_Y, 5.76), "wall", wall_mat, shell_body)
	lf.box_minmax(Vector3(4.76, FLOOR_Y, -5.76), Vector3(5.00, WALL_TOP_Y, 5.76), "wall", wall_mat, shell_body)

	# 5. TƯỜNG NGĂN PHÒNG KHO (dày 0.24m, Z ∈ [-2.52, -2.28], chạy lọt lòng X ∈ [-4.76, +4.76])
	# Chừa đúng ô Cửa Gỗ Kho Sau + khung: X ∈ [+0.85, +2.05], Y ∈ [0.04, 2.24]
	_add_split_wall(Vector3(-4.76, FLOOR_Y, -2.52), Vector3(0.85, WALL_TOP_Y, -2.28), wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(2.05, FLOOR_Y, -2.52), Vector3(4.76, WALL_TOP_Y, -2.28), wall_mat, lf, uf, shell_body)
	uf.box_minmax(Vector3(0.85, 2.24, -2.52), Vector3(2.05, WALL_TOP_Y, -2.28), "wall", wall_mat, shell_body)

	# 6. HAI MÁNG ĐÈN TUÝP TRẦN (nằm hoàn toàn dưới mặt trần Y = 3.24)
	for tz: float in [1.40, -4.20]:
		uf.box_minmax(Vector3(-0.90, 3.18, tz - 0.11), Vector3(0.90, WALL_TOP_Y, tz + 0.11), "hood", hood_mat)
		MeshBuilder.add_cylinder(self, 0.026, 0.026, 1.66, Vector3(0.0, 3.14, tz), _tube_mat, 10, false, Vector3(0.0, 0.0, PI * 0.5))

	var built_low: Dictionary = lf.commit_mesh()
	var low_mi := MeshInstance3D.new()
	low_mi.name = "GroceryLowerShellMesh"
	low_mi.mesh = built_low["mesh"]
	low_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	shell_body.add_child(low_mi)

	var built_up: Dictionary = uf.commit_mesh()
	_upper_cutaway_mi = MeshInstance3D.new()
	_upper_cutaway_mi.name = "GroceryUpperCutawayMesh"
	_upper_cutaway_mi.mesh = built_up["mesh"]
	_upper_cutaway_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	shell_body.add_child(_upper_cutaway_mi)

	# 7. TRẦN / MÁI NHÀ (nằm hoàn toàn trên đỉnh tường Y ∈ [3.24, 3.44]) + MÁI HIÊN (Z >= 6.02 ngoài mặt tường)
	var rf := BuildingForge.new()
	var awning_a: StandardMaterial3D = BuildingForge.get_matte_mat("#265C4B", 0.96, 0.0)
	var awning_b: StandardMaterial3D = BuildingForge.get_matte_mat("#EAE0CA", 0.96, 0.0)
	rf.box_minmax(Vector3(-5.06, WALL_TOP_Y, -6.06), Vector3(5.06, ROOF_TOP_Y, 6.06), "ceil", ceil_mat)
	for s_i: int in range(10):
		var x0: float = -5.00 + float(s_i) * 1.00
		var smat: StandardMaterial3D = awning_a if (s_i % 2 == 0) else awning_b
		var skey: String = "sa" if (s_i % 2 == 0) else "sb"
		rf.box_minmax(Vector3(x0, 2.98, 6.02), Vector3(x0 + 1.00, 3.05, 6.82), skey, smat)

	var built_rf: Dictionary = rf.commit_mesh()
	_roof_mi = MeshInstance3D.new()
	_roof_mi.name = "GroceryRoofAndAwningMesh"
	_roof_mi.mesh = built_rf["mesh"]
	_roof_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(_roof_mi)


func _add_split_wall(
	min_v: Vector3, max_v: Vector3, wall_mat: StandardMaterial3D,
	lf: BuildingForge, uf: BuildingForge, body: StaticBody3D
) -> void:
	MeshBuilder.add_box_collider(body, max_v - min_v, (min_v + max_v) * 0.5)
	lf.box_minmax(Vector3(min_v.x, min_v.y, min_v.z), Vector3(max_v.x, CUT_Y, max_v.z), "wall", wall_mat)
	uf.box_minmax(Vector3(min_v.x, CUT_Y, min_v.z), Vector3(max_v.x, max_v.y, max_v.z), "wall", wall_mat)


func _build_storefront_signage_trio() -> void:
	# Toàn bộ khung & biển hiệu neo từ Z >= 6.02 hướng ra ngoài, không chạm tường/trần
	var sf := BuildingForge.new()
	var steel_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#383E45", 0.90, 0.0)
	var red_frame: StandardMaterial3D = BuildingForge.get_matte_mat("#8C3327", 0.94, 0.0)
	var badge_red: StandardMaterial3D = BuildingForge.get_matte_mat("#B93C2B", 0.96, 0.0)
	var band_teal: StandardMaterial3D = BuildingForge.get_matte_mat("#1F5C48", 0.96, 0.0)
	var gold_frame: StandardMaterial3D = BuildingForge.get_matte_mat("#B88935", 0.94, 0.0)

	_sign_face_mat = MeshBuilder.make_unique_material("#F6EBD2", 0.96, 0.0)
	_sign_face_mat.metallic_specular = 0.0
	_blade_face_mat = MeshBuilder.make_unique_material("#1E5945", 0.96, 0.0)
	_blade_face_mat.metallic_specular = 0.0
	_flood_cone_mat = MeshBuilder.make_unique_material("#343A40", 0.92, 0.0)
	_flood_cone_mat.metallic_specular = 0.0

	for px: float in [-4.88, 4.88]:
		sf.box_minmax(Vector3(px - 0.08, 0.00, 6.02), Vector3(px + 0.08, 3.68, 6.18), "steel", steel_mat)
	for bx: float in [-4.20, -1.40, 1.40, 4.20]:
		sf.box_minmax(Vector3(bx - 0.05, 3.30, 6.18), Vector3(bx + 0.05, 3.40, 6.72), "steel", steel_mat)

	var main_sign := Node3D.new()
	main_sign.position = Vector3(0.0, 3.38, 6.84)
	main_sign.rotation.x = 0.10
	add_child(main_sign)
	MeshBuilder.add_box(main_sign, Vector3(8.60, 1.16, 0.22), Vector3.ZERO, red_frame, true)
	MeshBuilder.add_box(main_sign, Vector3(8.36, 0.98, 0.02), Vector3(0.0, 0.0, 0.122), _sign_face_mat, false)
	MeshBuilder.add_box(main_sign, Vector3(8.36, 0.24, 0.01), Vector3(0.0, -0.37, 0.138), band_teal, false)
	MeshBuilder.add_box(main_sign, Vector3(1.25, 0.56, 0.01), Vector3(-3.42, 0.12, 0.138), badge_red, false)

	for lx: float in [-2.80, 0.0, 2.80]:
		MeshBuilder.add_box(main_sign, Vector3(0.05, 0.05, 0.30), Vector3(lx, 0.64, 0.10), steel_mat, false)
		MeshBuilder.add_cylinder(main_sign, 0.04, 0.12, 0.14, Vector3(lx, 0.64, 0.25), _flood_cone_mat, 10, false)

	_add_label3d(main_sign, "KHU PHỐ 4\nSỐ 14", Vector3(-3.42, 0.13, 0.15), 34, Color("#FFF5E0"))
	_add_label3d(main_sign, "TẠP HÓA BẠCH DƯƠNG", Vector3(0.58, 0.13, 0.15), 76, Color("#1B2421"))
	_add_label3d(main_sign, "THỰC PHẨM KHÔ  •  NƯỚC GIẢI KHÁT  •  VẬT TƯ ĐỜI SỐNG", Vector3(0.0, -0.37, 0.15), 34, Color("#FFE59E"))

	sf.box_minmax(Vector3(-5.25, 2.34, 6.09), Vector3(-4.97, 2.42, 6.17), "steel", steel_mat)
	sf.box_minmax(Vector3(-5.39, 1.99, 6.16), Vector3(-5.25, 2.77, 6.94), "gold", gold_frame)
	MeshBuilder.add_box(self, Vector3(0.012, 0.70, 0.70), Vector3(-5.402, 2.38, 6.55), _blade_face_mat, false)
	MeshBuilder.add_box(self, Vector3(0.012, 0.70, 0.70), Vector3(-5.238, 2.38, 6.55), _blade_face_mat, false)
	_add_label3d(self, "TẠP HÓA\nSỐ 14\nBẠCH DƯƠNG", Vector3(-5.414, 2.38, 6.55), 32, Color("#FFE49C"), -PI * 0.5)
	_add_label3d(self, "TẠP HÓA\nSỐ 14\nBẠCH DƯƠNG", Vector3(-5.226, 2.38, 6.55), 32, Color("#FFE49C"), PI * 0.5)

	var aframe := StaticBody3D.new()
	aframe.position = Vector3(0.95, 0.0, 6.95)
	aframe.rotation.y = -0.22
	aframe.collision_layer = 1
	aframe.collision_mask = 0
	add_child(aframe)
	MeshBuilder.add_box_collider(aframe, Vector3(0.76, 1.12, 0.44), Vector3(0.0, 0.56, 0.0))
	MeshBuilder.add_box(aframe, Vector3(0.78, 0.10, 0.46), Vector3(0.0, 0.05, 0.0), steel_mat, false)
	MeshBuilder.add_box(aframe, Vector3(0.72, 1.02, 0.14), Vector3(0.0, 0.61, 0.0), red_frame, true)
	MeshBuilder.add_box(aframe, Vector3(0.64, 0.88, 0.016), Vector3(0.0, 0.63, 0.082), _blade_face_mat, false)
	_add_label3d(aframe, "TẠP HÓA\nSỐ 14\nBẠCH DƯƠNG", Vector3(0.0, 0.64, 0.095), 36, Color("#FFE49C"))

	var built_sf: Dictionary = sf.commit_mesh()
	var sf_mi := MeshInstance3D.new()
	sf_mi.mesh = built_sf["mesh"]
	sf_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(sf_mi)


func _add_label3d(parent: Node3D, txt: String, pos: Vector3, fsize: int, col: Color, rot_y: float = 0.0) -> void:
	var lbl := Label3D.new()
	lbl.text = txt
	lbl.position = pos
	lbl.rotation.y = rot_y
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
	if _roof_mi != null:
		_roof_mi.visible = is_fps


func _on_light_changed(_mode: String) -> void:
	_apply_emissive_states()


func _on_fixture_changed(fid: String, _is_open: bool) -> void:
	if fid == "store_lights":
		_apply_emissive_states()


func _apply_emissive_states() -> void:
	var is_night: bool = (state.lighting_mode == "night_neon")
	var power_on: bool = state.is_fixture_open("store_lights")

	_tube_mat.emission_enabled = power_on
	_tube_mat.emission = Color("#FFBF5E") if is_night else Color("#FFF2D4")
	_tube_mat.emission_energy_multiplier = (0.85 if is_night else 0.35) if power_on else 0.0

	var sign_e: float = (0.55 if is_night else 0.18) if power_on else 0.0
	for smat: StandardMaterial3D in [_sign_face_mat, _blade_face_mat]:
		smat.emission_enabled = power_on
		smat.emission = Color("#FFE2A8")
		smat.emission_energy_multiplier = sign_e

	_flood_cone_mat.emission_enabled = power_on and is_night
	_flood_cone_mat.emission = Color("#FFD485")
	_flood_cone_mat.emission_energy_multiplier = 0.55 if (power_on and is_night) else 0.0
