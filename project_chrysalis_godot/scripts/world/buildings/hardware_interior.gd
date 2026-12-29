class_name HardwareInterior
extends Node3D

# Nội thất Tiệm VLXD & Kim Khí Minh Tâm Stylized Matte phẳng sạch + 58 Slot 3D trực tiếp (0% chồng mặt, chân chạm y = 0.12)
const FLOOR_Y: float = 0.04

var state: GameState
var drawer_slots_specs: Array = []


func setup(game_state: GameState) -> void:
	state = game_state
	_seed_hardware_3d_slots()
	_build_heavy_orange_racks_and_slots()
	_build_workbench_and_pegboard()
	_build_rustic_tin_counter_and_slots()
	_build_aframe_and_backroom_machinery()


func _seed_hardware_3d_slots() -> void:
	var seeded: Array = [
		# Manh mối ghim cố định của Tiệm Vật Liệu Số 18 trên mặt quầy bọc tôn
		["hw_pin_ledger", "clue_hardware_ledger", "hw_counter_top_0"],
		["hw_ct_1", "duct_tape_roll", "hw_counter_top_1"],
		["hw_cd_0", "aa_battery_pack", "hw_drawer_slot_0"],
		["hw_cd_1", "backup_flashlight", "hw_drawer_slot_1"],
		["hw_uc_0", "bolt_nut_jar", "hw_under_slot_0"],
		["hw_uc_1", "steel_nail_box", "hw_under_slot_1"],
		["hw_uc_2", "wire_coil_roll", "hw_under_slot_2"],
		# Bàn thợ gia công (cưa, búa, xà beng)
		["hw_wb_0", "claw_hammer", "hw_workbench_s0"],
		["hw_wb_1", "hand_hacksaw", "hw_workbench_s1"],
		["hw_wb_2", "short_wood_plank", "hw_workbench_s2"],
		# 6 Giá Kệ Sắt Tải Nặng Sơn Cam / Xám
		["hw_wa_1", "steel_nail_box", "hw_rack_west_a_t1_s0"],
		["hw_wa_2", "bolt_nut_jar", "hw_rack_west_a_t1_s2"],
		["hw_wa_3", "duct_tape_roll", "hw_rack_west_a_t2_s1"],
		["hw_wb1", "wire_coil_roll", "hw_rack_west_b_t1_s1"],
		["hw_wb2", "claw_hammer", "hw_rack_west_b_t2_s0"],
		["hw_wb3", "surgical_mask_box", "hw_rack_west_b_t2_s2"],
		["hw_ca1", "hand_hacksaw", "hw_rack_center_a1_t1_s0"],
		["hw_ca2", "duct_tape_roll", "hw_rack_center_a1_t2_s2"],
		["hw_ca3", "bolt_nut_jar", "hw_rack_center_a2_t1_s1"],
		["hw_ca4", "steel_nail_box", "hw_rack_center_a2_t2_s0"],
		["hw_cb1", "short_wood_plank", "hw_rack_center_b1_t1_s1"],
		["hw_cb2", "wire_coil_roll", "hw_rack_center_b1_t2_s0"],
		["hw_cb3", "pry_crowbar", "hw_rack_center_b2_t1_s2"],
		["hw_cb4", "claw_hammer", "hw_rack_center_b2_t2_s1"],
		["hw_ef1", "aa_battery_pack", "hw_rack_east_t1_s0"],
		["hw_ef2", "backup_flashlight", "hw_rack_east_t2_s1"],
		["hw_ef3", "duct_tape_roll", "hw_rack_east_t2_s2"],
		["hw_br1", "short_wood_plank", "hw_rack_back_t1_s0"],
		["hw_br2", "steel_nail_box", "hw_rack_back_t1_s2"],
		["hw_br3", "pry_crowbar", "hw_rack_back_t2_s1"],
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


func _build_heavy_orange_racks_and_slots() -> void:
	var sgl_rack: ArrayMesh = _make_heavy_orange_rack_mesh(false)
	var dbl_rack: ArrayMesh = _make_heavy_orange_rack_mesh(true)

	var rw_a: StaticBody3D = RetailProps.spawn_prop(self, sgl_rack, Vector3(-5.36, FLOOR_Y, 3.85), PI * 0.5, Vector3(1.74, 1.88, 0.54), Vector3(0.0, 0.94, 0.0), false)
	_attach_slots(rw_a, _build_tier_slots("hw_rack_west_a", "Kệ Kim Khí Tây A", [0.40, 0.94], 0.50, 0.10), true)

	var rw_b: StaticBody3D = RetailProps.spawn_prop(self, sgl_rack, Vector3(-5.36, FLOOR_Y, 1.45), PI * 0.5, Vector3(1.74, 1.88, 0.54), Vector3(0.0, 0.94, 0.0), false)
	_attach_slots(rw_b, _build_tier_slots("hw_rack_west_b", "Kệ Kim Khí Tây B", [0.40, 0.94], 0.50, 0.10), true)

	var rc_a: StaticBody3D = RetailProps.spawn_prop(self, dbl_rack, Vector3(-2.35, FLOOR_Y, 1.80), 0.0, Vector3(1.74, 1.88, 0.74), Vector3(0.0, 0.94, 0.0), false)
	var ca_slots: Array = _build_tier_slots("hw_rack_center_a1", "Kệ Giữa A (Trước)", [0.40, 0.94], 0.50, 0.18)
	ca_slots.append_array(_build_tier_slots("hw_rack_center_a2", "Kệ Giữa A (Sau)", [0.40, 0.94], 0.50, -0.18))
	_attach_slots(rc_a, ca_slots, true)

	var rc_b: StaticBody3D = RetailProps.spawn_prop(self, dbl_rack, Vector3(0.25, FLOOR_Y, 1.80), 0.0, Vector3(1.74, 1.88, 0.74), Vector3(0.0, 0.94, 0.0), false)
	var cb_slots: Array = _build_tier_slots("hw_rack_center_b1", "Kệ Giữa B (Trước)", [0.40, 0.94], 0.50, 0.18)
	cb_slots.append_array(_build_tier_slots("hw_rack_center_b2", "Kệ Giữa B (Sau)", [0.40, 0.94], 0.50, -0.18))
	_attach_slots(rc_b, cb_slots, true)

	var re_f: StaticBody3D = RetailProps.spawn_prop(self, sgl_rack, Vector3(5.36, FLOOR_Y, 2.20), -PI * 0.5, Vector3(1.74, 1.88, 0.54), Vector3(0.0, 0.94, 0.0), false)
	_attach_slots(re_f, _build_tier_slots("hw_rack_east", "Kệ Đồ Điện Đông", [0.40, 0.94], 0.50, 0.10), true)

	var rb: StaticBody3D = RetailProps.spawn_prop(self, sgl_rack, Vector3(-3.35, FLOOR_Y, -5.65), 0.0, Vector3(1.74, 1.88, 0.54), Vector3(0.0, 0.94, 0.0), false)
	_attach_slots(rb, _build_tier_slots("hw_rack_back", "Kệ Vật Tư Kho Sau", [0.40, 0.94], 0.50, 0.10), true)

	# MultiMeshInstance3D hộp đồ nghề & thùng sơn trang trí tầng đỉnh (1 draw call, tắt bóng)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	var bm := BoxMesh.new()
	bm.size = Vector3(0.36, 0.24, 0.28)
	mm.mesh = bm
	var entries: Array = [
		[Vector3(-5.36, FLOOR_Y + 1.58, 3.38), PI * 0.5, Color("#B54B34")],
		[Vector3(-5.36, FLOOR_Y + 1.58, 4.25), PI * 0.5, Color("#36638A")],
		[Vector3(-5.36, FLOOR_Y + 1.58, 1.05), PI * 0.5, Color("#C48A2C")],
		[Vector3(-2.85, FLOOR_Y + 1.58, 1.80), 0.0, Color("#B54B34")],
		[Vector3(-1.88, FLOOR_Y + 1.58, 1.80), 0.0, Color("#4A5660")],
		[Vector3(-0.22, FLOOR_Y + 1.58, 1.80), 0.0, Color("#C48A2C")],
		[Vector3(0.72, FLOOR_Y + 1.58, 1.80), 0.0, Color("#36638A")],
		[Vector3(5.36, FLOOR_Y + 1.58, 1.75), -PI * 0.5, Color("#8F6E4C")],
		[Vector3(-3.82, FLOOR_Y + 1.58, -5.65), 0.0, Color("#8F6E4C")],
		[Vector3(-2.90, FLOOR_Y + 1.58, -5.65), 0.0, Color("#6C747C")],
	]
	mm.instance_count = entries.size()
	for i: int in range(entries.size()):
		var e: Array = entries[i]
		mm.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(0.0, float(e[1]), 0.0)), e[0]))
		mm.set_instance_color(i, e[2])
	var mmat := StandardMaterial3D.new()
	mmat.vertex_color_use_as_albedo = true
	mmat.roughness = 0.96
	mmat.metallic_specular = 0.0
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.material_override = mmat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)


func _make_heavy_orange_rack_mesh(double_sided: bool) -> ArrayMesh:
	var f := BuildingForge.new()
	var hw: float = 0.87
	var hd: float = 0.37 if double_sided else 0.27
	var h: float = 1.88
	var post_org: StandardMaterial3D = BuildingForge.get_matte_mat("#B85A28", 0.94, 0.0)
	var beam_drk: StandardMaterial3D = BuildingForge.get_matte_mat("#3D444C", 0.92, 0.0)
	var deck_stl: StandardMaterial3D = BuildingForge.get_matte_mat("#687078", 0.94, 0.0)

	for c: Vector2 in [Vector2(-hw + 0.035, -hd + 0.035), Vector2(hw - 0.035, -hd + 0.035), Vector2(-hw + 0.035, hd - 0.035), Vector2(hw - 0.035, hd - 0.035)]:
		f.box_minmax(Vector3(c.x - 0.03, 0.00, c.y - 0.03), Vector3(c.x + 0.03, h, c.y + 0.03), "org", post_org)
	for ty: float in [0.38, 0.92, 1.44]:
		f.box_minmax(Vector3(-hw + 0.066, ty - 0.018, -hd + 0.02), Vector3(hw - 0.066, ty + 0.018, hd - 0.02), "deck", deck_stl)
		f.box_minmax(Vector3(-hw + 0.066, ty - 0.026, hd - 0.02), Vector3(hw - 0.066, ty + 0.018, hd - 0.006), "bm", beam_drk)
		f.box_minmax(Vector3(-hw + 0.066, ty - 0.026, -hd + 0.006), Vector3(hw - 0.066, ty + 0.018, -hd + 0.02), "bm", beam_drk)
	var brace_len: float = sqrt(1.60 * 1.60 + 1.15 * 1.15)
	var brace_ang: float = atan2(1.15, 1.60)
	var bz: float = 0.0 if double_sided else (-hd + 0.02)
	f.add_rotated_box(Vector3(0.0, 0.96, bz), Vector3(brace_len, 0.026, 0.01), Vector3(0.0, 0.0, brace_ang), "bm", beam_drk)
	f.add_rotated_box(Vector3(0.0, 0.96, bz + 0.012), Vector3(brace_len, 0.026, 0.01), Vector3(0.0, 0.0, -brace_ang), "bm", beam_drk)
	var built: Dictionary = f.commit_mesh()
	return built["mesh"]


func _build_workbench_and_pegboard() -> void:
	# Bàn thợ gia công [5.18, FLOOR_Y, -1.15], rot_y = -PI/2 (ê-tô, cưa bàn, máy khoan) + Bảng Pegboard treo đồ nghề
	var f := BuildingForge.new()
	var timber: StandardMaterial3D = BuildingForge.get_matte_mat("#7A5C40", 0.96, 0.0)
	var leg_m: StandardMaterial3D = BuildingForge.get_matte_mat("#363C42", 0.92, 0.0)
	var vise_m: StandardMaterial3D = BuildingForge.get_matte_mat("#3B586B", 0.90, 0.0)
	var blade_m: StandardMaterial3D = BuildingForge.get_matte_mat("#AEB6BE", 0.85, 0.0)
	var org_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B85A28", 0.94, 0.0)

	f.box_minmax(Vector3(-0.92, 0.82, -0.40), Vector3(0.92, 0.88, 0.40), "tim", timber)
	f.box_minmax(Vector3(-0.84, 0.22, -0.34), Vector3(0.84, 0.26, 0.34), "leg", leg_m)
	for c: Vector2 in [Vector2(-0.84, -0.34), Vector2(0.84, -0.34), Vector2(-0.84, 0.34), Vector2(0.84, 0.34)]:
		f.box_minmax(Vector3(c.x - 0.036, 0.00, c.y - 0.036), Vector3(c.x + 0.036, 0.82, c.y + 0.036), "leg", leg_m)
	# Ê-tô kẹp sắt góc trái + Hộp cưa đĩa tròn góc phải
	f.box_minmax(Vector3(-0.74, 0.88, 0.22), Vector3(-0.54, 1.00, 0.42), "vise", vise_m)
	f.box_minmax(Vector3(-0.66, 0.92, 0.42), Vector3(-0.62, 0.96, 0.52), "bl", blade_m)
	f.box_minmax(Vector3(0.38, 0.88, -0.18), Vector3(0.76, 0.96, 0.18), "org", org_m)
	f.box_minmax(Vector3(0.55, 0.96, -0.12), Vector3(0.59, 1.08, 0.12), "bl", blade_m)

	var built: Dictionary = f.commit_mesh()
	var wb := StaticBody3D.new()
	wb.position = Vector3(5.18, FLOOR_Y, -1.15)
	wb.rotation.y = -PI * 0.5
	wb.collision_layer = 1
	wb.collision_mask = 0
	MeshBuilder.add_box_collider(wb, Vector3(1.84, 0.88, 0.80), Vector3(0.0, 0.44, 0.0))
	var wmi := MeshInstance3D.new()
	wmi.mesh = built["mesh"]
	wmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	wb.add_child(wmi)
	add_child(wb)

	_attach_slots(wb, [
		{"slot_id": "hw_workbench_s0", "label": "Mặt Bàn Thợ (Trái)", "local_pos": Vector3(-0.30, 0.88, 0.08)},
		{"slot_id": "hw_workbench_s1", "label": "Mặt Bàn Thợ (Giữa)", "local_pos": Vector3(0.04, 0.88, 0.08)},
		{"slot_id": "hw_workbench_s2", "label": "Gầm Kệ Bàn Thợ", "local_pos": Vector3(0.0, 0.26, 0.10)},
	], true)

	# Bảng lỗ Pegboard gắn cách tường Đông (+5.76) đúng 0.016m -> lưng tại X = 5.744
	var pf := BuildingForge.new()
	var peg_bg: StandardMaterial3D = BuildingForge.get_matte_mat("#634D3A", 0.96, 0.0)
	pf.box_minmax(Vector3(5.724, FLOOR_Y + 1.22, -1.95), Vector3(5.744, FLOOR_Y + 2.16, -0.35), "peg", peg_bg)
	for tz: float in [-1.72, -1.42, -1.12, -0.82, -0.56]:
		pf.box_minmax(Vector3(5.706, FLOOR_Y + 1.52, tz - 0.03), Vector3(5.724, FLOOR_Y + 1.94, tz + 0.03), "org" if int(absf(tz * 10.0)) % 2 == 0 else "bl", org_m if int(absf(tz * 10.0)) % 2 == 0 else blade_m)
	var built_p: Dictionary = pf.commit_mesh()
	var pmi := MeshInstance3D.new()
	pmi.mesh = built_p["mesh"]
	pmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(pmi)


func _build_rustic_tin_counter_and_slots() -> void:
	# Quầy Giao Dịch Thô Mộc Bọc Tôn & Góc Sắt [3.15, FLOOR_Y, 4.35] (ghim Sổ Kế Toán + ngăn kéo trượt + 3 hộc gầm)
	var f := BuildingForge.new()
	var w_top: StandardMaterial3D = BuildingForge.get_matte_mat("#6B513B", 0.96, 0.0)
	var w_dark: StandardMaterial3D = BuildingForge.get_matte_mat("#4F3B2B", 0.96, 0.0)
	var tin_m: StandardMaterial3D = BuildingForge.get_matte_mat("#5D656D", 0.94, 0.0)
	var iron_m: StandardMaterial3D = BuildingForge.get_matte_mat("#353B42", 0.92, 0.0)

	f.box_minmax(Vector3(-0.98, 0.92, -0.40), Vector3(0.98, 0.97, 0.40), "top", w_top)
	f.box_minmax(Vector3(-0.94, 0.00, -0.37), Vector3(-0.86, 0.92, 0.37), "ir", iron_m)
	f.box_minmax(Vector3(0.86, 0.00, -0.37), Vector3(0.94, 0.92, 0.37), "ir", iron_m)
	f.box_minmax(Vector3(-0.86, 0.00, 0.30), Vector3(0.86, 0.92, 0.37), "tin", tin_m)
	for rib_x: float in [-0.64, -0.32, 0.0, 0.32, 0.64]:
		f.box_minmax(Vector3(rib_x - 0.02, 0.06, 0.37), Vector3(rib_x + 0.02, 0.88, 0.386), "ir", iron_m)
	f.box_minmax(Vector3(-0.86, 0.00, -0.36), Vector3(0.86, 0.15, 0.30), "dk", w_dark)
	f.box_minmax(Vector3(-0.04, 0.15, -0.36), Vector3(0.04, 0.92, 0.30), "dk", w_dark)
	f.box_minmax(Vector3(-0.86, 0.60, -0.36), Vector3(-0.04, 0.64, 0.30), "dk", w_dark)
	f.box_minmax(Vector3(0.04, 0.60, -0.36), Vector3(0.86, 0.64, 0.30), "dk", w_dark)

	var built: Dictionary = f.commit_mesh()
	var c_body := StaticBody3D.new()
	c_body.position = Vector3(3.15, FLOOR_Y, 4.35)
	c_body.collision_layer = 1
	c_body.collision_mask = 0
	MeshBuilder.add_box_collider(c_body, Vector3(1.96, 0.10, 0.80), Vector3(0.0, 0.92, 0.0))
	MeshBuilder.add_box_collider(c_body, Vector3(1.88, 0.92, 0.14), Vector3(0.0, 0.46, 0.32))
	MeshBuilder.add_box_collider(c_body, Vector3(0.10, 0.92, 0.74), Vector3(-0.90, 0.46, 0.0))
	MeshBuilder.add_box_collider(c_body, Vector3(0.10, 0.92, 0.74), Vector3(0.90, 0.46, 0.0))
	var cmi := MeshInstance3D.new()
	cmi.mesh = built["mesh"]
	cmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	c_body.add_child(cmi)
	add_child(c_body)

	_attach_slots(c_body, [
		{"slot_id": "hw_counter_top_0", "label": "Mặt Quầy Vật Liệu (Sổ Xuất Kho)", "local_pos": Vector3(-0.36, 0.97, 0.04)},
		{"slot_id": "hw_counter_top_1", "label": "Mặt Quầy Vật Liệu (Phải)", "local_pos": Vector3(0.46, 0.97, 0.04)},
		{"slot_id": "hw_under_slot_0", "label": "Hộc Gầm Quầy Tôn (Trái)", "local_pos": Vector3(-0.56, 0.16, -0.14)},
		{"slot_id": "hw_under_slot_1", "label": "Hộc Gầm Quầy Tôn (Giữa)", "local_pos": Vector3(-0.24, 0.16, -0.14)},
		{"slot_id": "hw_under_slot_2", "label": "Hộc Gầm Quầy Tôn (Phải)", "local_pos": Vector3(0.42, 0.16, -0.14)},
	], true)

	drawer_slots_specs = [
		{"slot_id": "hw_drawer_slot_0", "label": "Ngăn Kéo Quầy Kim Khí (Trái)", "local_pos": Vector3(-0.16, -0.06, -0.12)},
		{"slot_id": "hw_drawer_slot_1", "label": "Ngăn Kéo Quầy Kim Khí (Phải)", "local_pos": Vector3(0.16, -0.06, -0.12)},
	]


func _build_aframe_and_backroom_machinery() -> void:
	var f := BuildingForge.new()
	var body_s := StaticBody3D.new()
	body_s.collision_layer = 1
	body_s.collision_mask = 0
	add_child(body_s)

	var steel_d: StandardMaterial3D = BuildingForge.get_matte_mat("#353B42", 0.92, 0.0)
	var wood_a: StandardMaterial3D = BuildingForge.get_matte_mat("#8C6C4B", 0.96, 0.0)
	var wood_b: StandardMaterial3D = BuildingForge.get_matte_mat("#785B3E", 0.96, 0.0)
	var cement_m: StandardMaterial3D = BuildingForge.get_matte_mat("#8E877A", 0.96, 0.0)
	var comp_red: StandardMaterial3D = BuildingForge.get_matte_mat("#A33F2D", 0.94, 0.0)
	var gen_yel: StandardMaterial3D = BuildingForge.get_matte_mat("#BF862A", 0.94, 0.0)
	var pvc_bl: StandardMaterial3D = BuildingForge.get_matte_mat("#2F6A94", 0.94, 0.0)

	# 1. Giá chữ A dựng gỗ ép & ống PVC (-4.82, FLOOR_Y, -1.55)
	var ap := Vector3(-4.82, FLOOR_Y, -1.55)
	MeshBuilder.add_box_collider(body_s, Vector3(1.24, 1.85, 1.56), ap + Vector3(0.0, 0.92, 0.0))
	for fz: float in [-0.56, 0.56]:
		f.box_minmax(ap + Vector3(-0.52, 0.00, fz - 0.04), ap + Vector3(0.52, 0.07, fz + 0.04), "st", steel_d)
		f.add_rotated_box(ap + Vector3(-0.20, 0.92, fz), Vector3(0.06, 1.80, 0.06), Vector3(0.0, 0.0, -0.18), "st", steel_d)
		f.add_rotated_box(ap + Vector3(0.20, 0.92, fz), Vector3(0.06, 1.80, 0.06), Vector3(0.0, 0.0, 0.18), "st", steel_d)
	f.add_rotated_box(ap + Vector3(0.36, 0.94, 0.0), Vector3(0.06, 1.82, 1.18), Vector3(0.0, 0.0, 0.18), "wa", wood_a)
	for pz: float in [-0.24, 0.04, 0.30]:
		MeshBuilder.add_cylinder(self, 0.05, 0.05, 1.92, ap + Vector3(-0.36, 0.96, pz), pvc_bl, 8, false, Vector3(0.0, 0.0, -0.18))

	# 2. Kho sau: Pallet xi măng (-0.95, FLOOR_Y, -5.45), Kiện ván gỗ thông (3.80, FLOOR_Y, -5.45), 3 Thùng phuy sắt
	var cp := Vector3(-0.95, FLOOR_Y, -5.45)
	f.box_minmax(cp + Vector3(-0.66, 0.00, -0.50), cp + Vector3(0.66, 0.10, 0.50), "wb", wood_b, body_s)
	f.box_minmax(cp + Vector3(-0.58, 0.10, -0.42), cp + Vector3(0.58, 0.62, 0.42), "cm", cement_m, body_s)

	var lp := Vector3(3.80, FLOOR_Y, -5.45)
	MeshBuilder.add_box_collider(body_s, Vector3(2.16, 0.62, 0.90), lp + Vector3(0.0, 0.31, 0.0))
	for i: int in range(4):
		var ly: float = float(i) * 0.14
		f.box_minmax(lp + Vector3(-1.08, ly, -0.44 + float(i) * 0.03), lp + Vector3(1.08, ly + 0.12, 0.44 - float(i) * 0.03), "wa" if i % 2 == 0 else "wb", wood_a if i % 2 == 0 else wood_b)

	for drum: Array in [[Vector3(5.15, FLOOR_Y + 0.48, -3.75), pvc_bl], [Vector3(5.15, FLOOR_Y + 0.48, -4.55), comp_red], [Vector3(4.42, FLOOR_Y + 0.48, -3.85), steel_d]]:
		var dpos: Vector3 = drum[0]
		MeshBuilder.add_box_collider(body_s, Vector3(0.60, 0.96, 0.60), dpos)
		MeshBuilder.add_cylinder(self, 0.30, 0.30, 0.96, dpos, drum[1], 12, false)

	# 3. Cụm Máy Nén Khí Bình Ngang + Máy Phát Điện Dự Phòng Khung Ống Vàng (2.45, FLOOR_Y, -3.82)
	var mp := Vector3(2.45, FLOOR_Y, -3.82)
	MeshBuilder.add_box_collider(body_s, Vector3(2.04, 0.74, 0.72), mp + Vector3(0.0, 0.37, 0.0))
	MeshBuilder.add_cylinder(self, 0.20, 0.20, 0.84, mp + Vector3(-0.48, 0.29, 0.0), comp_red, 12, false, Vector3(0.0, 0.0, PI * 0.5))
	f.box_minmax(mp + Vector3(-0.72, 0.49, -0.12), mp + Vector3(-0.40, 0.70, 0.12), "st", steel_d)
	var gp := mp + Vector3(0.56, 0.0, 0.0)
	for fc: Vector2 in [Vector2(-0.38, -0.27), Vector2(0.38, -0.27), Vector2(-0.38, 0.27), Vector2(0.38, 0.27)]:
		f.box_minmax(gp + Vector3(fc.x - 0.02, 0.06, fc.y - 0.02), gp + Vector3(fc.x + 0.02, 0.68, fc.y + 0.02), "gy", gen_yel)
	f.box_minmax(gp + Vector3(-0.40, 0.64, -0.29), gp + Vector3(0.40, 0.68, -0.25), "gy", gen_yel)
	f.box_minmax(gp + Vector3(-0.40, 0.64, 0.25), gp + Vector3(0.40, 0.68, 0.29), "gy", gen_yel)
	f.box_minmax(gp + Vector3(-0.34, 0.08, -0.24), gp + Vector3(0.34, 0.42, 0.24), "st", steel_d)
	f.box_minmax(gp + Vector3(-0.32, 0.48, -0.22), gp + Vector3(0.32, 0.62, 0.22), "cr", comp_red)

	var built: Dictionary = f.commit_mesh()
	var mi := MeshInstance3D.new()
	mi.mesh = built["mesh"]
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	body_s.add_child(mi)


func _attach_slots(parent: Node3D, specs: Array, is_open: bool) -> SlotItemVisuals.DirectSlotGroup:
	var grp := SlotItemVisuals.DirectSlotGroup.new()
	parent.add_child(grp)
	grp.setup(state, specs, is_open)
	return grp
