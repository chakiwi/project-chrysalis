class_name GroceryInterior
extends Node3D

# Nội thất tĩnh Stylized Matte phẳng sạch + 59 Slot 3D trực tiếp (dựng bằng add_box_minmax 0% chồng mặt)
const FLOOR_Y: float = 0.04

var state: GameState
var fridge_slots_group: SlotItemVisuals.DirectSlotGroup
var drawer_slots_specs: Array = []


func setup(game_state: GameState) -> void:
	state = game_state
	_seed_grocery_3d_slots()
	_build_shelves_and_slots()
	_build_fridge_body_and_slots()
	_build_cashier_counter_body_and_slots()
	_build_backroom_desk_and_wall_decor()


func _seed_grocery_3d_slots() -> void:
	var seeded: Array = [
		["gr_pin_k00", "clue_water_k00", "under_counter_slot_0"],
		["gr_pin_note", "clue_cashier_note", "cashier_drawer_slot_1"],
		["gr_pin_k09", "clue_water_k09", "shelf_front_left_t2_s1"],
		["gr_fl_1", "noodle_pack_beef", "shelf_front_left_t1_s0"],
		["gr_fl_2", "noodle_pack_beef", "shelf_front_left_t1_s2"],
		["gr_fl_3", "water_bottle_pure", "shelf_front_left_t2_s0"],
		["gr_fl_4", "dry_biscuits", "shelf_front_left_t3_s1"],
		["gr_fl_5", "aa_battery_pack", "shelf_front_left_t3_s2"],
		["gr_fc_1", "canned_beans", "shelf_front_center_a_t1_s0"],
		["gr_fc_2", "canned_sardines", "shelf_front_center_a_t1_s1"],
		["gr_fc_3", "canned_meat", "shelf_front_center_a_t2_s1"],
		["gr_fc_4", "condensed_milk", "shelf_front_center_a_t2_s2"],
		["gr_fc_5", "soda_can_red", "shelf_front_center_a_t3_s0"],
		["gr_fc_6", "noodle_pack_beef", "shelf_front_center_b_t1_s1"],
		["gr_fc_7", "canned_beans", "shelf_front_center_b_t2_s0"],
		["gr_fc_8", "gauze_roll", "shelf_front_center_b_t3_s2"],
		["gr_ww_1", "dry_biscuits", "shelf_wall_west_t1_s0"],
		["gr_ww_2", "condensed_milk", "shelf_wall_west_t2_s1"],
		["gr_ww_3", "canned_sardines", "shelf_wall_west_t2_s2"],
		["gr_ww_4", "water_bottle_pure", "shelf_wall_west_t3_s0"],
		["gr_fr_1", "water_bottle_pure", "fridge_east_01_t1_s0"],
		["gr_fr_2", "water_bottle_pure", "fridge_east_01_t1_s2"],
		["gr_fr_3", "soda_can_red", "fridge_east_01_t2_s0"],
		["gr_fr_4", "soda_can_red", "fridge_east_01_t2_s1"],
		["gr_fr_5", "electrolyte_bottle", "fridge_east_01_t3_s1"],
		["gr_fr_6", "condensed_milk", "fridge_east_01_t3_s2"],
		["gr_cd_0", "aa_battery_pack", "cashier_drawer_slot_0"],
		["gr_uc_1", "duct_tape_roll", "under_counter_slot_1"],
		["gr_uc_2", "painkiller_box", "under_counter_slot_2"],
		["gr_br_1", "steel_nail_box", "backroom_iron_rack_t1_s0"],
		["gr_br_2", "short_wood_plank", "backroom_iron_rack_t1_s2"],
		["gr_br_3", "duct_tape_roll", "backroom_iron_rack_t2_s0"],
		["gr_br_4", "claw_hammer", "backroom_iron_rack_t2_s2"],
		["gr_br_5", "antiseptic_alcohol", "backroom_iron_rack_t3_s1"],
		["gr_br_6", "backup_flashlight", "backroom_iron_rack_t3_s2"],
	]
	for entry: Array in seeded:
		state.seed_slot_item(str(entry[0]), str(entry[1]), str(entry[2]))


func _build_three_slot_tiers(prefix: String, label_prefix: String, tier_ys: Array, x_spread: float, z_off: float) -> Array:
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


func _build_shelves_and_slots() -> void:
	var gondola_sgl: ArrayMesh = _make_clean_shelf_mesh(false, false)
	var gondola_dbl: ArrayMesh = _make_clean_shelf_mesh(true, false)
	var iron_rack: ArrayMesh = _make_clean_shelf_mesh(false, true)

	var s_fl: StaticBody3D = RetailProps.spawn_prop(self, gondola_sgl, Vector3(-2.55, FLOOR_Y, 1.90), 0.0, Vector3(1.68, 1.78, 0.52), Vector3(0.0, 0.89, 0.0), false)
	_attach_slots(s_fl, _build_three_slot_tiers("shelf_front_left", "Kệ Dãy Trái", [0.36, 0.88, 1.40], 0.48, 0.12), true)

	var s_fc: StaticBody3D = RetailProps.spawn_prop(self, gondola_dbl, Vector3(0.15, FLOOR_Y, 1.90), 0.0, Vector3(1.68, 1.78, 0.72), Vector3(0.0, 0.89, 0.0), false)
	var fc_slots: Array = _build_three_slot_tiers("shelf_front_center_a", "Kệ Giữa (Trước)", [0.36, 0.88, 1.40], 0.48, 0.18)
	fc_slots.append_array(_build_three_slot_tiers("shelf_front_center_b", "Kệ Giữa (Sau)", [0.36, 0.88, 1.40], 0.48, -0.18))
	_attach_slots(s_fc, fc_slots, true)

	# Cách mặt trong tường Tây (-4.76) đúng 0.06m (>= 0.04m), chân chạm FLOOR_Y = 0.04 (world y = 0.12)
	var s_ww: StaticBody3D = RetailProps.spawn_prop(self, gondola_sgl, Vector3(-4.44, FLOOR_Y, -0.35), PI * 0.5, Vector3(1.68, 1.78, 0.52), Vector3(0.0, 0.89, 0.0), false)
	_attach_slots(s_ww, _build_three_slot_tiers("shelf_wall_west", "Kệ Tường Tây", [0.36, 0.88, 1.40], 0.48, 0.12), true)

	var s_br: StaticBody3D = RetailProps.spawn_prop(self, iron_rack, Vector3(-2.85, FLOOR_Y, -5.20), 0.0, Vector3(1.68, 1.78, 0.52), Vector3(0.0, 0.89, 0.0), false)
	_attach_slots(s_br, _build_three_slot_tiers("backroom_iron_rack", "Kệ Sắt Kho Sau", [0.36, 0.88, 1.40], 0.48, 0.06), true)

	var top_mm := MultiMesh.new()
	top_mm.transform_format = MultiMesh.TRANSFORM_3D
	top_mm.use_colors = true
	var box_m := BoxMesh.new()
	box_m.size = Vector3(0.34, 0.22, 0.26)
	top_mm.mesh = box_m
	var top_entries: Array = [
		[Vector3(-3.05, FLOOR_Y + 1.88, 1.90), 0.0, Color("#C44D3B")],
		[Vector3(-2.50, FLOOR_Y + 1.88, 1.90), 0.0, Color("#2C6AA6")],
		[Vector3(-2.03, FLOOR_Y + 1.88, 1.90), 0.0, Color("#D98C2B")],
		[Vector3(-0.33, FLOOR_Y + 1.88, 1.90), 0.0, Color("#3A8C68")],
		[Vector3(0.23, FLOOR_Y + 1.88, 1.90), 0.0, Color("#C44D3B")],
		[Vector3(0.69, FLOOR_Y + 1.88, 1.90), 0.0, Color("#D98C2B")],
		[Vector3(-4.45, FLOOR_Y + 1.88, -0.83), PI * 0.5, Color("#2C6AA6")],
		[Vector3(-4.45, FLOOR_Y + 1.88, 0.09), PI * 0.5, Color("#A6815C")],
		[Vector3(-3.31, FLOOR_Y + 1.89, -5.20), 0.0, Color("#A6815C")],
		[Vector3(-2.79, FLOOR_Y + 1.89, -5.20), 0.0, Color("#936F4D")],
		[Vector3(-2.31, FLOOR_Y + 1.89, -5.20), 0.0, Color("#B28C66")],
	]
	top_mm.instance_count = top_entries.size()
	for i: int in range(top_entries.size()):
		var te: Array = top_entries[i]
		top_mm.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(0.0, float(te[1]), 0.0)), te[0]))
		top_mm.set_instance_color(i, te[2])
	var top_mat := StandardMaterial3D.new()
	top_mat.vertex_color_use_as_albedo = true
	top_mat.roughness = 0.96
	top_mat.metallic_specular = 0.0
	var top_mmi := MultiMeshInstance3D.new()
	top_mmi.multimesh = top_mm
	top_mmi.material_override = top_mat
	top_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(top_mmi)


func _make_clean_shelf_mesh(double_sided: bool, iron_style: bool) -> ArrayMesh:
	var f := BuildingForge.new()
	var hw: float = 0.84
	var h: float = 1.78
	var hd: float = 0.36 if double_sided else 0.26
	var post_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#4B535B" if iron_style else "#596168", 0.78, 0.20)
	var foot_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#2A2E33", 0.92, 0.0)
	var back_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#E4DDD0", 0.88, 0.0)
	var deck_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#6A737C" if iron_style else "#EAE4D7", 0.84, 0.12 if iron_style else 0.0)
	var strip_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#4E565E" if iron_style else "#2F6B55", 0.84, 0.12 if iron_style else 0.0)
	var base_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#4D555D", 0.86, 0.10)

	for corner: Vector2 in [Vector2(-hw + 0.04, -hd + 0.04), Vector2(hw - 0.04, -hd + 0.04), Vector2(-hw + 0.04, hd - 0.04), Vector2(hw - 0.04, hd - 0.04)]:
		f.box_minmax(Vector3(corner.x - 0.032, 0.00, corner.y - 0.032), Vector3(corner.x + 0.032, 0.03, corner.y + 0.032), "foot", foot_mat)
		f.box_minmax(Vector3(corner.x - 0.025, 0.03, corner.y - 0.025), Vector3(corner.x + 0.025, h, corner.y + 0.025), "post", post_mat)

	if not iron_style:
		var bz0: float = -0.02 if double_sided else (-hd + 0.015)
		f.box_minmax(Vector3(-hw + 0.065, 0.30, bz0), Vector3(hw - 0.065, h - 0.04, bz0 + 0.03), "back", back_mat)
		f.box_minmax(Vector3(-hw + 0.065, 0.03, -hd + 0.065), Vector3(hw - 0.065, 0.30, hd - 0.065), "base", base_mat)
	else:
		var brace_len: float = sqrt(1.54 * 1.54 + 1.18 * 1.18)
		var brace_ang: float = atan2(1.18, 1.54)
		f.add_rotated_box(Vector3(0.0, 0.96, -hd + 0.015), Vector3(brace_len, 0.024, 0.008), Vector3(0.0, 0.0, brace_ang), "post", post_mat)
		f.add_rotated_box(Vector3(0.0, 0.96, -hd + 0.025), Vector3(brace_len, 0.024, 0.008), Vector3(0.0, 0.0, -brace_ang), "post", post_mat)

	var tiers: Array = [0.34, 0.86, 1.38, 1.75]
	for idx: int in range(tiers.size()):
		var ty: float = float(tiers[idx])
		f.box_minmax(Vector3(-hw + 0.066, ty - 0.016, -hd + 0.045), Vector3(hw - 0.066, ty + 0.016, hd - 0.016), "deck", deck_mat)
		var skey: String = "strip" if idx < 3 else "post"
		var smat: StandardMaterial3D = strip_mat if idx < 3 else post_mat
		f.box_minmax(Vector3(-hw + 0.066, ty - 0.020, hd - 0.016), Vector3(hw - 0.066, ty + 0.016, hd - 0.004), skey, smat)
		if double_sided or iron_style:
			f.box_minmax(Vector3(-hw + 0.066, ty - 0.020, -hd + 0.004), Vector3(hw - 0.066, ty + 0.016, -hd + 0.016), skey, smat)

	var built: Dictionary = f.commit_mesh()
	return built["mesh"]


func _build_fridge_body_and_slots() -> void:
	# Tủ mát [4.38, 0.04, 0.70] (cách mặt trong tường Đông +4.80 đúng 0.08m, các vách ghép bằng box_minmax 0% chồng nhau)
	var f := BuildingForge.new()
	var hw: float = 0.66
	var h: float = 1.98
	var hd: float = 0.34
	var body_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#3D4650", 0.78, 0.22)
	var dark_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#2D333B", 0.82, 0.18)
	var inner_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#E6EEF2", 0.86, 0.0)
	var shelf_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#BFCAD2", 0.70, 0.24)
	var hdr_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#2F6682", 0.68, 0.0, "", 1.0, "#2F6682", 0.72)
	var led_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#E6F7FF", 0.50, 0.0, "", 1.0, "#BFEAFF", 1.1)
	var cyan_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#67E8F9", 0.50, 0.0, "", 1.0, "#22D3EE", 1.1)

	f.box_minmax(Vector3(-hw, 0.00, -hd), Vector3(hw, 0.40, hd), "dark", dark_mat)
	f.box_minmax(Vector3(-hw, h - 0.28, -hd), Vector3(hw, h, hd + 0.02), "dark", dark_mat)
	f.box_minmax(Vector3(-hw, 0.40, -hd), Vector3(-hw + 0.08, h - 0.28, hd), "body", body_mat)
	f.box_minmax(Vector3(hw - 0.08, 0.40, -hd), Vector3(hw, h - 0.28, hd), "body", body_mat)
	f.box_minmax(Vector3(-hw + 0.08, 0.40, -hd), Vector3(hw - 0.08, h - 0.28, -hd + 0.08), "inner", inner_mat)

	for ly: float in [0.12, 0.18, 0.24, 0.30]:
		f.box_minmax(Vector3(-hw + 0.10, ly, hd), Vector3(hw - 0.10, ly + 0.018, hd + 0.01), "body", body_mat)
	f.box_minmax(Vector3(hw - 0.22, 0.34, hd), Vector3(hw - 0.14, 0.365, hd + 0.012), "cyan", cyan_mat)
	f.box_minmax(Vector3(-hw + 0.06, h - 0.24, hd + 0.02), Vector3(hw - 0.06, h - 0.04, hd + 0.032), "hdr", hdr_mat)
	for lx: float in [-hw + 0.095, hw - 0.095]:
		f.box_minmax(Vector3(lx - 0.014, 0.44, -hd + 0.08), Vector3(lx + 0.014, 1.66, -hd + 0.10), "led", led_mat)
	for ty: float in [0.46, 0.94, 1.40]:
		f.box_minmax(Vector3(-hw + 0.082, ty - 0.011, -hd + 0.082), Vector3(hw - 0.082, ty + 0.011, hd - 0.06), "shelf", shelf_mat)

	var built: Dictionary = f.commit_mesh()
	var fridge_root := StaticBody3D.new()
	fridge_root.position = Vector3(4.36, FLOOR_Y, 0.70)
	fridge_root.rotation.y = -PI * 0.5
	fridge_root.collision_layer = 1
	fridge_root.collision_mask = 0
	MeshBuilder.add_box_collider(fridge_root, Vector3(1.32, 0.42, 0.68), Vector3(0.0, 0.21, 0.0))
	MeshBuilder.add_box_collider(fridge_root, Vector3(1.32, h, 0.14), Vector3(0.0, h * 0.5, -hd + 0.07))
	MeshBuilder.add_box_collider(fridge_root, Vector3(0.10, h, 0.68), Vector3(-hw + 0.05, h * 0.5, 0.0))
	MeshBuilder.add_box_collider(fridge_root, Vector3(0.10, h, 0.68), Vector3(hw - 0.05, h * 0.5, 0.0))
	var fmi := MeshInstance3D.new()
	fmi.mesh = built["mesh"]
	fmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	fridge_root.add_child(fmi)
	add_child(fridge_root)

	fridge_slots_group = _attach_slots(
		fridge_root,
		_build_three_slot_tiers("fridge_east_01", "Tủ Mát", [0.48, 0.96, 1.42], 0.38, 0.04),
		state.is_fixture_open("fridge_door")
	)


func _build_cashier_counter_body_and_slots() -> void:
	# Quầy Thu Ngân [2.75, 0.04, 3.85] gỗ ấm phẳng mịn, chia hộp không đè góc (0% Z-fighting)
	var f := BuildingForge.new()
	var w_top: StandardMaterial3D = BuildingForge.get_matte_mat("#684E3A", 0.86, 0.0)
	var w_body: StandardMaterial3D = BuildingForge.get_matte_mat("#7A5E47", 0.88, 0.0)
	var w_dark: StandardMaterial3D = BuildingForge.get_matte_mat("#574131", 0.90, 0.0)
	var w_pano: StandardMaterial3D = BuildingForge.get_matte_mat("#876A52", 0.86, 0.0)
	var metal_m: StandardMaterial3D = BuildingForge.get_matte_mat("#5E666E", 0.68, 0.32)
	var reg_b: StandardMaterial3D = BuildingForge.get_matte_mat("#CFC7B6", 0.84, 0.0)
	var reg_d: StandardMaterial3D = BuildingForge.get_matte_mat("#2E333A", 0.80, 0.08)
	var key_m: StandardMaterial3D = BuildingForge.get_matte_mat("#E4DEC9", 0.88, 0.0)
	var paper_m: StandardMaterial3D = BuildingForge.get_matte_mat("#F2ECE0", 0.94, 0.0)
	var led_m: StandardMaterial3D = BuildingForge.get_matte_mat("#9FD9B2", 0.78, 0.0, "", 1.0, "#4DA872", 0.80)

	# Mặt quầy Y ∈ [0.92, 0.97], diềm dưới mặt quầy Y ∈ [0.896, 0.92]
	f.box_minmax(Vector3(-0.93, 0.92, -0.40), Vector3(0.93, 0.97, 0.40), "w_top", w_top)
	f.box_minmax(Vector3(-0.93, 0.932, 0.40), Vector3(0.93, 0.958, 0.41), "metal", metal_m)
	f.box_minmax(Vector3(-0.90, 0.896, -0.38), Vector3(0.90, 0.92, 0.38), "w_dark", w_dark)
	# Vách hông trái [-0.89, -0.81], hông phải [0.81, 0.89], mặt trước lọt lòng [-0.81, 0.81] (Y ∈ [0.00, 0.896])
	f.box_minmax(Vector3(-0.89, 0.00, -0.37), Vector3(-0.81, 0.896, 0.37), "w_body", w_body)
	f.box_minmax(Vector3(0.81, 0.00, -0.37), Vector3(0.89, 0.896, 0.37), "w_body", w_body)
	f.box_minmax(Vector3(-0.81, 0.00, 0.30), Vector3(0.81, 0.896, 0.37), "w_body", w_body)
	# Len chân trước & 3 pano nổi ốp ngoài Z = 0.37..0.388 (không cắt vào mặt trước)
	f.box_minmax(Vector3(-0.89, 0.00, 0.37), Vector3(0.89, 0.11, 0.388), "w_dark", w_dark)
	for px: float in [-0.86, -0.28, 0.28, 0.86]:
		f.box_minmax(Vector3(px - 0.03, 0.11, 0.37), Vector3(px + 0.03, 0.896, 0.388), "w_dark", w_dark)
	for ox: float in [-0.57, 0.0, 0.57]:
		f.box_minmax(Vector3(ox - 0.20, 0.20, 0.37), Vector3(ox + 0.20, 0.78, 0.384), "w_pano", w_pano)
	# Hộc trong quầy lọt lòng X ∈ [-0.81, 0.81], Z ∈ [-0.36, 0.30]
	f.box_minmax(Vector3(-0.81, 0.00, -0.36), Vector3(0.81, 0.15, 0.30), "w_dark", w_dark)
	f.box_minmax(Vector3(-0.11, 0.15, -0.36), Vector3(-0.05, 0.896, 0.30), "w_dark", w_dark)
	f.box_minmax(Vector3(-0.81, 0.61, -0.36), Vector3(-0.11, 0.65, 0.30), "w_dark", w_dark)
	f.box_minmax(Vector3(-0.05, 0.61, -0.36), Vector3(0.81, 0.65, 0.30), "w_dark", w_dark)

	# Máy tính tiền cổ điển đặt từ Y = 0.97 trở lên
	f.box_minmax(Vector3(-0.65, 0.97, -0.12), Vector3(-0.25, 1.06, 0.24), "reg_b", reg_b)
	f.box_minmax(Vector3(-0.635, 1.06, 0.00), Vector3(-0.265, 1.19, 0.22), "reg_b", reg_b)
	f.box_minmax(Vector3(-0.58, 1.06, -0.11), Vector3(-0.32, 1.10, -0.002), "reg_d", reg_d)
	for kz: float in [-0.09, -0.06, -0.03]:
		f.box_minmax(Vector3(-0.54, 1.10, kz - 0.01), Vector3(-0.36, 1.114, kz + 0.01), "key", key_m)
	f.box_minmax(Vector3(-0.60, 1.19, 0.075), Vector3(-0.53, 1.25, 0.082), "paper", paper_m)
	f.box_minmax(Vector3(-0.52, 1.19, 0.118), Vector3(-0.28, 1.29, 0.182), "reg_d", reg_d)
	f.box_minmax(Vector3(-0.495, 1.21, 0.182), Vector3(-0.305, 1.268, 0.187), "led", led_m)
	f.box_minmax(Vector3(-0.495, 1.21, 0.113), Vector3(-0.305, 1.268, 0.118), "led", led_m)

	var built: Dictionary = f.commit_mesh()
	var counter_body := StaticBody3D.new()
	counter_body.position = Vector3(2.75, FLOOR_Y, 3.85)
	counter_body.collision_layer = 1
	counter_body.collision_mask = 0
	MeshBuilder.add_box_collider(counter_body, Vector3(1.86, 0.10, 0.80), Vector3(0.0, 0.92, 0.0))
	MeshBuilder.add_box_collider(counter_body, Vector3(1.80, 0.90, 0.14), Vector3(0.0, 0.45, 0.33))
	MeshBuilder.add_box_collider(counter_body, Vector3(0.10, 0.90, 0.74), Vector3(-0.85, 0.45, 0.0))
	MeshBuilder.add_box_collider(counter_body, Vector3(0.10, 0.90, 0.74), Vector3(0.85, 0.45, 0.0))
	var cmi := MeshInstance3D.new()
	cmi.mesh = built["mesh"]
	cmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	counter_body.add_child(cmi)
	add_child(counter_body)

	_attach_slots(counter_body, [
		{"slot_id": "under_counter_slot_0", "label": "Hộc Gầm Quầy (Khoang Trái Trong)", "local_pos": Vector3(-0.60, 0.16, -0.16)},
		{"slot_id": "under_counter_slot_1", "label": "Hộc Gầm Quầy (Khoang Trái Ngoài)", "local_pos": Vector3(-0.30, 0.16, -0.16)},
		{"slot_id": "under_counter_slot_2", "label": "Hộc Gầm Quầy (Khoang Phải)", "local_pos": Vector3(0.38, 0.16, -0.16)},
	], true)

	drawer_slots_specs = [
		{"slot_id": "cashier_drawer_slot_0", "label": "Ngăn Kéo Thu Ngân (Trái)", "local_pos": Vector3(-0.16, -0.06, -0.12)},
		{"slot_id": "cashier_drawer_slot_1", "label": "Ngăn Kéo Thu Ngân (Phải)", "local_pos": Vector3(0.16, -0.06, -0.12)},
	]


func _build_backroom_desk_and_wall_decor() -> void:
	# Bàn gỗ phòng kho [3.15, 0.04, -5.05] + Bảng giá & Đồng hồ cách mặt trong tường Đông (+4.80) đúng 0.015m (X <= 4.785)
	var f := BuildingForge.new()
	var w_top: StandardMaterial3D = BuildingForge.get_matte_mat("#68503D", 0.88, 0.0)
	var w_leg: StandardMaterial3D = BuildingForge.get_matte_mat("#4D3B2E", 0.90, 0.0)
	var metal_m: StandardMaterial3D = BuildingForge.get_matte_mat("#4E555D", 0.72, 0.28)
	var board_bg: StandardMaterial3D = BuildingForge.get_matte_mat("#1E352B", 0.88, 0.0)
	var clock_face: StandardMaterial3D = BuildingForge.get_matte_mat("#F2ECE0", 0.86, 0.0)

	var dp := Vector3(3.10, FLOOR_Y, -5.05)
	f.box_minmax(dp + Vector3(-0.85, 0.774, -0.42), dp + Vector3(0.85, 0.810, 0.42), "w_top", w_top)
	f.box_minmax(dp + Vector3(-0.82, 0.750, -0.39), dp + Vector3(0.82, 0.774, 0.39), "w_leg", w_leg)
	for leg: Vector2 in [Vector2(-0.75, -0.34), Vector2(0.75, -0.34), Vector2(-0.75, 0.34), Vector2(0.75, 0.34)]:
		f.box_minmax(dp + Vector3(leg.x - 0.039, 0.00, leg.y - 0.039), dp + Vector3(leg.x + 0.039, 0.06, leg.y + 0.039), "metal", metal_m)
		f.box_minmax(dp + Vector3(leg.x - 0.035, 0.06, leg.y - 0.035), dp + Vector3(leg.x + 0.035, 0.750, leg.y + 0.035), "w_leg", w_leg)
	f.box_minmax(dp + Vector3(-0.715, 0.17, -0.025), dp + Vector3(0.715, 0.215, 0.025), "w_leg", w_leg)

	# Bảng giá & Đồng hồ cách mặt trong tường Đông (X = 4.76) đúng 0.015m -> lưng tại X = 4.745
	f.box_minmax(Vector3(4.720, 1.35, 3.04), Vector3(4.745, 2.09, 4.16), "w_top", w_top)
	f.box_minmax(Vector3(4.708, 1.39, 3.08), Vector3(4.720, 2.05, 4.12), "board", board_bg)
	f.box_minmax(Vector3(4.720, 2.22, 3.44), Vector3(4.745, 2.54, 3.76), "metal", metal_m)
	f.box_minmax(Vector3(4.708, 2.25, 3.47), Vector3(4.720, 2.51, 3.73), "clock", clock_face)
	f.box_minmax(Vector3(4.700, 2.37, 3.593), Vector3(4.708, 2.46, 3.607), "metal", metal_m)
	f.box_minmax(Vector3(4.700, 2.373, 3.60), Vector3(4.708, 2.387, 3.68), "metal", metal_m)

	var built: Dictionary = f.commit_mesh()
	var body := StaticBody3D.new()
	body.collision_layer = 1
	body.collision_mask = 0
	MeshBuilder.add_box_collider(body, Vector3(1.70, 0.81, 0.84), dp + Vector3(0.0, 0.405, 0.0))
	var mi := MeshInstance3D.new()
	mi.mesh = built["mesh"]
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	body.add_child(mi)
	add_child(body)

	var price_lbl := Label3D.new()
	price_lbl.text = "BẢNG GIÁ NIÊM YẾT\nMì gói khẩn cấp .... 15k\nĐồ hộp dự trữ ...... 28k\nNước suối 500ml .... 10k"
	price_lbl.position = Vector3(4.700, 1.72, 3.60)
	price_lbl.rotation.y = -PI * 0.5
	price_lbl.font = UiTheme.font_bold()
	price_lbl.font_size = 24
	price_lbl.pixel_size = 0.0042
	price_lbl.modulate = Color("#FEF3C7")
	price_lbl.outline_size = 0
	add_child(price_lbl)


func _attach_slots(parent: Node3D, specs: Array, is_open: bool) -> SlotItemVisuals.DirectSlotGroup:
	var grp := SlotItemVisuals.DirectSlotGroup.new()
	parent.add_child(grp)
	grp.setup(state, specs, is_open)
	return grp
