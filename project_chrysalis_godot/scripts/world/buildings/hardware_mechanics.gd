class_name HardwareMechanics
extends Node3D

# Cơ chế động Tiệm VLXD & Kim Khí Minh Tâm:
# 1. Cửa cuốn xưởng rộng 4.60m trượt gọn trong ray 0.28m + Bảng Công Tắc Điện Xưởng 3 Nút (trong & ngoài)
# 2. Cửa gỗ kho sau khung 0.28m (±0.02m chống Z-fighting) mở 2 chiều
# 3. Ngăn kéo quầy bọc tôn trượt êm (2 Slot 3D), Đèn kẹp bàn thợ, 2 Đèn xưởng dịu & 2 Rương kho mở UI Inventory
const FLOOR_Y: float = 0.04
const SHUTTER_W: float = 4.60
const SHUTTER_H: float = 2.54
const SLAT_COUNT: int = 15

var state: GameState

var _slats: Array[MeshInstance3D] = []
var _bottom_bar: MeshInstance3D
var _coil_drum: MeshInstance3D
var _shutter_blocker: AnimatableBody3D
var _shutter_col: CollisionShape3D
var _shutter_hover_mats: Array[StandardMaterial3D] = []
var _shutter_ratio: float = 1.0

var _back_door_leaf: AnimatableBody3D
var _back_door_hover: StandardMaterial3D
var _back_door_angle: float = 0.0
var _back_door_sign: float = 1.0
var _back_door_prev: bool = false

var _drawer_body: AnimatableBody3D
var _drawer_slots: SlotItemVisuals.DirectSlotGroup
var _drawer_hover_mat: StandardMaterial3D
var _drawer_slide: float = 0.0

# Bảng công tắc xưởng 3 nút (Cửa cuốn / Cầu dao đèn xưởng / Đèn bàn thợ) gắn 2 mặt trong & ngoài
var _btn_shutter_areas: Array[Area3D] = []
var _btn_lights_areas: Array[Area3D] = []
var _btn_work_areas: Array[Area3D] = []
var _led_shutter_mat: StandardMaterial3D
var _led_lights_mat: StandardMaterial3D
var _led_work_mat: StandardMaterial3D

var _sales_omni: OmniLight3D
var _back_omni: OmniLight3D

var _work_lamp_area: Area3D
var _work_lamp_hover: StandardMaterial3D
var _work_lamp_shade: StandardMaterial3D
var _work_lamp_omni: OmniLight3D


func setup(game_state: GameState, drawer_slot_specs: Array) -> void:
	state = game_state
	_shutter_ratio = 1.0 if state.is_fixture_open("hw_roller_shutter") else 0.0

	_build_wide_shutter_and_3button_panels()
	_build_backroom_door()
	_build_counter_sliding_drawer(drawer_slot_specs)
	_build_workshop_lights_and_clamp_lamp()
	_build_backroom_inventory_chests()

	state.fixture_changed.connect(_on_fixture_changed)
	state.lighting_mode_changed.connect(_on_lighting_changed)
	state.hovered_target_changed.connect(_on_hovered_changed)

	_apply_shutter_ratio(_shutter_ratio)
	_apply_store_lights()
	_apply_work_lamp()
	_update_all_metas()


func _physics_process(delta: float) -> void:
	if state == null:
		return
	var dt: float = minf(delta, 0.05)

	var target_r: float = 1.0 if state.is_fixture_open("hw_roller_shutter") else 0.0
	if not is_equal_approx(_shutter_ratio, target_r):
		_shutter_ratio = lerpf(_shutter_ratio, target_r, 1.0 - exp(-5.2 * dt))
		if absf(_shutter_ratio - target_r) < 0.002:
			_shutter_ratio = target_r
		_apply_shutter_ratio(_shutter_ratio)

	var bd_open: bool = state.is_fixture_open("hw_back_door")
	if bd_open and not _back_door_prev and _back_door_leaf != null:
		var side_dot: float = (state.player_position - _back_door_leaf.global_position).dot(global_transform.basis.z.normalized())
		_back_door_sign = (1.0 if side_dot >= 0.0 else -1.0) if absf(side_dot) > 0.04 else 1.0
	_back_door_prev = bd_open
	var target_ba: float = (_back_door_sign * PI * 0.55) if bd_open else 0.0
	if not is_equal_approx(_back_door_angle, target_ba) and _back_door_leaf != null:
		_back_door_angle = lerpf(_back_door_angle, target_ba, 1.0 - exp(-8.5 * dt))
		_back_door_leaf.rotation.y = _back_door_angle

	var d_open: bool = state.is_fixture_open("hw_cashier_drawer")
	var target_ds: float = -0.35 if d_open else 0.0
	if not is_equal_approx(_drawer_slide, target_ds) and _drawer_body != null:
		_drawer_slide = lerpf(_drawer_slide, target_ds, 1.0 - exp(-10.0 * dt))
		_drawer_body.position.z = 4.37 + _drawer_slide


func _build_wide_shutter_and_3button_panels() -> void:
	# 1. Cửa cuốn 4.60m chạy lọt trong lòng 2 ray 0.28m tại X = -1.60, Z = 6.38 (hộp lô cuốn đặt ngoài Z ∈ [6.53, 6.89])
	var sh_root := Node3D.new()
	sh_root.position = Vector3(-1.60, FLOOR_Y, 6.38)
	add_child(sh_root)

	var box_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#3E454D", 0.92, 0.0)
	var drum_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#586069", 0.90, 0.0)
	var slat_a: StandardMaterial3D = MeshBuilder.make_unique_material("#636B73", 0.92, 0.0)
	slat_a.metallic_specular = 0.0
	var slat_b: StandardMaterial3D = MeshBuilder.make_unique_material("#565E66", 0.92, 0.0)
	slat_b.metallic_specular = 0.0
	var bar_mat: StandardMaterial3D = MeshBuilder.make_unique_material("#B88930", 0.94, 0.0)
	bar_mat.metallic_specular = 0.0
	_shutter_hover_mats = [slat_a, slat_b, bar_mat]

	MeshBuilder.add_box(sh_root, Vector3(SHUTTER_W + 0.16, 0.34, 0.34), Vector3(0.0, SHUTTER_H + 0.16, 0.33), box_mat, false)
	_coil_drum = MeshBuilder.add_cylinder(sh_root, 0.13, 0.13, SHUTTER_W - 0.04, Vector3(0.0, SHUTTER_H + 0.15, 0.32), drum_mat, 12, false, Vector3(0.0, 0.0, PI * 0.5))

	var step: float = (SHUTTER_H - 0.08) / float(SLAT_COUNT)
	for i: int in range(SLAT_COUNT):
		var smi: MeshInstance3D = MeshBuilder.add_box(sh_root, Vector3(SHUTTER_W - 0.01, step - 0.01, 0.045), Vector3(0.0, 0.10 + float(i) * step, 0.0), slat_a if i % 2 == 0 else slat_b, false)
		_slats.append(smi)
	_bottom_bar = MeshBuilder.add_box(sh_root, Vector3(SHUTTER_W, 0.085, 0.075), Vector3(0.0, 0.04, 0.0), bar_mat, false)

	_shutter_blocker = AnimatableBody3D.new()
	_shutter_blocker.sync_to_physics = true
	_shutter_blocker.collision_layer = 1
	_shutter_blocker.collision_mask = 0
	sh_root.add_child(_shutter_blocker)
	_shutter_col = MeshBuilder.add_box_collider(_shutter_blocker, Vector3(SHUTTER_W, SHUTTER_H, 0.08), Vector3(0.0, SHUTTER_H * 0.5, 0.0))

	# 2. BẢNG CÔNG TẮC ĐIỆN XƯỞNG 3 NÚT (gắn cách mặt tường 0.015m ở cả mặt ngoài Z = 6.535 lẫn mặt trong Z = 6.225 tại trụ phải X = 1.42)
	var box_panel: StandardMaterial3D = BuildingForge.get_matte_mat("#D8D2C5", 0.95, 0.0)
	var trim_panel: StandardMaterial3D = BuildingForge.get_matte_mat("#353B42", 0.92, 0.0)
	_led_shutter_mat = MeshBuilder.make_unique_material("#34D399", 0.90, 0.0)
	_led_shutter_mat.metallic_specular = 0.0
	_led_lights_mat = MeshBuilder.make_unique_material("#34D399", 0.90, 0.0)
	_led_lights_mat.metallic_specular = 0.0
	_led_work_mat = MeshBuilder.make_unique_material("#F59E0B", 0.90, 0.0)
	_led_work_mat.metallic_specular = 0.0

	for side_z: Array in [[6.535, 1.0], [6.225, -1.0]]:
		var pz: float = float(side_z[0])
		var n_dir: float = float(side_z[1])
		var base_p := Vector3(1.42, FLOOR_Y + 1.24, pz)
		MeshBuilder.add_box(self, Vector3(0.24, 0.44, 0.036), base_p, box_panel, false)
		MeshBuilder.add_box(self, Vector3(0.26, 0.03, 0.042), base_p + Vector3(0.0, 0.21, 0.0), trim_panel, false)

		var p1 := base_p + Vector3(0.0, 0.12, n_dir * 0.022)
		var p2 := base_p + Vector3(0.0, 0.00, n_dir * 0.022)
		var p3 := base_p + Vector3(0.0, -0.12, n_dir * 0.022)
		MeshBuilder.add_box(self, Vector3(0.12, 0.065, 0.018), p1, _led_shutter_mat, false)
		MeshBuilder.add_box(self, Vector3(0.12, 0.065, 0.018), p2, _led_lights_mat, false)
		MeshBuilder.add_box(self, Vector3(0.12, 0.065, 0.018), p3, _led_work_mat, false)

		_btn_shutter_areas.append(MeshBuilder.add_interact_area(self, Vector3(0.26, 0.11, 0.14), p1, {}))
		_btn_lights_areas.append(MeshBuilder.add_interact_area(self, Vector3(0.26, 0.11, 0.14), p2, {}))
		_btn_work_areas.append(MeshBuilder.add_interact_area(self, Vector3(0.26, 0.11, 0.14), p3, {}))


func _build_backroom_door() -> void:
	# Cửa Kho Gỗ & Máy Móc tại X ∈ [0.22, 1.48] (rộng 1.26m), Z = -2.90, khung dày 0.28m nhô ±0.02m chống Z-fighting
	var d_root := Node3D.new()
	d_root.position = Vector3(0.85, FLOOR_Y, -2.90)
	add_child(d_root)

	var ow: float = 1.26
	var oh: float = 2.20
	var fw: float = 0.06
	var lw: float = ow - fw * 2.0
	var lh: float = oh - fw

	var ff := BuildingForge.new()
	var frame_m: StandardMaterial3D = BuildingForge.get_matte_mat("#3E352E", 0.94, 0.0)
	ff.box_minmax(Vector3(-ow * 0.5, 0.0, -0.14), Vector3(-ow * 0.5 + fw, lh, 0.14), "fr", frame_m)
	ff.box_minmax(Vector3(ow * 0.5 - fw, 0.0, -0.14), Vector3(ow * 0.5, lh, 0.14), "fr", frame_m)
	ff.box_minmax(Vector3(-ow * 0.5, lh, -0.14), Vector3(ow * 0.5, oh, 0.14), "fr", frame_m)
	var built_f: Dictionary = ff.commit_mesh()
	var fmi := MeshInstance3D.new()
	fmi.mesh = built_f["mesh"]
	fmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	d_root.add_child(fmi)

	_back_door_leaf = AnimatableBody3D.new()
	_back_door_leaf.sync_to_physics = true
	_back_door_leaf.position = Vector3(-lw * 0.5, 0.0, 0.0)
	_back_door_leaf.collision_layer = 1
	_back_door_leaf.collision_mask = 0
	d_root.add_child(_back_door_leaf)
	MeshBuilder.add_box_collider(_back_door_leaf, Vector3(lw, lh, 0.07), Vector3(lw * 0.5, lh * 0.5, 0.0))

	_back_door_hover = MeshBuilder.make_unique_material("#634B3A", 0.95, 0.0)
	_back_door_hover.metallic_specular = 0.0
	var hdl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#9EA6AE", 0.88, 0.0)
	MeshBuilder.add_box(_back_door_leaf, Vector3(lw, lh, 0.068), Vector3(lw * 0.5, lh * 0.5, 0.0), _back_door_hover, true)
	for s: float in [-1.0, 1.0]:
		MeshBuilder.add_box(_back_door_leaf, Vector3(0.12, 0.024, 0.022), Vector3(lw * 0.84, lh * 0.48, s * 0.056), hdl_m, false)


func _build_counter_sliding_drawer(drawer_slot_specs: Array) -> void:
	_drawer_body = AnimatableBody3D.new()
	_drawer_body.sync_to_physics = true
	_drawer_body.position = Vector3(2.70, FLOOR_Y + 0.76, 4.37)
	_drawer_body.collision_layer = 1
	_drawer_body.collision_mask = 0
	add_child(_drawer_body)
	MeshBuilder.add_box_collider(_drawer_body, Vector3(0.76, 0.22, 0.06), Vector3(0.0, 0.01, -0.35))

	_drawer_hover_mat = MeshBuilder.make_unique_material("#6B513B", 0.95, 0.0)
	_drawer_hover_mat.metallic_specular = 0.0
	var tray_m: StandardMaterial3D = BuildingForge.get_matte_mat("#4A3829", 0.96, 0.0)
	var hdl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#9EA6AE", 0.88, 0.0)

	MeshBuilder.add_box(_drawer_body, Vector3(0.70, 0.026, 0.54), Vector3(0.0, -0.08, -0.05), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.028, 0.14, 0.54), Vector3(-0.34, -0.01, -0.05), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.028, 0.14, 0.54), Vector3(0.34, -0.01, -0.05), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.70, 0.14, 0.028), Vector3(0.0, -0.01, 0.21), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.76, 0.22, 0.038), Vector3(0.0, 0.01, -0.35), _drawer_hover_mat, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.18, 0.024, 0.022), Vector3(0.0, 0.01, -0.382), hdl_m, false)

	_drawer_slots = SlotItemVisuals.DirectSlotGroup.new()
	_drawer_body.add_child(_drawer_slots)
	_drawer_slots.setup(state, drawer_slot_specs, state.is_fixture_open("hw_cashier_drawer"))


func _build_workshop_lights_and_clamp_lamp() -> void:
	# 2 Đèn OmniLight3D dịu mắt (light_energy 0.40–0.55, không đổ bóng)
	_sales_omni = OmniLight3D.new()
	_sales_omni.position = Vector3(0.0, 2.90, 1.60)
	_sales_omni.light_color = Color("#FFE8C2")
	_sales_omni.light_energy = 0.50
	_sales_omni.omni_range = 11.8
	_sales_omni.shadow_enabled = false
	add_child(_sales_omni)

	_back_omni = OmniLight3D.new()
	_back_omni.position = Vector3(0.0, 2.85, -4.60)
	_back_omni.light_color = Color("#FFE0B2")
	_back_omni.light_energy = 0.42
	_back_omni.omni_range = 8.4
	_back_omni.shadow_enabled = false
	add_child(_back_omni)

	# Đèn Kẹp Bàn Thợ màu cam công nghiệp [5.38, FLOOR_Y + 0.88, -1.88]
	var l_root := Node3D.new()
	l_root.position = Vector3(5.38, FLOOR_Y + 0.88, -1.88)
	add_child(l_root)
	_work_lamp_hover = MeshBuilder.make_unique_material("#C46828", 0.92, 0.0)
	_work_lamp_hover.metallic_specular = 0.0
	_work_lamp_shade = MeshBuilder.make_unique_material("#B85220", 0.94, 0.0)
	_work_lamp_shade.metallic_specular = 0.0

	MeshBuilder.add_cylinder(l_root, 0.02, 0.03, 0.42, Vector3(0.0, 0.21, 0.0), _work_lamp_hover, 8, false)
	MeshBuilder.add_cylinder(l_root, 0.04, 0.13, 0.15, Vector3(-0.08, 0.43, 0.05), _work_lamp_shade, 10, false, Vector3(0.28, 0.0, 0.35))
	_work_lamp_omni = OmniLight3D.new()
	_work_lamp_omni.position = Vector3(-0.22, 0.44, 0.20)
	_work_lamp_omni.light_color = Color("#FFD28A")
	_work_lamp_omni.light_energy = 0.50
	_work_lamp_omni.omni_range = 4.6
	_work_lamp_omni.shadow_enabled = false
	l_root.add_child(_work_lamp_omni)
	_work_lamp_area = MeshBuilder.add_interact_area(l_root, Vector3(0.34, 0.54, 0.34), Vector3(-0.04, 0.25, 0.04), {})


func _build_backroom_inventory_chests() -> void:
	state.register_container("hw_chest_01", "Thùng Đồ Nghề Cơ Khí Hạng Nặng #1", 12, [
		state.make_catalog_instance("hwc1_1", "claw_hammer"),
		state.make_catalog_instance("hwc1_2", "hand_hacksaw"),
		state.make_catalog_instance("hwc1_3", "pry_crowbar"),
		state.make_catalog_instance("hwc1_4", "duct_tape_roll"),
	])
	var chest1 := StorageChestProp.new()
	add_child(chest1)
	chest1.setup(state, "hw_chest_01", Vector3(-5.22, FLOOR_Y, -3.85))
	chest1.rotation.y = PI * 0.5

	state.register_container("hw_chest_02", "Hòm Vật Tư Gia Cố Kho Sau #2", 12, [
		state.make_catalog_instance("hwc2_1", "steel_nail_box"),
		state.make_catalog_instance("hwc2_2", "bolt_nut_jar"),
		state.make_catalog_instance("hwc2_3", "wire_coil_roll"),
		state.make_catalog_instance("hwc2_4", "short_wood_plank"),
	])
	var chest2 := StorageChestProp.new()
	add_child(chest2)
	chest2.setup(state, "hw_chest_02", Vector3(-5.22, FLOOR_Y, -5.18))
	chest2.rotation.y = PI * 0.5


func _apply_shutter_ratio(p: float) -> void:
	var max_lift: float = SHUTTER_H - 0.20
	var bottom_y: float = p * max_lift
	var step: float = (SHUTTER_H - 0.08) / float(SLAT_COUNT)
	_bottom_bar.position.y = bottom_y + 0.04
	for i: int in range(_slats.size()):
		var yp: float = bottom_y + 0.10 + float(i) * step
		_slats[i].position.y = yp
		_slats[i].visible = (yp < SHUTTER_H - 0.04)
	_coil_drum.rotation.x = p * PI * 4.0
	_shutter_blocker.position.y = bottom_y
	_shutter_col.disabled = (p > 0.88)


func _on_fixture_changed(fid: String, is_open: bool) -> void:
	if fid == "hw_cashier_drawer" and _drawer_slots != null:
		_drawer_slots.set_accessible(is_open)
	elif fid == "hw_store_lights":
		_apply_store_lights()
		state.notify("Cầu dao đèn Xưởng VLXD: %s" % ("ĐÃ BẬT" if is_open else "ĐÃ TẮT"))
	elif fid == "hw_work_lamp":
		_apply_work_lamp()
	_update_all_metas()


func _on_lighting_changed(_mode: String) -> void:
	_apply_store_lights()


func _apply_store_lights() -> void:
	var on: bool = state.is_fixture_open("hw_store_lights")
	var is_night: bool = (state.lighting_mode == "night_neon")
	_sales_omni.visible = on
	_back_omni.visible = on
	_sales_omni.light_energy = 0.55 if is_night else 0.42
	_back_omni.light_energy = 0.46 if is_night else 0.36


func _apply_work_lamp() -> void:
	var on: bool = state.is_fixture_open("hw_work_lamp")
	_work_lamp_omni.visible = on
	_work_lamp_shade.emission_enabled = on
	_work_lamp_shade.emission = Color("#FFC773")
	_work_lamp_shade.emission_energy_multiplier = 0.55 if on else 0.0


func _set_led(mat: StandardMaterial3D, is_on: bool, on_hex: String, off_hex: String) -> void:
	var c: Color = Color(on_hex) if is_on else Color(off_hex)
	mat.albedo_color = c
	mat.emission_enabled = true
	mat.emission = c
	mat.emission_energy_multiplier = 0.75


func _update_all_metas() -> void:
	var sh_open: bool = state.is_fixture_open("hw_roller_shutter")
	var lt_on: bool = state.is_fixture_open("hw_store_lights")
	var wk_on: bool = state.is_fixture_open("hw_work_lamp")
	var bd_open: bool = state.is_fixture_open("hw_back_door")
	var dr_open: bool = state.is_fixture_open("hw_cashier_drawer")

	_set_led(_led_shutter_mat, sh_open, "#34D399", "#EF4444")
	_set_led(_led_lights_mat, lt_on, "#34D399", "#F59E0B")
	_set_led(_led_work_mat, wk_on, "#F59E0B", "#525860")

	var sh_hint: String = "Nhấn [E] để %s Cửa Cuốn Xưởng 4.6m" % ("hạ đóng" if sh_open else "cuộn mở")
	_shutter_blocker.set_meta("interact_target", {"id": "hw_roller_shutter", "label": "Cửa Cuốn Xưởng VLXD", "actionHint": sh_hint, "kind": "toggle_fixture", "payload": {"fixtureId": "hw_roller_shutter", "sfx": "drawer"}})
	for a: Area3D in _btn_shutter_areas:
		a.set_meta("interact_target", {"id": "hw_btn_shutter", "label": "Bảng Công Tắc [Nút 1: Cửa Cuốn]", "actionHint": sh_hint, "kind": "toggle_fixture", "payload": {"fixtureId": "hw_roller_shutter", "sfx": "drawer"}})
	for a: Area3D in _btn_lights_areas:
		a.set_meta("interact_target", {"id": "hw_btn_lights", "label": "Bảng Công Tắc [Nút 2: Đèn Xưởng]", "actionHint": "Nhấn [E] để %s Đèn Chụp Xưởng & Biển Tôn" % ("tắt" if lt_on else "bật"), "kind": "toggle_fixture", "payload": {"fixtureId": "hw_store_lights", "sfx": "click"}})
	for a: Area3D in _btn_work_areas:
		a.set_meta("interact_target", {"id": "hw_btn_work", "label": "Bảng Công Tắc [Nút 3: Đèn Bàn Thợ]", "actionHint": "Nhấn [E] để %s Đèn Trạm Bàn Thợ" % ("tắt" if wk_on else "bật"), "kind": "toggle_fixture", "payload": {"fixtureId": "hw_work_lamp", "sfx": "click"}})

	_back_door_leaf.set_meta("interact_target", {"id": "hw_back_door", "label": "Cửa Kho Gỗ & Máy Móc", "actionHint": "Nhấn [E] để %s Cửa Kho Gỗ & Máy Móc" % ("đóng" if bd_open else "đẩy mở"), "kind": "toggle_fixture", "payload": {"fixtureId": "hw_back_door", "sfx": "door"}})
	_drawer_body.set_meta("interact_target", {"id": "hw_cashier_drawer", "label": "Ngăn Kéo Quầy Kim Khí", "actionHint": "Nhấn [E] để %s Ngăn Kéo Quầy Kim Khí" % ("đóng" if dr_open else "kéo mở"), "kind": "toggle_fixture", "payload": {"fixtureId": "hw_cashier_drawer", "sfx": "drawer"}})
	_work_lamp_area.set_meta("interact_target", {"id": "hw_work_lamp", "label": "Đèn Kẹp Bàn Thợ", "actionHint": "Nhấn [E] để %s Đèn Kẹp Bàn Thợ" % ("tắt" if wk_on else "bật"), "kind": "toggle_fixture", "payload": {"fixtureId": "hw_work_lamp", "sfx": "click"}})


func _on_hovered_changed(target: Dictionary) -> void:
	var hid: String = str(target.get("id", ""))
	for smat: StandardMaterial3D in _shutter_hover_mats:
		MeshBuilder.set_hover_emission(smat, hid == "hw_roller_shutter" or hid == "hw_btn_shutter", "#5C4626", 0.45)
	MeshBuilder.set_hover_emission(_back_door_hover, hid == "hw_back_door", "#5C4626", 0.48)
	MeshBuilder.set_hover_emission(_drawer_hover_mat, hid == "hw_cashier_drawer", "#5C4626", 0.48)
	MeshBuilder.set_hover_emission(_work_lamp_hover, hid == "hw_work_lamp" or hid == "hw_btn_work", "#5C4626", 0.50)
