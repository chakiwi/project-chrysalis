class_name GasStationMechanics
extends Node3D

# Cơ chế động & tương tác Trạm Xăng 24H:
# - 2 Cửa cuốn mặt tiền, 3 Cửa bản lề khung 0.28m (±0.02m chống Z-fighting)
# - Cánh kính 2 Tủ mát + Máy bán nước tự động 24H, Ngăn kéo trượt quầy thu ngân
# - Cụm 2 Công tắc điện (Đèn mái che trụ bơm + Đèn nhà điều hành, tổng đúng 2 OmniLight3D dịu không đổ bóng)
# - Radio phòng trực, Đèn bàn trực, 2 Thùng vật lý cầm/ném & 1 Rương dự trữ mở UI Inventory
const FLOOR_Y: float = 0.04

var state: GameState
var _fa_slots: SlotItemVisuals.DirectSlotGroup
var _fb_slots: SlotItemVisuals.DirectSlotGroup
var _vm_slots: SlotItemVisuals.DirectSlotGroup

var _glass_doors: Dictionary = {} # fixture_id -> AnimatableBody3D
var _glass_angles: Dictionary = {"gs_fridge_a": 0.0, "gs_fridge_b": 0.0, "gs_vending_01": 0.0}
var _glass_hovers: Dictionary = {} # fixture_id -> StandardMaterial3D

var _drawer_body: AnimatableBody3D
var _drawer_slots: SlotItemVisuals.DirectSlotGroup
var _drawer_hover_mat: StandardMaterial3D
var _drawer_slide: float = 0.0

var _sw_canopy_area: Area3D
var _sw_shop_area: Area3D
var _led_canopy: StandardMaterial3D
var _led_shop: StandardMaterial3D
var _canopy_omni: OmniLight3D
var _shop_omni: OmniLight3D

var _radio_area: Area3D
var _radio_hover_mat: StandardMaterial3D
var _radio_dial_mat: StandardMaterial3D
var _radio_needle: MeshInstance3D

var _lamp_area: Area3D
var _lamp_hover_mat: StandardMaterial3D
var _lamp_shade_mat: StandardMaterial3D


func setup(
	game_state: GameState,
	fa_slots: SlotItemVisuals.DirectSlotGroup,
	fb_slots: SlotItemVisuals.DirectSlotGroup,
	vm_slots: SlotItemVisuals.DirectSlotGroup,
	drawer_slot_specs: Array,
	dyn_group: DynamicPropsGroup
) -> void:
	state = game_state
	_fa_slots = fa_slots
	_fb_slots = fb_slots
	_vm_slots = vm_slots

	_build_shutters_and_doors()
	_build_cooler_and_vending_doors()
	_build_sliding_drawer(drawer_slot_specs)
	_build_dual_light_switches_and_omnis()
	_build_office_radio_lamp_chest_and_crates(dyn_group)

	state.fixture_changed.connect(_on_fixture_changed)
	state.lighting_mode_changed.connect(_on_lighting_changed)
	state.radio_frequency_changed.connect(_on_radio_freq_changed)
	state.hovered_target_changed.connect(_on_hovered_changed)

	_apply_lights()
	_apply_office_lamp()
	_apply_radio_visual()
	_update_all_metas()


func _physics_process(delta: float) -> void:
	if state == null:
		return
	var dt: float = minf(delta, 0.05)

	for fid: String in _glass_doors.keys():
		var g_body: AnimatableBody3D = _glass_doors[fid]
		var target_a: float = (PI * 0.62) if state.is_fixture_open(fid) else 0.0
		var cur_a: float = float(_glass_angles[fid])
		if not is_equal_approx(cur_a, target_a):
			cur_a = lerpf(cur_a, target_a, 1.0 - exp(-8.5 * dt))
			_glass_angles[fid] = cur_a
			g_body.rotation.y = cur_a

	var target_ds: float = -0.35 if state.is_fixture_open("gs_cashier_drawer") else 0.0
	if not is_equal_approx(_drawer_slide, target_ds) and _drawer_body != null:
		_drawer_slide = lerpf(_drawer_slide, target_ds, 1.0 - exp(-10.0 * dt))
		_drawer_body.position.z = -2.13 + _drawer_slide


func _build_shutters_and_doors() -> void:
	# 2 Cửa cuốn ngoài Z = -0.32 (lô cuốn Z >= -0.47 ngoài mặt tường -0.50, công tắc gắn đúng vào 2 mảng tường đặc)
	var sh_w := InteractiveFixtures.RollerShutterFixture.new()
	add_child(sh_w)
	sh_w.setup(state, "gs_shutter_window", Vector3(-2.94, FLOOR_Y, -0.32), 3.56, 2.50, "Cửa Cuốn Vách Kính Trạm Xăng", -1.0)

	var sh_d := InteractiveFixtures.RollerShutterFixture.new()
	add_child(sh_d)
	sh_d.setup(state, "gs_shutter_door", Vector3(1.08, FLOOR_Y, -0.32), 3.48, 2.50, "Cửa Cuốn Lối Vào Trạm Xăng", 1.0)

	var f_door := GasStationBuilding.GasDoor.new()
	add_child(f_door)
	f_door.setup(state, "gs_front_door", "Cửa Kính Cửa Hàng Trạm Xăng", Vector3(0.0, FLOOR_Y, -0.62), 1.32, 2.20, true, "#244E7C", "gs_shutter_door")

	var b_door := GasStationBuilding.GasDoor.new()
	add_child(b_door)
	b_door.setup(state, "gs_back_door", "Cửa Phòng Trực & Kho Trạm Xăng", Vector3(2.20, FLOOR_Y, -6.00), 1.16, 2.20, false, "#69503C")

	var r_door := GasStationBuilding.GasDoor.new()
	add_child(r_door)
	r_door.setup(state, "gs_rear_exit_locked", "Cửa Sắt Thoát Hiểm Sau Trạm", Vector3(-2.20, FLOOR_Y, -8.98), 1.16, 2.20, false, "#464D54", "", "Cửa sắt phía sau đã bị chèn thanh gỗ và khóa chốt từ bên trong.")


func _build_cooler_and_vending_doors() -> void:
	_spawn_glass_door("gs_fridge_a", Vector3(5.14, FLOOR_Y, -2.35), -PI * 0.5, 1.24, "#245488")
	_spawn_glass_door("gs_fridge_b", Vector3(5.14, FLOOR_Y, -4.15), -PI * 0.5, 1.24, "#B85A26")
	_spawn_glass_door("gs_vending_01", Vector3(4.35, 0.00, -0.06), 0.0, 1.12, "#1D4E7A")


func _spawn_glass_door(fid: String, pos: Vector3, rot_y: float, w: float, frame_hex: String) -> void:
	var pivot := Node3D.new()
	pivot.position = pos
	pivot.rotation.y = rot_y
	add_child(pivot)

	var dw: float = w - 0.08
	var dh: float = 1.30
	var g_body := AnimatableBody3D.new()
	g_body.sync_to_physics = true
	g_body.position = Vector3(w * 0.5 - 0.04, 1.09, 0.33)
	g_body.collision_layer = 1
	g_body.collision_mask = 0
	pivot.add_child(g_body)
	MeshBuilder.add_box_collider(g_body, Vector3(dw, dh, 0.045), Vector3(-dw * 0.5, 0.0, 0.022))

	var h_mat: StandardMaterial3D = MeshBuilder.make_unique_material(frame_hex, 0.92, 0.0)
	h_mat.metallic_specular = 0.0
	var gl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B0D0DE", 0.28, 0.0, "", 0.28)
	var hdl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B4BEC6", 0.86, 0.0)

	MeshBuilder.add_box(g_body, Vector3(dw - 0.10, dh - 0.10, 0.02), Vector3(-dw * 0.5, 0.0, 0.02), gl_m, false)
	for fx: float in [-dw + 0.026, -0.026]:
		MeshBuilder.add_box(g_body, Vector3(0.052, dh, 0.042), Vector3(fx, 0.0, 0.022), h_mat, false)
	for fy: float in [dh * 0.5 - 0.026, -dh * 0.5 + 0.026]:
		MeshBuilder.add_box(g_body, Vector3(dw, 0.052, 0.042), Vector3(-dw * 0.5, fy, 0.022), h_mat, false)
	MeshBuilder.add_cylinder(g_body, 0.014, 0.014, 0.42, Vector3(-dw + 0.04, 0.0, 0.07), hdl_m, 10, false)

	_glass_doors[fid] = g_body
	_glass_hovers[fid] = h_mat


func _build_sliding_drawer(drawer_slot_specs: Array) -> void:
	_drawer_body = AnimatableBody3D.new()
	_drawer_body.sync_to_physics = true
	_drawer_body.position = Vector3(-3.16, FLOOR_Y + 0.76, -2.13)
	_drawer_body.collision_layer = 1
	_drawer_body.collision_mask = 0
	add_child(_drawer_body)
	MeshBuilder.add_box_collider(_drawer_body, Vector3(0.74, 0.22, 0.06), Vector3(0.0, 0.01, -0.35))

	_drawer_hover_mat = MeshBuilder.make_unique_material("#7A5E47", 0.95, 0.0)
	_drawer_hover_mat.metallic_specular = 0.0
	var tray_m: StandardMaterial3D = BuildingForge.get_matte_mat("#543F2F", 0.96, 0.0)
	var hdl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#A8B0B8", 0.88, 0.0)

	MeshBuilder.add_box(_drawer_body, Vector3(0.68, 0.026, 0.54), Vector3(0.0, -0.08, -0.05), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.028, 0.14, 0.54), Vector3(-0.33, -0.01, -0.05), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.028, 0.14, 0.54), Vector3(0.33, -0.01, -0.05), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.68, 0.14, 0.028), Vector3(0.0, -0.01, 0.21), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.74, 0.22, 0.038), Vector3(0.0, 0.01, -0.35), _drawer_hover_mat, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.18, 0.024, 0.022), Vector3(0.0, 0.01, -0.382), hdl_m, false)

	_drawer_slots = SlotItemVisuals.DirectSlotGroup.new()
	_drawer_body.add_child(_drawer_slots)
	_drawer_slots.setup(state, drawer_slot_specs, state.is_fixture_open("gs_cashier_drawer"))


func _build_dual_light_switches_and_omnis() -> void:
	# Bảng 2 Công Tắc Điện cách mặt trong tường mặt tiền (-0.74) đúng 0.016m (tại trụ -0.92)
	var plate_m: StandardMaterial3D = BuildingForge.get_matte_mat("#E6E2D8", 0.96, 0.0)
	_led_canopy = MeshBuilder.make_unique_material("#34D399", 0.90, 0.0)
	_led_canopy.metallic_specular = 0.0
	_led_shop = MeshBuilder.make_unique_material("#34D399", 0.90, 0.0)
	_led_shop.metallic_specular = 0.0

	var p_base := Vector3(-0.92, FLOOR_Y + 1.26, -0.768)
	MeshBuilder.add_box(self, Vector3(0.16, 0.28, 0.024), p_base, plate_m, false)
	MeshBuilder.add_box(self, Vector3(0.08, 0.06, 0.014), p_base + Vector3(0.0, 0.06, -0.019), _led_canopy, false)
	MeshBuilder.add_box(self, Vector3(0.08, 0.06, 0.014), p_base + Vector3(0.0, -0.06, -0.019), _led_shop, false)
	_sw_canopy_area = MeshBuilder.add_interact_area(self, Vector3(0.24, 0.12, 0.16), p_base + Vector3(0.0, 0.06, -0.02), {})
	_sw_shop_area = MeshBuilder.add_interact_area(self, Vector3(0.24, 0.12, 0.16), p_base + Vector3(0.0, -0.06, -0.02), {})

	# ĐÚNG 2 ĐÈN OMNILIGHT3D DỊU NHẸ (0.40–0.56, không đổ bóng): 1 dưới mái che trụ bơm + 1 trong nhà điều hành
	_canopy_omni = OmniLight3D.new()
	_canopy_omni.position = Vector3(0.0, 3.65, 5.20)
	_canopy_omni.light_color = Color("#FFE8BE")
	_canopy_omni.light_energy = 0.52
	_canopy_omni.omni_range = 12.2
	_canopy_omni.shadow_enabled = false
	add_child(_canopy_omni)

	_shop_omni = OmniLight3D.new()
	_shop_omni.position = Vector3(0.0, 2.94, -4.40)
	_shop_omni.light_color = Color("#FFF0D6")
	_shop_omni.light_energy = 0.48
	_shop_omni.omni_range = 10.6
	_shop_omni.shadow_enabled = false
	add_child(_shop_omni)


func _build_office_radio_lamp_chest_and_crates(dyn_group: DynamicPropsGroup) -> void:
	# 1. Radio Phòng Trực (0.05, FLOOR_Y + 0.81, -8.12)
	var r_root := Node3D.new()
	r_root.position = Vector3(0.05, FLOOR_Y + 0.81, -8.12)
	r_root.rotation.y = 0.14
	add_child(r_root)
	_radio_hover_mat = MeshBuilder.make_unique_material("#453930", 0.95, 0.0)
	_radio_hover_mat.metallic_specular = 0.0
	_radio_dial_mat = MeshBuilder.make_unique_material("#F5DEB3", 0.92, 0.0)
	_radio_dial_mat.metallic_specular = 0.0
	var ndl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#C94436", 0.94, 0.0)
	var ant_m: StandardMaterial3D = BuildingForge.get_matte_mat("#8C96A0", 0.88, 0.0)

	MeshBuilder.add_box(r_root, Vector3(0.40, 0.24, 0.17), Vector3(0.0, 0.13, 0.0), _radio_hover_mat, false)
	MeshBuilder.add_box(r_root, Vector3(0.32, 0.032, 0.006), Vector3(0.0, 0.20, 0.088), _radio_dial_mat, false)
	_radio_needle = MeshBuilder.add_box(r_root, Vector3(0.005, 0.03, 0.004), Vector3(0.0, 0.20, 0.092), ndl_m, false)
	MeshBuilder.add_cylinder(r_root, 0.005, 0.007, 0.36, Vector3(-0.14, 0.40, -0.04), ant_m, 8, false, Vector3(0.0, 0.0, -0.26))
	_radio_area = MeshBuilder.add_interact_area(r_root, Vector3(0.46, 0.34, 0.24), Vector3(0.0, 0.14, 0.0), {})

	# 2. Đèn Bàn Phòng Trực (0.80, FLOOR_Y + 0.81, -8.18) dùng emission nhẹ để giữ tổng <= 2 OmniLight3D
	var l_root := Node3D.new()
	l_root.position = Vector3(0.80, FLOOR_Y + 0.81, -8.18)
	add_child(l_root)
	_lamp_hover_mat = MeshBuilder.make_unique_material("#343A40", 0.92, 0.0)
	_lamp_hover_mat.metallic_specular = 0.0
	_lamp_shade_mat = MeshBuilder.make_unique_material("#1E4E7A", 0.94, 0.0)
	_lamp_shade_mat.metallic_specular = 0.0
	MeshBuilder.add_cylinder(l_root, 0.11, 0.12, 0.036, Vector3(0.0, 0.018, 0.0), _lamp_hover_mat, 12, false)
	MeshBuilder.add_cylinder(l_root, 0.016, 0.018, 0.36, Vector3(0.0, 0.21, 0.0), _lamp_hover_mat, 8, false)
	MeshBuilder.add_cylinder(l_root, 0.04, 0.13, 0.15, Vector3(-0.05, 0.41, 0.0), _lamp_shade_mat, 12, false, Vector3(0.0, 0.0, 0.38))
	_lamp_area = MeshBuilder.add_interact_area(l_root, Vector3(0.32, 0.52, 0.32), Vector3(-0.02, 0.24, 0.0), {})

	# 3. Rương Dự Trữ Trạm Xăng 24H (Kiểu 2 mở UI Inventory) + 2 Thùng Nhớt/Hàng Tiện Ích Cầm/Ném
	state.register_container("chest_gas_station_01", "Rương Dự Trữ Trạm Xăng 24H", 12, [
		state.make_catalog_instance("gsc_1", "water_bottle_pure"),
		state.make_catalog_instance("gsc_2", "dry_biscuits"),
		state.make_catalog_instance("gsc_3", "duct_tape_roll"),
		state.make_catalog_instance("gsc_4", "aa_battery_pack"),
		state.make_catalog_instance("gsc_5", "backup_flashlight"),
	])
	var chest := StorageChestProp.new()
	add_child(chest)
	chest.setup(state, "chest_gas_station_01", Vector3(4.65, FLOOR_Y, -8.20))
	chest.rotation.y = PI

	if dyn_group != null:
		var crates: Array = [
			{"id": "gs_box_oil_01", "name": "Thùng Nhớt Xe Máy 4T #1", "shape": "carton_box", "color": "#3B5C7A", "accentColor": "#25394D", "dimensions": [0.48, 0.36, 0.40], "mass": 2.0, "lp": Vector3(-1.75, FLOOR_Y + 0.24, -8.05)},
			{"id": "gs_box_snack_02", "name": "Thùng Hàng Tiện Ích #2", "shape": "carton_box", "color": "#9C7852", "accentColor": "#5E432A", "dimensions": [0.50, 0.38, 0.44], "mass": 2.0, "lp": Vector3(-1.10, FLOOR_Y + 0.25, -8.15)},
		]
		for sp_var: Variant in crates:
			var sp: Dictionary = sp_var
			dyn_group.spawn_custom_prop(sp, global_transform * Transform3D(Basis.IDENTITY, sp["lp"]))


func _on_fixture_changed(fid: String, is_open: bool) -> void:
	if fid == "gs_fridge_a" and _fa_slots != null:
		_fa_slots.set_accessible(is_open)
	elif fid == "gs_fridge_b" and _fb_slots != null:
		_fb_slots.set_accessible(is_open)
	elif fid == "gs_vending_01" and _vm_slots != null:
		_vm_slots.set_accessible(is_open)
	elif fid == "gs_cashier_drawer" and _drawer_slots != null:
		_drawer_slots.set_accessible(is_open)
	elif fid == "gs_canopy_lights" or fid == "gs_store_lights":
		_apply_lights()
	elif fid == "gs_office_lamp":
		_apply_office_lamp()
	_update_all_metas()


func _on_lighting_changed(_mode: String) -> void:
	_apply_lights()


func _apply_lights() -> void:
	var c_on: bool = state.is_fixture_open("gs_canopy_lights")
	var s_on: bool = state.is_fixture_open("gs_store_lights")
	var is_night: bool = (state.lighting_mode == "night_neon")
	_canopy_omni.visible = c_on
	_shop_omni.visible = s_on
	_canopy_omni.light_energy = 0.56 if is_night else 0.40
	_shop_omni.light_energy = 0.50 if is_night else 0.38
	for pair: Array in [[_led_canopy, c_on], [_led_shop, s_on]]:
		var m: StandardMaterial3D = pair[0]
		var col: Color = Color("#34D399") if bool(pair[1]) else Color("#F59E0B")
		m.albedo_color = col
		m.emission_enabled = true
		m.emission = col
		m.emission_energy_multiplier = 0.75


func _apply_office_lamp() -> void:
	var on: bool = state.is_fixture_open("gs_office_lamp")
	_lamp_shade_mat.emission_enabled = on
	_lamp_shade_mat.emission = Color("#FFB85C")
	_lamp_shade_mat.emission_energy_multiplier = 0.55 if on else 0.0


func _apply_radio_visual() -> void:
	if _radio_needle == null:
		return
	var target_f: float = float((state.db.get("radioConfig", {}) as Dictionary).get("targetFreq", 94.5))
	var locked: bool = (absf(state.radio_frequency - target_f) <= 0.3)
	var ratio: float = clampf((state.radio_frequency - 88.0) / 20.0, 0.0, 1.0)
	_radio_needle.position.x = (ratio - 0.5) * (0.32 * 0.86)
	_radio_dial_mat.emission_enabled = true
	_radio_dial_mat.emission = Color("#52E088") if locked else Color("#E0A94F")
	_radio_dial_mat.emission_energy_multiplier = 0.95 if locked else 0.45


func _update_all_metas() -> void:
	var labels: Dictionary = {
		"gs_fridge_a": "Tủ Mát Nước Giải Khát #1",
		"gs_fridge_b": "Tủ Mát Nước Tăng Lực #2",
		"gs_vending_01": "Máy Bán Nước Tự Động 24H",
	}
	for fid: String in labels.keys():
		if _glass_doors.has(fid):
			var io: bool = state.is_fixture_open(fid)
			var g_body: AnimatableBody3D = _glass_doors[fid]
			g_body.set_meta("interact_target", {"id": fid, "label": str(labels[fid]), "actionHint": "Nhấn [E] để %s %s" % ["đóng" if io else "mở", str(labels[fid])], "kind": "toggle_fixture", "payload": {"fixtureId": fid, "sfx": "door"}})

	var dr_o: bool = state.is_fixture_open("gs_cashier_drawer")
	_drawer_body.set_meta("interact_target", {"id": "gs_cashier_drawer", "label": "Ngăn Kéo Thu Ngân Trạm Xăng", "actionHint": "Nhấn [E] để %s Ngăn Kéo Thu Ngân" % ("đóng" if dr_o else "kéo mở"), "kind": "toggle_fixture", "payload": {"fixtureId": "gs_cashier_drawer", "sfx": "drawer"}})
	var co: bool = state.is_fixture_open("gs_canopy_lights")
	_sw_canopy_area.set_meta("interact_target", {"id": "gs_sw_canopy", "label": "Công Tắc Đèn Mái Che Trụ Bơm", "actionHint": "Nhấn [E] để %s Đèn Mái Che & Bảng Giá 24H" % ("tắt" if co else "bật"), "kind": "toggle_fixture", "payload": {"fixtureId": "gs_canopy_lights", "sfx": "click"}})
	var so: bool = state.is_fixture_open("gs_store_lights")
	_sw_shop_area.set_meta("interact_target", {"id": "gs_sw_shop", "label": "Công Tắc Đèn Nhà Điều Hành", "actionHint": "Nhấn [E] để %s Đèn Trần Nhà Điều Hành" % ("tắt" if so else "bật"), "kind": "toggle_fixture", "payload": {"fixtureId": "gs_store_lights", "sfx": "click"}})
	_radio_area.set_meta("interact_target", {"id": "gs_backroom_radio", "label": "Máy Radio Trực Trạm Xăng", "actionHint": "Nhấn [E] dò sóng Radio (%.1f MHz)" % state.radio_frequency, "kind": "open_radio"})
	var lo: bool = state.is_fixture_open("gs_office_lamp")
	_lamp_area.set_meta("interact_target", {"id": "gs_office_lamp", "label": "Đèn Bàn Phòng Trực", "actionHint": "Nhấn [E] để %s Đèn Bàn Phòng Trực" % ("tắt" if lo else "bật"), "kind": "toggle_fixture", "payload": {"fixtureId": "gs_office_lamp", "sfx": "click"}})


func _on_radio_freq_changed(_freq: float) -> void:
	_apply_radio_visual()
	_update_all_metas()


func _on_hovered_changed(target: Dictionary) -> void:
	var hid: String = str(target.get("id", ""))
	for fid: String in _glass_hovers.keys():
		MeshBuilder.set_hover_emission(_glass_hovers[fid], hid == fid, "#5C4626", 0.48)
	MeshBuilder.set_hover_emission(_drawer_hover_mat, hid == "gs_cashier_drawer", "#5C4626", 0.48)
	MeshBuilder.set_hover_emission(_radio_hover_mat, hid == "gs_backroom_radio", "#5C4626", 0.50)
	MeshBuilder.set_hover_emission(_lamp_hover_mat, hid == "gs_office_lamp", "#5C4626", 0.50)
