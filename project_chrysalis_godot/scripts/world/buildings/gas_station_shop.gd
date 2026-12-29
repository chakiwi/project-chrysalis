class_name GasStationShop
extends Node3D

# Nhà Điều Hành & Cửa Hàng Tiện Ích 24H Phía Sau Trạm Xăng (X ∈ [-5.80, 5.80], Z ∈ [-9.10, -0.50])
# Tường đặc 1 lớp 0.24m, khung kính 0.28m (±0.02m chống Z-fighting), sàn y = 0.12 (chôn 0.06) + 53 Slot 3D trực tiếp
const FLOOR_BOT_Y: float = -0.02
const FLOOR_Y: float = 0.04
const WALL_TOP_Y: float = 3.24
const ROOF_TOP_Y: float = 3.44
const CUT_Y: float = 0.76

var state: GameState
var shell_body: StaticBody3D
var fridge_a_slots: SlotItemVisuals.DirectSlotGroup
var fridge_b_slots: SlotItemVisuals.DirectSlotGroup
var vending_slots: SlotItemVisuals.DirectSlotGroup
var drawer_slots_specs: Array = []

var _upper_cutaway_mi: MeshInstance3D
var _upper_tubes_node: Node3D
var _roof_mi: MeshInstance3D
var _tube_mat: StandardMaterial3D


func setup(game_state: GameState) -> void:
	state = game_state
	_seed_gas_station_3d_slots()
	_build_shop_monolithic_shell()
	_build_shelves_fridges_and_vending()
	_build_cashier_counter_and_office()

	state.camera_mode_changed.connect(_on_camera_changed)
	state.lighting_mode_changed.connect(_on_light_changed)
	state.fixture_changed.connect(_on_fixture_changed)
	_on_camera_changed(state.camera_mode)
	_apply_tube_emission()


func _seed_gas_station_3d_slots() -> void:
	var seeded: Array = [
		["gs_uc_0", "duct_tape_roll", "gs_under_slot_0"],
		["gs_uc_1", "painkiller_box", "gs_under_slot_1"],
		["gs_uc_2", "aa_battery_pack", "gs_under_slot_2"],
		["gs_cd_0", "aa_battery_pack", "gs_drawer_slot_0"],
		["gs_cd_1", "clue_water_k09", "gs_drawer_slot_1"],
		# Kệ đôi giữa cửa hàng & Kệ tường Tây
		["gs_sc1", "noodle_pack_beef", "gs_shelf_c1_t1_s0"],
		["gs_sc2", "dry_biscuits", "gs_shelf_c1_t1_s2"],
		["gs_sc3", "canned_beans", "gs_shelf_c1_t2_s1"],
		["gs_sc4", "canned_meat", "gs_shelf_c2_t1_s1"],
		["gs_sc5", "condensed_milk", "gs_shelf_c2_t2_s0"],
		["gs_sc6", "surgical_mask_box", "gs_shelf_c2_t2_s2"],
		["gs_sw1", "dry_biscuits", "gs_shelf_west_t1_s0"],
		["gs_sw2", "noodle_pack_beef", "gs_shelf_west_t2_s1"],
		["gs_sw3", "gauze_roll", "gs_shelf_west_t2_s2"],
		# 2 Tủ mát nước giải khát & tăng lực
		["gs_fa1", "water_bottle_pure", "gs_fridge_a_t1_s0"],
		["gs_fa2", "water_bottle_pure", "gs_fridge_a_t1_s2"],
		["gs_fa3", "soda_can_red", "gs_fridge_a_t2_s1"],
		["gs_fa4", "condensed_milk", "gs_fridge_a_t3_s0"],
		["gs_fb1", "electrolyte_bottle", "gs_fridge_b_t1_s1"],
		["gs_fb2", "soda_can_red", "gs_fridge_b_t2_s0"],
		["gs_fb3", "soda_can_red", "gs_fridge_b_t2_s2"],
		["gs_fb4", "electrolyte_bottle", "gs_fridge_b_t3_s1"],
		# Máy bán nước tự động 24H ngoài hiên
		["gs_vm1", "soda_can_red", "gs_vending_t1_s0"],
		["gs_vm2", "water_bottle_pure", "gs_vending_t1_s1"],
		["gs_vm3", "electrolyte_bottle", "gs_vending_t2_s1"],
		["gs_vm4", "soda_can_red", "gs_vending_t2_s2"],
		# Kệ sắt kho sau
		["gs_br1", "duct_tape_roll", "gs_back_rack_t1_s0"],
		["gs_br2", "wire_coil_roll", "gs_back_rack_t1_s2"],
		["gs_br3", "claw_hammer", "gs_back_rack_t2_s1"],
		["gs_br4", "backup_flashlight", "gs_back_rack_t2_s2"],
	]
	for entry: Array in seeded:
		state.seed_slot_item(str(entry[0]), str(entry[1]), str(entry[2]))


func _build_tier_slots(prefix: String, label_prefix: String, tier_ys: Array, x_spread: float, z_off: float) -> Array:
	var pos_names: Array = ["Trái", "Giữa", "Phải"]
	var xs: Array = [-x_spread, 0.0, x_spread]
	var out: Array = []
	for t_i: int in range(tier_ys.size()):
		var ty: float = float(tier_ys[t_i])
		for s_i: int in range(3):
			out.append({
				"slot_id": "%s_t%d_s%d" % [prefix, t_i + 1, s_i],
				"label": "%s • Tầng %d (%s)" % [label_prefix, t_i + 1, str(pos_names[s_i])],
				"local_pos": Vector3(float(xs[s_i]), ty, z_off),
			})
	return out


func _build_shop_monolithic_shell() -> void:
	shell_body = StaticBody3D.new()
	shell_body.name = "GasShopShellBody"
	shell_body.collision_layer = 1
	shell_body.collision_mask = 0
	add_child(shell_body)

	var lf := BuildingForge.new()
	var uf := BuildingForge.new()

	var wall_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#CDD3D8", 0.96, 0.0)
	var blue_wall: StandardMaterial3D = BuildingForge.get_matte_mat("#244E7C", 0.95, 0.0)
	var orange_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#C26328", 0.95, 0.0)
	var floor_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#A4ABB2", 0.96, 0.0)
	var ceil_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#D6DCE0", 0.96, 0.0)
	var frame_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#454E57", 0.90, 0.0)
	var glass_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#B0D0DE", 0.30, 0.0, "", 0.26)
	var plank_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#75583E", 0.96, 0.0)

	_tube_mat = MeshBuilder.make_unique_material("#FFF4DC", 0.92, 0.0)
	_tube_mat.metallic_specular = 0.0

	# 1. SÀN NHÀ ĐIỀU HÀNH (local -0.02..+0.04 => world y = 0.06..0.12) + Dốc bậc thềm cửa (Z ∈ [-0.50, +0.26])
	lf.box_minmax(Vector3(-5.80, FLOOR_BOT_Y, -9.10), Vector3(5.80, FLOOR_Y, -0.50), "floor", floor_mat, shell_body)
	var ramp_col := CollisionShape3D.new()
	var ramp_shape := BoxShape3D.new()
	ramp_shape.size = Vector3(4.20, 0.04, 0.76)
	ramp_col.shape = ramp_shape
	ramp_col.position = Vector3(0.40, 0.008, -0.12)
	ramp_col.rotation.x = 0.052
	shell_body.add_child(ramp_col)
	lf.box_minmax(Vector3(-1.70, 0.00, -0.50), Vector3(2.50, 0.032, 0.26), "floor", floor_mat)

	# 2. TƯỜNG HẬU (Z ∈ [-9.10, -8.86], dày 0.24m, chạy hết [-5.80, +5.80], chừa cửa thoát hiểm [-2.78, -1.62])
	lf.box_minmax(Vector3(-5.80, FLOOR_Y, -9.10), Vector3(-2.78, WALL_TOP_Y, -8.86), "wall", wall_mat, shell_body)
	lf.box_minmax(Vector3(-1.62, FLOOR_Y, -9.10), Vector3(5.80, WALL_TOP_Y, -8.86), "wall", wall_mat, shell_body)
	lf.box_minmax(Vector3(-2.78, 2.24, -9.10), Vector3(-1.62, WALL_TOP_Y, -8.86), "wall", wall_mat, shell_body)
	lf.box_minmax(Vector3(-2.84, 1.14, -8.81), Vector3(-1.56, 1.23, -8.74), "plank", plank_mat)

	# 3. TƯỜNG MẶT TIỀN NHÀ ĐIỀU HÀNH (Z ∈ [-0.74, -0.50], dày 0.24m, chia khối 0% chồng)
	# Trụ trái [-5.80, -4.72] | Kính trái [-4.72, -1.16] | Trụ [-1.16, -0.66] | Cửa chính [-0.66, 0.66] | Trụ [0.66, 0.82] | Kính phải [0.82, 2.82] | Tường phải [2.82, 5.80]
	_add_split_wall(Vector3(-5.80, FLOOR_Y, -0.74), Vector3(-4.72, WALL_TOP_Y, -0.50), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(-1.16, FLOOR_Y, -0.74), Vector3(-0.66, 2.24, -0.50), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(0.66, FLOOR_Y, -0.74), Vector3(0.82, 2.24, -0.50), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(2.82, FLOOR_Y, -0.74), Vector3(5.80, WALL_TOP_Y, -0.50), "wall", wall_mat, lf, uf, shell_body)

	lf.box_minmax(Vector3(-4.72, FLOOR_Y, -0.74), Vector3(-1.16, CUT_Y, -0.50), "bwall", blue_wall, shell_body)
	lf.box_minmax(Vector3(0.82, FLOOR_Y, -0.74), Vector3(2.82, CUT_Y, -0.50), "bwall", blue_wall, shell_body)
	uf.box_minmax(Vector3(-4.72, 2.24, -0.74), Vector3(2.82, WALL_TOP_Y, -0.50), "bwall", blue_wall, shell_body)

	# Khung kính dày 0.28m (Z ∈ [-0.76, -0.48], nhô đều ±0.02m hai mặt chống Z-fighting)
	_add_window_frame(uf, shell_body, -4.72, -1.16, CUT_Y, 2.24, 2, frame_mat, glass_mat)
	_add_window_frame(uf, shell_body, 0.82, 2.82, CUT_Y, 2.24, 1, frame_mat, glass_mat)

	# 4. TƯỜNG TRÁI & TƯỜNG PHẢI (dày 0.24m, chạy LỌT LÒNG Z ∈ [-8.86, -0.74])
	lf.box_minmax(Vector3(-5.80, FLOOR_Y, -8.86), Vector3(-5.56, WALL_TOP_Y, -0.74), "wall", wall_mat, shell_body)
	lf.box_minmax(Vector3(5.56, FLOOR_Y, -8.86), Vector3(5.80, WALL_TOP_Y, -0.74), "wall", wall_mat, shell_body)

	# 5. TƯỜNG NGĂN PHÒNG TRỰC & KHO (Z ∈ [-6.12, -5.88], dày 0.24m, lọt lòng [-5.56, +5.56], chừa cửa [1.62, 2.78])
	_add_split_wall(Vector3(-5.56, FLOOR_Y, -6.12), Vector3(1.62, WALL_TOP_Y, -5.88), "wall", wall_mat, lf, uf, shell_body)
	_add_split_wall(Vector3(2.78, FLOOR_Y, -6.12), Vector3(5.56, WALL_TOP_Y, -5.88), "wall", wall_mat, lf, uf, shell_body)
	uf.box_minmax(Vector3(1.62, 2.24, -6.12), Vector3(2.78, WALL_TOP_Y, -5.88), "wall", wall_mat, shell_body)

	# 6. BA MÁNG ĐÈN TRẦN NHÀ ĐIỀU HÀNH (dưới Y = 3.24)
	_upper_tubes_node = Node3D.new()
	add_child(_upper_tubes_node)
	for tp: Vector2 in [Vector2(-2.60, -3.20), Vector2(2.60, -3.20), Vector2(0.0, -7.50)]:
		uf.box_minmax(Vector3(tp.x - 0.80, 3.19, tp.y - 0.12), Vector3(tp.x + 0.80, WALL_TOP_Y, tp.y + 0.12), "frm", frame_mat)
		MeshBuilder.add_box(_upper_tubes_node, Vector3(1.48, 0.018, 0.16), Vector3(tp.x, 3.18, tp.y), _tube_mat, false)

	var built_low: Dictionary = lf.commit_mesh()
	var low_mi := MeshInstance3D.new()
	low_mi.mesh = built_low["mesh"]
	low_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	shell_body.add_child(low_mi)

	var built_up: Dictionary = uf.commit_mesh()
	_upper_cutaway_mi = MeshInstance3D.new()
	_upper_cutaway_mi.mesh = built_up["mesh"]
	_upper_cutaway_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	shell_body.add_child(_upper_cutaway_mi)

	# 7. TRẦN / MÁI NHÀ ĐIỀU HÀNH (Y ∈ [3.24, 3.44]) + DIỀM HIÊN XANH-CAM (neo ngoài Z >= -0.49)
	var rf := BuildingForge.new()
	rf.box_minmax(Vector3(-5.86, WALL_TOP_Y, -9.16), Vector3(5.86, ROOF_TOP_Y, -0.44), "ceil", ceil_mat)
	rf.box_minmax(Vector3(-5.88, 3.04, -0.49), Vector3(5.88, 3.36, 0.34), "bwall", blue_wall)
	rf.box_minmax(Vector3(-5.90, 2.96, 0.35), Vector3(5.90, 3.06, 0.41), "org", orange_mat)
	var built_rf: Dictionary = rf.commit_mesh()
	_roof_mi = MeshInstance3D.new()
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


func _add_window_frame(
	uf: BuildingForge, body: StaticBody3D, x0: float, x1: float, y0: float, y1: float,
	mullions: int, frame_mat: StandardMaterial3D, glass_mat: StandardMaterial3D
) -> void:
	var zf0: float = -0.76
	var zf1: float = -0.48
	var fw: float = 0.05
	MeshBuilder.add_box_collider(body, Vector3(x1 - x0, y1 - y0, 0.16), Vector3((x0 + x1) * 0.5, (y0 + y1) * 0.5, -0.62))
	uf.box_minmax(Vector3(x0, y0, zf0), Vector3(x1, y0 + fw, zf1), "frm", frame_mat)
	uf.box_minmax(Vector3(x0, y1 - fw, zf0), Vector3(x1, y1, zf1), "frm", frame_mat)
	uf.box_minmax(Vector3(x0, y0 + fw, zf0), Vector3(x0 + fw, y1 - fw, zf1), "frm", frame_mat)
	uf.box_minmax(Vector3(x1 - fw, y0 + fw, zf0), Vector3(x1, y1 - fw, zf1), "frm", frame_mat)
	var panes: int = mullions + 1
	var step: float = ((x1 - fw) - (x0 + fw)) / float(panes)
	for i: int in range(panes):
		var px0: float = (x0 + fw) + float(i) * step + (fw * 0.5 if i > 0 else 0.0)
		var px1: float = (x0 + fw) + float(i + 1) * step - (fw * 0.5 if i < mullions else 0.0)
		uf.box_minmax(Vector3(px0, y0 + fw, -0.64), Vector3(px1, y1 - fw, -0.60), "gl", glass_mat)
		if i < mullions:
			var mx: float = (x0 + fw) + float(i + 1) * step
			uf.box_minmax(Vector3(mx - fw * 0.5, y0 + fw, zf0), Vector3(mx + fw * 0.5, y1 - fw, zf1), "frm", frame_mat)


func _build_shelves_fridges_and_vending() -> void:
	var sgl_blue: ArrayMesh = _make_shelf_mesh(false, "#244E7C")
	var dbl_org: ArrayMesh = _make_shelf_mesh(true, "#C26328")
	var iron_rack: ArrayMesh = _make_shelf_mesh(false, "#4C545C")

	var sc: StaticBody3D = RetailProps.spawn_prop(self, dbl_org, Vector3(0.45, FLOOR_Y, -3.45), 0.0, Vector3(1.68, 1.78, 0.72), Vector3(0.0, 0.89, 0.0), false)
	var sc_slots: Array = _build_tier_slots("gs_shelf_c1", "Kệ Giữa (Trước)", [0.38, 0.90], 0.48, 0.18)
	sc_slots.append_array(_build_tier_slots("gs_shelf_c2", "Kệ Giữa (Sau)", [0.38, 0.90], 0.48, -0.18))
	_attach_slots(sc, sc_slots, true)

	var sw: StaticBody3D = RetailProps.spawn_prop(self, sgl_blue, Vector3(-5.18, FLOOR_Y, -4.35), PI * 0.5, Vector3(1.68, 1.78, 0.52), Vector3(0.0, 0.89, 0.0), false)
	_attach_slots(sw, _build_tier_slots("gs_shelf_west", "Kệ Tường Tây", [0.38, 0.90], 0.48, 0.10), true)

	var br: StaticBody3D = RetailProps.spawn_prop(self, iron_rack, Vector3(-3.85, FLOOR_Y, -8.25), 0.0, Vector3(1.68, 1.78, 0.52), Vector3(0.0, 0.89, 0.0), false)
	_attach_slots(br, _build_tier_slots("gs_back_rack", "Kệ Kho Trạm Xăng", [0.38, 0.90], 0.48, 0.10), true)

	fridge_a_slots = _spawn_fridge_body(Vector3(5.14, FLOOR_Y, -2.35), -PI * 0.5, "#245488", "gs_fridge_a", "Tủ Mát #1", 1.24)
	fridge_b_slots = _spawn_fridge_body(Vector3(5.14, FLOOR_Y, -4.15), -PI * 0.5, "#B85A26", "gs_fridge_b", "Tủ Mát #2", 1.24)
	vending_slots = _spawn_fridge_body(Vector3(4.35, 0.00, -0.06), 0.0, "#1D4E7A", "gs_vending", "Máy Bán Nước 24H", 1.12, "gs_vending_01")


func _make_shelf_mesh(double_sided: bool, strip_hex: String) -> ArrayMesh:
	var f := BuildingForge.new()
	var hw: float = 0.84
	var hd: float = 0.36 if double_sided else 0.26
	var post_m: StandardMaterial3D = BuildingForge.get_matte_mat("#4D555E", 0.90, 0.0)
	var deck_m: StandardMaterial3D = BuildingForge.get_matte_mat("#DFE3E6", 0.95, 0.0)
	var strip_m: StandardMaterial3D = BuildingForge.get_matte_mat(strip_hex, 0.95, 0.0)
	for c: Vector2 in [Vector2(-hw + 0.04, -hd + 0.04), Vector2(hw - 0.04, -hd + 0.04), Vector2(-hw + 0.04, hd - 0.04), Vector2(hw - 0.04, hd - 0.04)]:
		f.box_minmax(Vector3(c.x - 0.026, 0.00, c.y - 0.026), Vector3(c.x + 0.026, 1.76, c.y + 0.026), "p", post_m)
	if not double_sided:
		f.box_minmax(Vector3(-hw + 0.066, 0.16, -hd + 0.015), Vector3(hw - 0.066, 1.70, -hd + 0.045), "d", deck_m)
	for ty: float in [0.36, 0.88, 1.40]:
		f.box_minmax(Vector3(-hw + 0.066, ty - 0.016, -hd + 0.045), Vector3(hw - 0.066, ty + 0.016, hd - 0.016), "d", deck_m)
		f.box_minmax(Vector3(-hw + 0.066, ty - 0.02, hd - 0.016), Vector3(hw - 0.066, ty + 0.016, hd - 0.004), "s", strip_m)
		if double_sided:
			f.box_minmax(Vector3(-hw + 0.066, ty - 0.02, -hd + 0.004), Vector3(hw - 0.066, ty + 0.016, -hd + 0.016), "s", strip_m)
	var built: Dictionary = f.commit_mesh()
	return built["mesh"]


func _spawn_fridge_body(
	pos: Vector3, rot_y: float, hdr_hex: String, slot_prefix: String,
	label_prefix: String, w: float, fixture_key: String = ""
) -> SlotItemVisuals.DirectSlotGroup:
	var fkey: String = slot_prefix if fixture_key == "" else fixture_key
	var f := BuildingForge.new()
	var hw: float = w * 0.5
	var h: float = 1.96
	var hd: float = 0.33
	var body_m: StandardMaterial3D = BuildingForge.get_matte_mat("#39424B", 0.92, 0.0)
	var in_m: StandardMaterial3D = BuildingForge.get_matte_mat("#E4ECF0", 0.95, 0.0)
	var sh_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B5C0C8", 0.90, 0.0)
	var hdr_m: StandardMaterial3D = BuildingForge.get_matte_mat(hdr_hex, 0.94, 0.0, "", 1.0, hdr_hex, 0.42)

	f.box_minmax(Vector3(-hw, 0.00, -hd), Vector3(hw, 0.38, hd), "b", body_m)
	f.box_minmax(Vector3(-hw, h - 0.26, -hd), Vector3(hw, h, hd + 0.02), "b", body_m)
	f.box_minmax(Vector3(-hw, 0.38, -hd), Vector3(-hw + 0.07, h - 0.26, hd), "b", body_m)
	f.box_minmax(Vector3(hw - 0.07, 0.38, -hd), Vector3(hw, h - 0.26, hd), "b", body_m)
	f.box_minmax(Vector3(-hw + 0.07, 0.38, -hd), Vector3(hw - 0.07, h - 0.26, -hd + 0.07), "in", in_m)
	f.box_minmax(Vector3(-hw + 0.05, h - 0.22, hd + 0.02), Vector3(hw - 0.05, h - 0.04, hd + 0.032), "h", hdr_m)
	for ty: float in [0.46, 0.94, 1.40]:
		f.box_minmax(Vector3(-hw + 0.072, ty - 0.011, -hd + 0.072), Vector3(hw - 0.072, ty + 0.011, hd - 0.06), "s", sh_m)

	var built: Dictionary = f.commit_mesh()
	var root := StaticBody3D.new()
	root.position = pos
	root.rotation.y = rot_y
	root.collision_layer = 1
	root.collision_mask = 0
	MeshBuilder.add_box_collider(root, Vector3(w, 0.40, 0.66), Vector3(0.0, 0.20, 0.0))
	MeshBuilder.add_box_collider(root, Vector3(w, h, 0.12), Vector3(0.0, h * 0.5, -hd + 0.06))
	MeshBuilder.add_box_collider(root, Vector3(0.09, h, 0.66), Vector3(-hw + 0.045, h * 0.5, 0.0))
	MeshBuilder.add_box_collider(root, Vector3(0.09, h, 0.66), Vector3(hw - 0.045, h * 0.5, 0.0))
	var mi := MeshInstance3D.new()
	mi.mesh = built["mesh"]
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(mi)
	add_child(root)

	var tiers: Array = [0.48, 0.96] if fkey == "gs_vending_01" else [0.48, 0.96, 1.42]
	return _attach_slots(root, _build_tier_slots(slot_prefix, label_prefix, tiers, hw * 0.56, 0.04), state.is_fixture_open(fkey))


func _build_cashier_counter_and_office() -> void:
	# Quầy Thu Ngân [-2.75, FLOOR_Y, -2.15] + Bàn Trực Kho Sau [0.35, FLOOR_Y, -8.15] + 2 Phuy Nhớt + 2 Áp Phích
	var f := BuildingForge.new()
	var w_top: StandardMaterial3D = BuildingForge.get_matte_mat("#68503D", 0.96, 0.0)
	var w_body: StandardMaterial3D = BuildingForge.get_matte_mat("#7A5E47", 0.96, 0.0)
	var w_dark: StandardMaterial3D = BuildingForge.get_matte_mat("#543F2F", 0.96, 0.0)
	var reg_m: StandardMaterial3D = BuildingForge.get_matte_mat("#CFC7B6", 0.94, 0.0)

	f.box_minmax(Vector3(-0.92, 0.92, -0.40), Vector3(0.92, 0.97, 0.40), "wt", w_top)
	f.box_minmax(Vector3(-0.88, 0.00, -0.37), Vector3(-0.80, 0.92, 0.37), "wb", w_body)
	f.box_minmax(Vector3(0.80, 0.00, -0.37), Vector3(0.88, 0.92, 0.37), "wb", w_body)
	f.box_minmax(Vector3(-0.80, 0.00, 0.30), Vector3(0.80, 0.92, 0.37), "wb", w_body)
	f.box_minmax(Vector3(-0.80, 0.00, -0.36), Vector3(0.80, 0.15, 0.30), "wd", w_dark)
	f.box_minmax(Vector3(-0.04, 0.15, -0.36), Vector3(0.04, 0.92, 0.30), "wd", w_dark)
	f.box_minmax(Vector3(-0.80, 0.60, -0.36), Vector3(-0.04, 0.64, 0.30), "wd", w_dark)
	f.box_minmax(Vector3(0.04, 0.60, -0.36), Vector3(0.80, 0.64, 0.30), "wd", w_dark)
	f.box_minmax(Vector3(0.24, 0.97, -0.10), Vector3(0.64, 1.18, 0.22), "reg", reg_m)

	var built_c: Dictionary = f.commit_mesh()
	var c_body := StaticBody3D.new()
	c_body.position = Vector3(-2.75, FLOOR_Y, -2.15)
	c_body.collision_layer = 1
	c_body.collision_mask = 0
	MeshBuilder.add_box_collider(c_body, Vector3(1.84, 0.10, 0.80), Vector3(0.0, 0.92, 0.0))
	MeshBuilder.add_box_collider(c_body, Vector3(1.76, 0.92, 0.14), Vector3(0.0, 0.46, 0.32))
	MeshBuilder.add_box_collider(c_body, Vector3(0.10, 0.92, 0.74), Vector3(-0.84, 0.46, 0.0))
	MeshBuilder.add_box_collider(c_body, Vector3(0.10, 0.92, 0.74), Vector3(0.84, 0.46, 0.0))
	var cmi := MeshInstance3D.new()
	cmi.mesh = built_c["mesh"]
	cmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	c_body.add_child(cmi)
	add_child(c_body)

	_attach_slots(c_body, [
		{"slot_id": "gs_under_slot_0", "label": "Hộc Gầm Quầy Trạm Xăng (Trái)", "local_pos": Vector3(-0.54, 0.16, -0.14)},
		{"slot_id": "gs_under_slot_1", "label": "Hộc Gầm Quầy Trạm Xăng (Giữa)", "local_pos": Vector3(-0.24, 0.16, -0.14)},
		{"slot_id": "gs_under_slot_2", "label": "Hộc Gầm Quầy Trạm Xăng (Phải)", "local_pos": Vector3(0.42, 0.16, -0.14)},
	], true)
	drawer_slots_specs = [
		{"slot_id": "gs_drawer_slot_0", "label": "Ngăn Kéo Thu Ngân (Trái)", "local_pos": Vector3(-0.16, -0.06, -0.12)},
		{"slot_id": "gs_drawer_slot_1", "label": "Ngăn Kéo Thu Ngân (Phải)", "local_pos": Vector3(0.16, -0.06, -0.12)},
	]

	var of := BuildingForge.new()
	var ob := StaticBody3D.new()
	ob.collision_layer = 1
	ob.collision_mask = 0
	add_child(ob)
	var dp := Vector3(0.35, FLOOR_Y, -8.15)
	of.box_minmax(dp + Vector3(-0.85, 0.76, -0.42), dp + Vector3(0.85, 0.81, 0.42), "wt", w_top, ob)
	for leg: Vector2 in [Vector2(-0.75, -0.34), Vector2(0.75, -0.34), Vector2(-0.75, 0.34), Vector2(0.75, 0.34)]:
		of.box_minmax(dp + Vector3(leg.x - 0.035, 0.00, leg.y - 0.035), dp + Vector3(leg.x + 0.035, 0.76, leg.y + 0.035), "wd", w_dark)
	# 2 Áp phích nội quy PCCC & Cà phê 24H cách tường 0.016m
	var p_bg: StandardMaterial3D = BuildingForge.get_matte_mat("#EFEAE0", 0.96, 0.0)
	var p_red: StandardMaterial3D = BuildingForge.get_matte_mat("#A83D32", 0.95, 0.0)
	var p_blu: StandardMaterial3D = BuildingForge.get_matte_mat("#244E7C", 0.95, 0.0)
	of.box_minmax(Vector3(-5.544, 1.25, -3.10), Vector3(-5.534, 2.25, -2.36), "p", p_bg)
	of.box_minmax(Vector3(-5.534, 2.02, -3.06), Vector3(-5.528, 2.21, -2.40), "r", p_red)
	of.box_minmax(Vector3(-0.85, 1.25, -5.864), Vector3(-0.11, 2.25, -5.854), "p", p_bg)
	of.box_minmax(Vector3(-0.81, 2.02, -5.854), Vector3(-0.15, 2.21, -5.848), "b", p_blu)
	var built_o: Dictionary = of.commit_mesh()
	var omi := MeshInstance3D.new()
	omi.mesh = built_o["mesh"]
	omi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ob.add_child(omi)

	for dr: Array in [[Vector3(2.55, FLOOR_Y + 0.48, -8.25), p_blu], [Vector3(3.25, FLOOR_Y + 0.48, -8.25), p_red]]:
		MeshBuilder.add_box_collider(ob, Vector3(0.60, 0.96, 0.60), dr[0])
		MeshBuilder.add_cylinder(self, 0.30, 0.30, 0.96, dr[0], dr[1], 12, false)


func _attach_slots(parent: Node3D, specs: Array, is_open: bool) -> SlotItemVisuals.DirectSlotGroup:
	var grp := SlotItemVisuals.DirectSlotGroup.new()
	parent.add_child(grp)
	grp.setup(state, specs, is_open)
	return grp


func _on_camera_changed(mode: String) -> void:
	var is_fps: bool = (mode == "fps")
	if _upper_cutaway_mi != null:
		_upper_cutaway_mi.visible = is_fps
	if _upper_tubes_node != null:
		_upper_tubes_node.visible = is_fps
	if _roof_mi != null:
		_roof_mi.visible = is_fps


func _on_light_changed(_mode: String) -> void:
	_apply_tube_emission()


func _on_fixture_changed(fid: String, _is_open: bool) -> void:
	if fid == "gs_store_lights":
		_apply_tube_emission()


func _apply_tube_emission() -> void:
	var is_night: bool = (state.lighting_mode == "night_neon")
	var on: bool = state.is_fixture_open("gs_store_lights")
	_tube_mat.emission_enabled = on
	_tube_mat.emission = Color("#FFE0A3")
	_tube_mat.emission_energy_multiplier = (0.85 if is_night else 0.32) if on else 0.0
