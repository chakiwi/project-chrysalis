class_name PharmacyInterior
extends Node3D

# Nội thất Hiệu Thuốc GPP Stylized Matte phẳng sạch + 67 Slot 3D trực tiếp (0% chồng mặt, chân chạm y = 0.12)
const FLOOR_Y: float = 0.04

var state: GameState
var vaccine_slots_group: SlotItemVisuals.DirectSlotGroup
var drawer_slots_specs: Array = []


func setup(game_state: GameState) -> void:
	state = game_state
	_seed_pharmacy_3d_slots()
	_build_apothecary_and_otc_cabinets()
	_build_l_glass_counter_and_slots()
	_build_vaccine_fridge_body_and_slots()
	_build_waiting_area_backroom_and_posters()


func _seed_pharmacy_3d_slots() -> void:
	var seeded: Array = [
		# Manh mối ghim cố định của Hiệu Thuốc Số 22 trên mặt quầy kính phát thuốc
		["ph_pin_log", "clue_pharmacy_log", "ph_counter_top_0"],
		["ph_ct_1", "surgical_mask_box", "ph_counter_top_2"],
		["ph_ct_2", "antiseptic_alcohol", "ph_counter_top_3"],
		["ph_cd_0", "antibiotic_blister", "ph_counter_drawer_0"],
		["ph_cd_1", "sedative_vial", "ph_counter_drawer_1"],
		# 4 Cột Tủ Dược Ngăn Kéo Kịch Trần Sau Quầy
		["ph_ap1_1", "painkiller_box", "ph_apoth_1_t1_s0"],
		["ph_ap1_2", "antibiotic_blister", "ph_apoth_1_t1_s2"],
		["ph_ap1_3", "gauze_roll", "ph_apoth_1_t2_s1"],
		["ph_ap2_1", "sedative_vial", "ph_apoth_2_t1_s1"],
		["ph_ap2_2", "painkiller_box", "ph_apoth_2_t2_s0"],
		["ph_ap2_3", "surgical_mask_box", "ph_apoth_2_t2_s2"],
		["ph_ap3_1", "antiseptic_alcohol", "ph_apoth_3_t1_s0"],
		["ph_ap3_2", "antibiotic_blister", "ph_apoth_3_t1_s1"],
		["ph_ap3_3", "gauze_roll", "ph_apoth_3_t2_s2"],
		["ph_ap4_1", "painkiller_box", "ph_apoth_4_t1_s2"],
		["ph_ap4_2", "sedative_vial", "ph_apoth_4_t2_s1"],
		# Tủ OTC Tường Tây & Tường Đông
		["ph_cw1", "surgical_mask_box", "ph_cab_west_a_t1_s0"],
		["ph_cw2", "gauze_roll", "ph_cab_west_a_t2_s1"],
		["ph_cw3", "electrolyte_bottle", "ph_cab_west_b_t1_s1"],
		["ph_cw4", "painkiller_box", "ph_cab_west_b_t2_s2"],
		["ph_ce1", "antiseptic_alcohol", "ph_cab_east_t1_s0"],
		["ph_ce2", "water_bottle_pure", "ph_cab_east_t2_s1"],
		# Tủ Lạnh Bảo Quản Vắc-Xin (2°C - 8°C) — chỉ mở được khi mở cánh kính
		["ph_vf1", "sedative_vial", "ph_vaccine_t1_s0"],
		["ph_vf2", "sedative_vial", "ph_vaccine_t1_s2"],
		["ph_vf3", "antibiotic_blister", "ph_vaccine_t2_s1"],
		["ph_vf4", "electrolyte_bottle", "ph_vaccine_t3_s0"],
		["ph_vf5", "antiseptic_alcohol", "ph_vaccine_t3_s2"],
		# 2 Kệ Kho Dược Phía Sau
		["ph_br1", "gauze_roll", "ph_back_rack_a_t1_s0"],
		["ph_br2", "surgical_mask_box", "ph_back_rack_a_t2_s2"],
		["ph_br3", "antiseptic_alcohol", "ph_back_rack_b_t1_s1"],
		["ph_br4", "backup_flashlight", "ph_back_rack_b_t2_s0"],
		["ph_br5", "aa_battery_pack", "ph_back_rack_b_t2_s2"],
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


func _build_apothecary_and_otc_cabinets() -> void:
	var tall_cab: ArrayMesh = _make_medicine_cabinet_mesh(true)
	var std_cab: ArrayMesh = _make_medicine_cabinet_mesh(false)
	var rack_mesh: ArrayMesh = _make_warehouse_rack_mesh()

	# 4 Cột Tủ Thuốc Ngăn Kéo Kịch Trần sau quầy (Z = -2.16, cách tường ngăn -2.48 đúng 0.07m)
	var ap_xs: Array = [-1.68, -0.46, 0.76, 1.98]
	for i: int in range(ap_xs.size()):
		var cab: StaticBody3D = RetailProps.spawn_prop(self, tall_cab, Vector3(float(ap_xs[i]), FLOOR_Y, -2.16), 0.0, Vector3(1.14, 2.80, 0.50), Vector3(0.0, 1.40, 0.0), false)
		_attach_slots(cab, _build_tier_slots("ph_apoth_%d" % (i + 1), "Tủ Dược Cột %d" % (i + 1), [0.94, 1.38], 0.34, 0.08), true)

	# 3 Tủ OTC Tường Tây & Đông (cách tường ±4.96 đúng 0.07m)
	var cw_a: StaticBody3D = RetailProps.spawn_prop(self, std_cab, Vector3(-4.64, FLOOR_Y, 3.20), PI * 0.5, Vector3(1.14, 1.96, 0.50), Vector3(0.0, 0.98, 0.0), false)
	_attach_slots(cw_a, _build_tier_slots("ph_cab_west_a", "Tủ OTC Tây A", [0.94, 1.38], 0.34, 0.08), true)

	var cw_b: StaticBody3D = RetailProps.spawn_prop(self, std_cab, Vector3(-4.64, FLOOR_Y, 1.10), PI * 0.5, Vector3(1.14, 1.96, 0.50), Vector3(0.0, 0.98, 0.0), false)
	_attach_slots(cw_b, _build_tier_slots("ph_cab_west_b", "Tủ OTC Tây B", [0.94, 1.38], 0.34, 0.08), true)

	var ce: StaticBody3D = RetailProps.spawn_prop(self, std_cab, Vector3(4.64, FLOOR_Y, 2.15), -PI * 0.5, Vector3(1.14, 1.96, 0.50), Vector3(0.0, 0.98, 0.0), false)
	_attach_slots(ce, _build_tier_slots("ph_cab_east", "Tủ OTC Đông", [0.94, 1.38], 0.34, 0.08), true)

	# 2 Kệ Kho Dược Phòng Sau (cách tường hậu -5.76 đúng 0.32m)
	var br_a: StaticBody3D = RetailProps.spawn_prop(self, rack_mesh, Vector3(-2.15, FLOOR_Y, -5.18), 0.0, Vector3(1.56, 1.80, 0.52), Vector3(0.0, 0.90, 0.0), false)
	_attach_slots(br_a, _build_tier_slots("ph_back_rack_a", "Kệ Kho Dược A", [0.40, 0.92], 0.44, 0.06), true)

	var br_b: StaticBody3D = RetailProps.spawn_prop(self, rack_mesh, Vector3(-0.25, FLOOR_Y, -5.18), 0.0, Vector3(1.56, 1.80, 0.52), Vector3(0.0, 0.90, 0.0), false)
	_attach_slots(br_b, _build_tier_slots("ph_back_rack_b", "Kệ Kho Dược B", [0.40, 0.92], 0.44, 0.06), true)

	# MultiMeshInstance3D cho các hộp thuốc/thùng y tế trang trí tầng cao (1 draw call, tắt bóng)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	var bm := BoxMesh.new()
	bm.size = Vector3(0.30, 0.20, 0.24)
	mm.mesh = bm
	var entries: Array = [
		[Vector3(-1.82, FLOOR_Y + 1.92, -2.16), 0.0, Color("#D6E3DE")],
		[Vector3(-1.50, FLOOR_Y + 1.92, -2.16), 0.0, Color("#3B7A62")],
		[Vector3(-0.46, FLOOR_Y + 1.92, -2.16), 0.0, Color("#2E6D8E")],
		[Vector3(0.76, FLOOR_Y + 1.92, -2.16), 0.0, Color("#3B7A62")],
		[Vector3(1.98, FLOOR_Y + 1.92, -2.16), 0.0, Color("#C47A3B")],
		[Vector3(-2.35, FLOOR_Y + 1.54, -5.18), 0.0, Color("#B0926E")],
		[Vector3(-1.92, FLOOR_Y + 1.54, -5.18), 0.0, Color("#9E805E")],
		[Vector3(-0.45, FLOOR_Y + 1.54, -5.18), 0.0, Color("#B0926E")],
		[Vector3(-0.02, FLOOR_Y + 1.54, -5.18), 0.0, Color("#88B0A0")],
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


func _make_medicine_cabinet_mesh(tall_to_ceiling: bool) -> ArrayMesh:
	var f := BuildingForge.new()
	var hw: float = 0.57
	var hd: float = 0.25
	var top_y: float = 2.80 if tall_to_ceiling else 1.96
	var body_m: StandardMaterial3D = BuildingForge.get_matte_mat("#DAE4DF", 0.96, 0.0)
	var green_m: StandardMaterial3D = BuildingForge.get_matte_mat("#2A6B54", 0.95, 0.0)
	var drw_m: StandardMaterial3D = BuildingForge.get_matte_mat("#C9D6D0", 0.95, 0.0)
	var pull_m: StandardMaterial3D = BuildingForge.get_matte_mat("#6E7D77", 0.88, 0.0)

	# Hộc ngăn kéo dưới Y ∈ [0.00, 0.86] + Vách hông/lưng/nóc khoang kệ mở Y ∈ [0.86, 1.96]
	f.box_minmax(Vector3(-hw, 0.00, -hd), Vector3(hw, 0.86, hd - 0.02), "body", body_m)
	for r: int in range(3):
		var y0: float = 0.08 + float(r) * 0.25
		for c: int in range(3):
			var cx: float = -0.35 + float(c) * 0.35
			f.box_minmax(Vector3(cx - 0.15, y0, hd - 0.02), Vector3(cx + 0.15, y0 + 0.21, hd), "drw", drw_m)
			f.box_minmax(Vector3(cx - 0.04, y0 + 0.10, hd), Vector3(cx + 0.04, y0 + 0.125, hd + 0.014), "pull", pull_m)

	f.box_minmax(Vector3(-hw, 0.86, -hd), Vector3(-hw + 0.05, top_y, hd), "body", body_m)
	f.box_minmax(Vector3(hw - 0.05, 0.86, -hd), Vector3(hw, top_y, hd), "body", body_m)
	f.box_minmax(Vector3(-hw + 0.05, 0.86, -hd), Vector3(hw - 0.05, top_y, -hd + 0.04), "body", body_m)
	for sy: float in [0.92, 1.36, 1.80]:
		f.box_minmax(Vector3(-hw + 0.05, sy - 0.015, -hd + 0.04), Vector3(hw - 0.05, sy + 0.015, hd - 0.01), "body", body_m)
	f.box_minmax(Vector3(-hw + 0.05, 1.82, hd - 0.03), Vector3(hw - 0.05, 1.96, hd), "grn", green_m)
	if tall_to_ceiling:
		f.box_minmax(Vector3(-hw + 0.05, 1.96, -hd + 0.04), Vector3(hw - 0.05, top_y, hd - 0.01), "drw", drw_m)
		f.box_minmax(Vector3(-hw, top_y - 0.08, hd), Vector3(hw, top_y, hd + 0.015), "grn", green_m)

	var built: Dictionary = f.commit_mesh()
	return built["mesh"]


func _make_warehouse_rack_mesh() -> ArrayMesh:
	var f := BuildingForge.new()
	var hw: float = 0.78
	var hd: float = 0.26
	var h: float = 1.80
	var post_m: StandardMaterial3D = BuildingForge.get_matte_mat("#4D5854", 0.90, 0.0)
	var deck_m: StandardMaterial3D = BuildingForge.get_matte_mat("#73807B", 0.94, 0.0)
	for c: Vector2 in [Vector2(-hw + 0.03, -hd + 0.03), Vector2(hw - 0.03, -hd + 0.03), Vector2(-hw + 0.03, hd - 0.03), Vector2(hw - 0.03, hd - 0.03)]:
		f.box_minmax(Vector3(c.x - 0.025, 0.00, c.y - 0.025), Vector3(c.x + 0.025, h, c.y + 0.025), "post", post_m)
	for ty: float in [0.38, 0.90, 1.42]:
		f.box_minmax(Vector3(-hw + 0.055, ty - 0.016, -hd + 0.01), Vector3(hw - 0.055, ty + 0.016, hd - 0.01), "deck", deck_m)
	var built: Dictionary = f.commit_mesh()
	return built["mesh"]


func _build_l_glass_counter_and_slots() -> void:
	# Quầy Kính Bán Thuốc Chữ L [0.40, FLOOR_Y, 0.35] có vách kính chắn giọt bắn + khe đưa thuốc + ngăn kéo đơn thuốc
	var f := BuildingForge.new()
	var body_m: StandardMaterial3D = BuildingForge.get_matte_mat("#D8E3DE", 0.96, 0.0)
	var top_m: StandardMaterial3D = BuildingForge.get_matte_mat("#E6EFEA", 0.95, 0.0)
	var green_m: StandardMaterial3D = BuildingForge.get_matte_mat("#266B53", 0.95, 0.0)
	var dark_m: StandardMaterial3D = BuildingForge.get_matte_mat("#8C9B95", 0.94, 0.0)
	var frame_m: StandardMaterial3D = BuildingForge.get_matte_mat("#7E8F89", 0.90, 0.0)
	var glass_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B6DCD2", 0.30, 0.0, "", 0.28)

	# Thân quầy ngang chính X ∈ [-1.70, 1.70], Z ∈ [-0.36, 0.38], mặt quầy Y ∈ [0.92, 0.97]
	f.box_minmax(Vector3(-1.72, 0.92, -0.38), Vector3(1.72, 0.97, 0.40), "top", top_m)
	f.box_minmax(Vector3(-1.70, 0.00, 0.30), Vector3(1.70, 0.92, 0.38), "body", body_m)
	f.box_minmax(Vector3(-1.70, 0.00, 0.38), Vector3(1.70, 0.14, 0.396), "grn", green_m)
	f.box_minmax(Vector3(-1.70, 0.78, 0.38), Vector3(1.70, 0.92, 0.396), "grn", green_m)
	f.box_minmax(Vector3(-1.70, 0.00, -0.36), Vector3(-1.62, 0.92, 0.30), "body", body_m)
	f.box_minmax(Vector3(1.62, 0.00, -0.36), Vector3(1.70, 0.92, 0.30), "body", body_m)
	f.box_minmax(Vector3(-1.62, 0.00, -0.35), Vector3(1.62, 0.14, 0.30), "dark", dark_m)
	f.box_minmax(Vector3(-1.62, 0.58, -0.35), Vector3(1.62, 0.62, 0.30), "dark", dark_m)
	f.box_minmax(Vector3(-0.04, 0.14, -0.35), Vector3(0.04, 0.92, 0.30), "dark", dark_m)

	# Nhánh chữ L bên phải X ∈ [1.02, 1.70], Z ∈ [-1.45, -0.36] (0% chồng mặt với nhánh chính!)
	f.box_minmax(Vector3(1.00, 0.92, -1.46), Vector3(1.72, 0.97, -0.38), "top", top_m)
	f.box_minmax(Vector3(1.02, 0.00, -1.45), Vector3(1.70, 0.92, -0.36), "body", body_m)
	f.box_minmax(Vector3(1.70, 0.00, -1.45), Vector3(1.716, 0.14, 0.38), "grn", green_m)

	# Vách kính chắn giọt bắn trên mặt quầy Y ∈ [0.97, 1.52], chừa khe giao thuốc giữa Y ∈ [0.97, 1.14]
	for px: float in [-1.56, -0.45, 0.45, 1.56]:
		f.box_minmax(Vector3(px - 0.02, 0.97, 0.24), Vector3(px + 0.02, 1.54, 0.28), "frm", frame_m)
	f.box_minmax(Vector3(-1.54, 0.97, 0.25), Vector3(-0.47, 1.50, 0.27), "glass", glass_m)
	f.box_minmax(Vector3(0.47, 0.97, 0.25), Vector3(1.54, 1.50, 0.27), "glass", glass_m)
	f.box_minmax(Vector3(-0.43, 1.14, 0.25), Vector3(0.43, 1.50, 0.27), "glass", glass_m)

	var built: Dictionary = f.commit_mesh()
	var c_body := StaticBody3D.new()
	c_body.position = Vector3(0.40, FLOOR_Y, 0.35)
	c_body.collision_layer = 1
	c_body.collision_mask = 0
	MeshBuilder.add_box_collider(c_body, Vector3(3.44, 0.10, 0.78), Vector3(0.0, 0.92, 0.01))
	MeshBuilder.add_box_collider(c_body, Vector3(3.40, 0.92, 0.14), Vector3(0.0, 0.46, 0.32))
	MeshBuilder.add_box_collider(c_body, Vector3(0.12, 0.92, 0.74), Vector3(-1.64, 0.46, 0.0))
	MeshBuilder.add_box_collider(c_body, Vector3(0.72, 0.97, 1.46), Vector3(1.36, 0.485, -0.73))
	var cmi := MeshInstance3D.new()
	cmi.mesh = built["mesh"]
	cmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	c_body.add_child(cmi)
	add_child(c_body)

	_attach_slots(c_body, [
		{"slot_id": "ph_counter_top_0", "label": "Mặt Quầy Phát Thuốc (Giữa)", "local_pos": Vector3(0.0, 0.97, 0.06)},
		{"slot_id": "ph_counter_top_1", "label": "Mặt Quầy Tư Vấn (Trái)", "local_pos": Vector3(-0.98, 0.97, 0.02)},
		{"slot_id": "ph_counter_top_2", "label": "Mặt Quầy Tư Vấn (Phải)", "local_pos": Vector3(0.98, 0.97, 0.02)},
		{"slot_id": "ph_counter_top_3", "label": "Mặt Quầy Chữ L", "local_pos": Vector3(1.36, 0.97, -0.88)},
	], true)

	drawer_slots_specs = [
		{"slot_id": "ph_counter_drawer_0", "label": "Ngăn Kéo Đơn Thuốc (Trái)", "local_pos": Vector3(-0.16, -0.06, -0.12)},
		{"slot_id": "ph_counter_drawer_1", "label": "Ngăn Kéo Đơn Thuốc (Phải)", "local_pos": Vector3(0.16, -0.06, -0.12)},
	]


func _build_vaccine_fridge_body_and_slots() -> void:
	# Tủ Lạnh Bảo Quản Vắc-Xin (2°C - 8°C) tại [4.56, FLOOR_Y, -0.55], rot_y = -PI/2 (cách tường Đông +4.96 đúng 0.07m)
	var f := BuildingForge.new()
	var hw: float = 0.56
	var h: float = 1.96
	var hd: float = 0.33
	var body_m: StandardMaterial3D = BuildingForge.get_matte_mat("#CFDCD7", 0.95, 0.0)
	var dark_m: StandardMaterial3D = BuildingForge.get_matte_mat("#354540", 0.94, 0.0)
	var inner_m: StandardMaterial3D = BuildingForge.get_matte_mat("#EAF2EF", 0.95, 0.0)
	var shelf_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B5C4BE", 0.88, 0.0)
	var hdr_m: StandardMaterial3D = BuildingForge.get_matte_mat("#1F6E54", 0.94, 0.0, "", 1.0, "#247D60", 0.45)
	var cyan_m: StandardMaterial3D = BuildingForge.get_matte_mat("#67E8F9", 0.90, 0.0, "", 1.0, "#22D3EE", 0.75)

	f.box_minmax(Vector3(-hw, 0.00, -hd), Vector3(hw, 0.38, hd), "dark", dark_m)
	f.box_minmax(Vector3(-hw, h - 0.26, -hd), Vector3(hw, h, hd + 0.02), "dark", dark_m)
	f.box_minmax(Vector3(-hw, 0.38, -hd), Vector3(-hw + 0.07, h - 0.26, hd), "body", body_m)
	f.box_minmax(Vector3(hw - 0.07, 0.38, -hd), Vector3(hw, h - 0.26, hd), "body", body_m)
	f.box_minmax(Vector3(-hw + 0.07, 0.38, -hd), Vector3(hw - 0.07, h - 0.26, -hd + 0.07), "in", inner_m)
	f.box_minmax(Vector3(-hw + 0.05, h - 0.22, hd + 0.02), Vector3(hw - 0.05, h - 0.04, hd + 0.032), "hdr", hdr_m)
	f.box_minmax(Vector3(hw - 0.20, 0.31, hd), Vector3(hw - 0.11, 0.34, hd + 0.012), "cyan", cyan_m)
	for ty: float in [0.46, 0.94, 1.40]:
		f.box_minmax(Vector3(-hw + 0.072, ty - 0.011, -hd + 0.072), Vector3(hw - 0.072, ty + 0.011, hd - 0.06), "sh", shelf_m)

	var built: Dictionary = f.commit_mesh()
	var vf_root := StaticBody3D.new()
	vf_root.position = Vector3(4.56, FLOOR_Y, -0.55)
	vf_root.rotation.y = -PI * 0.5
	vf_root.collision_layer = 1
	vf_root.collision_mask = 0
	MeshBuilder.add_box_collider(vf_root, Vector3(1.12, 0.40, 0.66), Vector3(0.0, 0.20, 0.0))
	MeshBuilder.add_box_collider(vf_root, Vector3(1.12, h, 0.12), Vector3(0.0, h * 0.5, -hd + 0.06))
	MeshBuilder.add_box_collider(vf_root, Vector3(0.09, h, 0.66), Vector3(-hw + 0.045, h * 0.5, 0.0))
	MeshBuilder.add_box_collider(vf_root, Vector3(0.09, h, 0.66), Vector3(hw - 0.045, h * 0.5, 0.0))
	var vmi := MeshInstance3D.new()
	vmi.mesh = built["mesh"]
	vmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	vf_root.add_child(vmi)
	add_child(vf_root)

	vaccine_slots_group = _attach_slots(
		vf_root,
		_build_tier_slots("ph_vaccine", "Tủ Vắc-Xin", [0.48, 0.96, 1.42], 0.30, 0.04),
		state.is_fixture_open("ph_vaccine_fridge")
	)


func _build_waiting_area_backroom_and_posters() -> void:
	var f := BuildingForge.new()
	var body_s := StaticBody3D.new()
	body_s.collision_layer = 1
	body_s.collision_mask = 0
	add_child(body_s)

	var steel_m: StandardMaterial3D = BuildingForge.get_matte_mat("#6C7A75", 0.90, 0.0)
	var seat_m: StandardMaterial3D = BuildingForge.get_matte_mat("#2A785D", 0.95, 0.0)
	var white_m: StandardMaterial3D = BuildingForge.get_matte_mat("#E4ECE8", 0.96, 0.0)
	var yel_m: StandardMaterial3D = BuildingForge.get_matte_mat("#CFA42D", 0.95, 0.0)
	var wood_t: StandardMaterial3D = BuildingForge.get_matte_mat("#6E5846", 0.96, 0.0)
	var wood_l: StandardMaterial3D = BuildingForge.get_matte_mat("#524033", 0.96, 0.0)
	var cab_s: StandardMaterial3D = BuildingForge.get_matte_mat("#7A8F88", 0.92, 0.0)
	var red_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B8403A", 0.95, 0.0)
	var blue_m: StandardMaterial3D = BuildingForge.get_matte_mat("#2C6994", 0.95, 0.0)
	var org_m: StandardMaterial3D = BuildingForge.get_matte_mat("#BF6730", 0.95, 0.0)

	# 1. Băng ghế chờ 3 chỗ (2.05, FLOOR_Y, 4.95)
	var bp := Vector3(2.05, FLOOR_Y, 4.95)
	f.box_minmax(bp + Vector3(-0.88, 0.35, -0.04), bp + Vector3(0.88, 0.41, 0.04), "st", steel_m)
	for lx: float in [-0.72, 0.72]:
		f.box_minmax(bp + Vector3(lx - 0.05, 0.00, -0.26), bp + Vector3(lx + 0.05, 0.05, 0.26), "st", steel_m)
		f.box_minmax(bp + Vector3(lx - 0.03, 0.05, -0.03), bp + Vector3(lx + 0.03, 0.35, 0.03), "st", steel_m)
	for sx: float in [-0.58, 0.0, 0.58]:
		f.box_minmax(bp + Vector3(sx - 0.23, 0.41, -0.22), bp + Vector3(sx + 0.23, 0.46, 0.22), "seat", seat_m)
		f.box_minmax(bp + Vector3(sx - 0.22, 0.46, 0.18), bp + Vector3(sx + 0.22, 0.84, 0.22), "seat", seat_m)
	MeshBuilder.add_box_collider(body_s, Vector3(1.80, 0.84, 0.54), bp + Vector3(0.0, 0.42, 0.0))

	# 2. Bàn máy đo huyết áp + Cân sức khỏe (3.85, FLOOR_Y, 4.95) & Kệ tờ rơi + Thùng rác y tế vàng (0.35, FLOOR_Y, 4.98)
	var tp := Vector3(3.85, FLOOR_Y, 4.95)
	f.box_minmax(tp + Vector3(-0.50, 0.66, -0.28), tp + Vector3(0.22, 0.70, 0.28), "wh", white_m, body_s)
	for c: Vector2 in [Vector2(-0.44, -0.22), Vector2(0.16, -0.22), Vector2(-0.44, 0.22), Vector2(0.16, 0.22)]:
		f.box_minmax(tp + Vector3(c.x - 0.02, 0.00, c.y - 0.02), tp + Vector3(c.x + 0.02, 0.66, c.y + 0.02), "st", steel_m)
	f.box_minmax(tp + Vector3(-0.26, 0.70, -0.10), tp + Vector3(-0.02, 0.81, 0.10), "wh", white_m)
	f.box_minmax(tp + Vector3(-0.01, 0.70, -0.05), tp + Vector3(0.11, 0.79, 0.05), "bl", blue_m)
	f.box_minmax(tp + Vector3(0.26, 0.00, -0.16), tp + Vector3(0.58, 0.045, 0.16), "wh", white_m)

	var lp := Vector3(0.35, FLOOR_Y, 4.98)
	f.box_minmax(lp + Vector3(-0.40, 0.00, -0.16), lp + Vector3(-0.06, 0.04, 0.16), "st", steel_m)
	f.box_minmax(lp + Vector3(-0.26, 0.04, -0.04), lp + Vector3(-0.20, 1.12, 0.02), "st", steel_m)
	f.box_minmax(lp + Vector3(-0.37, 0.50, 0.02), lp + Vector3(-0.09, 0.68, 0.06), "seat", seat_m)
	f.box_minmax(lp + Vector3(-0.37, 0.80, 0.02), lp + Vector3(-0.09, 0.98, 0.06), "bl", blue_m)
	f.box_minmax(lp + Vector3(0.12, 0.00, -0.15), lp + Vector3(0.42, 0.54, 0.15), "yel", yel_m)
	MeshBuilder.add_box_collider(body_s, Vector3(0.92, 1.12, 0.44), lp + Vector3(0.0, 0.56, 0.0))

	# 3. Ba Áp phích Y Tế dán cách mặt trong tường 0.016m (0% Z-fighting)
	f.box_minmax(Vector3(4.934, 1.20, 3.35), Vector3(4.944, 2.24, 4.07), "wh", white_m)
	f.box_minmax(Vector3(4.928, 1.98, 3.39), Vector3(4.934, 2.20, 4.03), "seat", seat_m)
	f.box_minmax(Vector3(4.934, 1.20, 0.45), Vector3(4.944, 2.24, 1.17), "wh", white_m)
	f.box_minmax(Vector3(4.928, 1.98, 0.49), Vector3(4.934, 2.20, 1.13), "bl", blue_m)
	f.box_minmax(Vector3(-3.36, 1.20, -2.464), Vector3(-2.64, 2.24, -2.454), "wh", white_m)
	f.box_minmax(Vector3(-3.32, 1.98, -2.454), Vector3(-2.68, 2.20, -2.448), "org", org_m)

	# 4. Bàn Dược Sĩ (3.10, FLOOR_Y, -5.00), Tủ Sắt Thuốc Độc Chữ Thập Đỏ (4.62, FLOOR_Y, -3.70) & Thùng Rác Phân Loại
	var dp := Vector3(3.10, FLOOR_Y, -5.00)
	f.box_minmax(dp + Vector3(-0.86, 0.75, -0.42), dp + Vector3(0.86, 0.80, 0.42), "wt", wood_t)
	for leg: Vector2 in [Vector2(-0.76, -0.34), Vector2(0.76, -0.34), Vector2(-0.76, 0.34), Vector2(0.76, 0.34)]:
		f.box_minmax(dp + Vector3(leg.x - 0.035, 0.00, leg.y - 0.035), dp + Vector3(leg.x + 0.035, 0.75, leg.y + 0.035), "wl", wood_l)
	f.box_minmax(dp + Vector3(-0.54, 0.80, -0.06), dp + Vector3(-0.16, 0.825, 0.22), "seat", seat_m)
	f.box_minmax(dp + Vector3(-0.28, 0.00, 0.52), dp + Vector3(0.10, 0.46, 0.86), "seat", seat_m)
	MeshBuilder.add_box_collider(body_s, Vector3(1.74, 0.80, 0.86), dp + Vector3(0.0, 0.40, 0.0))

	var cp := Vector3(4.62, FLOOR_Y, -3.70)
	f.box_minmax(cp + Vector3(-0.25, 0.00, -0.55), cp + Vector3(0.25, 1.92, 0.55), "cab", cab_s, body_s)
	f.box_minmax(cp + Vector3(-0.262, 1.38, -0.35), cp + Vector3(-0.25, 1.44, -0.17), "red", red_m)
	f.box_minmax(cp + Vector3(-0.262, 1.32, -0.29), cp + Vector3(-0.25, 1.50, -0.23), "red", red_m)

	f.box_minmax(Vector3(-4.76, FLOOR_Y, -5.52), Vector3(-4.42, FLOOR_Y + 0.60, -5.18), "seat", seat_m, body_s)
	f.box_minmax(Vector3(-4.36, FLOOR_Y, -5.52), Vector3(-4.02, FLOOR_Y + 0.60, -5.18), "yel", yel_m, body_s)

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
