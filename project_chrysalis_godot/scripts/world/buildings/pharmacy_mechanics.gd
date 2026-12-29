class_name PharmacyMechanics
extends Node3D

# Cơ chế động & tương tác Hiệu Thuốc GPP: 2 Cửa cuốn, 2 Cửa bản lề khung 0.28m (±0.02m chống Z-fighting),
# Cánh kính Tủ Vắc-Xin, Ngăn kéo Đơn thuốc, Công tắc đèn trần, Đèn bàn Dược sĩ & 2 Rương kho mở UI Inventory
const FLOOR_Y: float = 0.04

var state: GameState
var _vaccine_slots: SlotItemVisuals.DirectSlotGroup
var _vf_door_body: AnimatableBody3D
var _vf_hover_mat: StandardMaterial3D
var _vf_angle: float = 0.0

var _drawer_body: AnimatableBody3D
var _drawer_slots: SlotItemVisuals.DirectSlotGroup
var _drawer_hover_mat: StandardMaterial3D
var _drawer_slide: float = 0.0

var _light_sw_area: Area3D
var _light_sw_led: StandardMaterial3D
var _sales_omni: OmniLight3D
var _back_omni: OmniLight3D

var _lamp_area: Area3D
var _lamp_hover_mat: StandardMaterial3D
var _lamp_shade_mat: StandardMaterial3D
var _lamp_omni: OmniLight3D


# Cửa bản lề khung dày 0.28m (nhô đều ±0.02m so với tường 0.24m), lọt khít 100% trong ô khoét tường (0% chồng mặt)
class PharmacyDoor extends Node3D:
	var state: GameState
	var fixture_id: String = ""
	var door_label: String = ""
	var outer_blocker_id: String = ""
	var _leaf_body: AnimatableBody3D
	var _hover_mat: StandardMaterial3D
	var _cur_angle: float = 0.0
	var _swing_sign: float = 1.0
	var _prev_open: bool = false

	func setup(
		game_state: GameState, p_id: String, p_label: String, local_pos: Vector3,
		opening_w: float, opening_h: float, is_glass: bool, color_hex: String, p_blocker: String = ""
	) -> void:
		state = game_state
		fixture_id = p_id
		door_label = p_label
		outer_blocker_id = p_blocker
		position = local_pos

		var fw: float = 0.06
		var f_depth: float = 0.28 # Dày hơn tường 0.24m đúng 0.04m (nhô ±0.02m hai mặt)
		var hw: float = opening_w * 0.5
		var leaf_w: float = opening_w - fw * 2.0
		var leaf_h: float = opening_h - fw

		var ff := BuildingForge.new()
		var frame_m: StandardMaterial3D = BuildingForge.get_matte_mat("#7C8C86" if is_glass else "#6B7873", 0.92, 0.0)
		ff.box_minmax(Vector3(-hw, 0.0, -f_depth * 0.5), Vector3(-hw + fw, opening_h - fw, f_depth * 0.5), "fr", frame_m)
		ff.box_minmax(Vector3(hw - fw, 0.0, -f_depth * 0.5), Vector3(hw, opening_h - fw, f_depth * 0.5), "fr", frame_m)
		ff.box_minmax(Vector3(-hw, opening_h - fw, -f_depth * 0.5), Vector3(hw, opening_h, f_depth * 0.5), "fr", frame_m)
		var built_f: Dictionary = ff.commit_mesh()
		var fmi := MeshInstance3D.new()
		fmi.mesh = built_f["mesh"]
		fmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(fmi)

		_leaf_body = AnimatableBody3D.new()
		_leaf_body.sync_to_physics = true
		_leaf_body.position = Vector3(-leaf_w * 0.5, 0.0, 0.0)
		_leaf_body.collision_layer = 1
		_leaf_body.collision_mask = 0
		add_child(_leaf_body)
		MeshBuilder.add_box_collider(_leaf_body, Vector3(leaf_w, leaf_h, 0.07), Vector3(leaf_w * 0.5, leaf_h * 0.5, 0.0))

		var leaf := Node3D.new()
		leaf.position = Vector3(leaf_w * 0.5, leaf_h * 0.5, 0.0)
		_leaf_body.add_child(leaf)

		_hover_mat = MeshBuilder.make_unique_material(color_hex, 0.94, 0.0)
		_hover_mat.metallic_specular = 0.0
		var handle_m: StandardMaterial3D = BuildingForge.get_matte_mat("#A8B4AF", 0.85, 0.0)

		if is_glass:
			var glass_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B6DCD2", 0.30, 0.0, "", 0.28)
			MeshBuilder.add_box(leaf, Vector3(leaf_w - 0.12, leaf_h - 0.14, 0.026), Vector3.ZERO, glass_m, false)
			for sx: float in [-leaf_w * 0.5 + 0.032, leaf_w * 0.5 - 0.032]:
				MeshBuilder.add_box(leaf, Vector3(0.064, leaf_h, 0.064), Vector3(sx, 0.0, 0.0), _hover_mat, false)
			MeshBuilder.add_box(leaf, Vector3(leaf_w - 0.128, 0.068, 0.064), Vector3(0.0, leaf_h * 0.5 - 0.034, 0.0), _hover_mat, false)
			MeshBuilder.add_box(leaf, Vector3(leaf_w - 0.128, 0.22, 0.064), Vector3(0.0, -leaf_h * 0.5 + 0.11, 0.0), _hover_mat, false)
		else:
			MeshBuilder.add_box(leaf, Vector3(leaf_w, leaf_h, 0.068), Vector3.ZERO, _hover_mat, true)

		for side: float in [-1.0, 1.0]:
			MeshBuilder.add_box(leaf, Vector3(0.12, 0.024, 0.022), Vector3(leaf_w * 0.36, -0.03, side * 0.056), handle_m, false)

		state.fixture_changed.connect(_on_fix_changed)
		state.hovered_target_changed.connect(_on_hov_changed)
		_update_meta()

	func _physics_process(delta: float) -> void:
		if state == null or _leaf_body == null:
			return
		var dt: float = minf(delta, 0.05)
		var is_open: bool = state.is_fixture_open(fixture_id)
		var outer_ok: bool = true if outer_blocker_id == "" else state.is_fixture_open(outer_blocker_id)
		if is_open and not _prev_open:
			var side_dot: float = (state.player_position - global_position).dot(global_transform.basis.z.normalized())
			_swing_sign = (1.0 if side_dot >= 0.0 else -1.0) if absf(side_dot) > 0.04 else 1.0
			if _swing_sign < 0.0 and not outer_ok:
				_swing_sign = 1.0
		_prev_open = is_open
		if is_open and _swing_sign < 0.0 and not outer_ok:
			_swing_sign = 1.0
		var target_a: float = (_swing_sign * PI * 0.55) if is_open else 0.0
		_cur_angle = lerpf(_cur_angle, target_a, 1.0 - exp(-8.5 * dt))
		_leaf_body.rotation.y = _cur_angle

	func _update_meta() -> void:
		var is_open: bool = state.is_fixture_open(fixture_id)
		_leaf_body.set_meta("interact_target", {
			"id": fixture_id,
			"label": door_label,
			"actionHint": "Nhấn [E] để %s %s" % ["đóng" if is_open else "đẩy mở", door_label],
			"kind": "toggle_fixture",
			"payload": {"fixtureId": fixture_id, "sfx": "door"},
		})

	func _on_fix_changed(fid: String, _open: bool) -> void:
		if fid == fixture_id:
			_update_meta()

	func _on_hov_changed(target: Dictionary) -> void:
		MeshBuilder.set_hover_emission(_hover_mat, str(target.get("id", "")) == fixture_id, "#5C4626", 0.45)


func setup(
	game_state: GameState,
	vaccine_slots: SlotItemVisuals.DirectSlotGroup,
	drawer_slot_specs: Array
) -> void:
	state = game_state
	_vaccine_slots = vaccine_slots

	_build_shutters_and_doors()
	_build_vaccine_fridge_door()
	_build_counter_sliding_drawer(drawer_slot_specs)
	_build_store_lights_and_desk_lamp()
	_build_backroom_inventory_chests()

	state.fixture_changed.connect(_on_fixture_changed)
	state.lighting_mode_changed.connect(_on_lighting_changed)
	state.hovered_target_changed.connect(_on_hovered_changed)

	_apply_store_lights()
	_apply_desk_lamp()
	_update_all_metas()


func _physics_process(delta: float) -> void:
	if state == null:
		return
	var dt: float = minf(delta, 0.05)

	var vf_open: bool = state.is_fixture_open("ph_vaccine_fridge")
	var target_va: float = (PI * 0.62) if vf_open else 0.0
	if not is_equal_approx(_vf_angle, target_va) and _vf_door_body != null:
		_vf_angle = lerpf(_vf_angle, target_va, 1.0 - exp(-8.5 * dt))
		_vf_door_body.rotation.y = _vf_angle

	var d_open: bool = state.is_fixture_open("ph_counter_drawer")
	var target_ds: float = -0.35 if d_open else 0.0
	if not is_equal_approx(_drawer_slide, target_ds) and _drawer_body != null:
		_drawer_slide = lerpf(_drawer_slide, target_ds, 1.0 - exp(-10.0 * dt))
		_drawer_body.position.z = 0.37 + _drawer_slide


func _build_shutters_and_doors() -> void:
	# 2 Cửa cuốn sắt mặt tiền đặt ngoài Z = 6.18 (lô cuốn Z >= 6.03, công tắc gắn đúng vào 2 trụ đặc trái/phải!)
	var sh_entry := InteractiveFixtures.RollerShutterFixture.new()
	add_child(sh_entry)
	sh_entry.setup(state, "ph_roller_shutter", Vector3(-2.19, FLOOR_Y, 6.18), 3.42, 2.52, "Cửa Cuốn Lối Vào Hiệu Thuốc", -1.0)

	var sh_win := InteractiveFixtures.RollerShutterFixture.new()
	add_child(sh_win)
	sh_win.setup(state, "ph_roller_shutter_window", Vector3(1.99, FLOOR_Y, 6.18), 4.62, 2.52, "Cửa Cuốn Vách Kính Hiệu Thuốc", 1.0)

	var sw_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#E2ECE7", 0.96, 0.0)
	MeshBuilder.add_box(self, Vector3(0.14, 0.24, 0.024), Vector3(-4.12, FLOOR_Y + 1.22, 5.735), sw_mat, false)
	MeshBuilder.add_box(self, Vector3(0.14, 0.24, 0.024), Vector3(4.52, FLOOR_Y + 1.22, 5.735), sw_mat, false)

	# Cửa kính mặt tiền [-1.80, -0.48] (rộng 1.32m) & Cửa phòng kho dược [-4.23, -3.07] (rộng 1.16m)
	var f_door := PharmacyDoor.new()
	add_child(f_door)
	f_door.setup(state, "ph_front_door", "Cửa Kính Nhôm Hiệu Thuốc", Vector3(-1.14, FLOOR_Y, 5.88), 1.32, 2.20, true, "#2B6B54", "ph_roller_shutter")

	var b_door := PharmacyDoor.new()
	add_child(b_door)
	b_door.setup(state, "ph_back_door", "Cửa Phòng Kho Dược", Vector3(-3.65, FLOOR_Y, -2.60), 1.16, 2.20, false, "#C9D8D2", "")


func _build_vaccine_fridge_door() -> void:
	var pivot := Node3D.new()
	pivot.position = Vector3(4.56, FLOOR_Y, -0.55)
	pivot.rotation.y = -PI * 0.5
	add_child(pivot)

	var w: float = 1.12
	var dw: float = w - 0.08
	var dh: float = 1.30
	_vf_door_body = AnimatableBody3D.new()
	_vf_door_body.sync_to_physics = true
	_vf_door_body.position = Vector3(w * 0.5 - 0.04, 1.09, 0.33)
	_vf_door_body.collision_layer = 1
	_vf_door_body.collision_mask = 0
	pivot.add_child(_vf_door_body)
	MeshBuilder.add_box_collider(_vf_door_body, Vector3(dw, dh, 0.045), Vector3(-dw * 0.5, 0.0, 0.022))

	_vf_hover_mat = MeshBuilder.make_unique_material("#2D6B55", 0.92, 0.0)
	_vf_hover_mat.metallic_specular = 0.0
	var glass_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B6DCD2", 0.28, 0.0, "", 0.28)
	var hdl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B8C4BF", 0.85, 0.0)

	MeshBuilder.add_box(_vf_door_body, Vector3(dw - 0.10, dh - 0.10, 0.02), Vector3(-dw * 0.5, 0.0, 0.02), glass_m, false)
	MeshBuilder.add_box(_vf_door_body, Vector3(0.052, dh, 0.042), Vector3(-dw + 0.026, 0.0, 0.022), _vf_hover_mat, false)
	MeshBuilder.add_box(_vf_door_body, Vector3(0.052, dh, 0.042), Vector3(-0.026, 0.0, 0.022), _vf_hover_mat, false)
	MeshBuilder.add_box(_vf_door_body, Vector3(dw, 0.052, 0.042), Vector3(-dw * 0.5, dh * 0.5 - 0.026, 0.022), _vf_hover_mat, false)
	MeshBuilder.add_box(_vf_door_body, Vector3(dw, 0.052, 0.042), Vector3(-dw * 0.5, -dh * 0.5 + 0.026, 0.022), _vf_hover_mat, false)
	MeshBuilder.add_cylinder(_vf_door_body, 0.014, 0.014, 0.42, Vector3(-dw + 0.04, 0.0, 0.07), hdl_m, 10, false)


func _build_counter_sliding_drawer(drawer_slot_specs: Array) -> void:
	_drawer_body = AnimatableBody3D.new()
	_drawer_body.sync_to_physics = true
	_drawer_body.position = Vector3(-0.42, FLOOR_Y + 0.75, 0.37)
	_drawer_body.collision_layer = 1
	_drawer_body.collision_mask = 0
	add_child(_drawer_body)
	MeshBuilder.add_box_collider(_drawer_body, Vector3(0.76, 0.22, 0.06), Vector3(0.0, 0.01, -0.35))

	_drawer_hover_mat = MeshBuilder.make_unique_material("#C6D6D0", 0.95, 0.0)
	_drawer_hover_mat.metallic_specular = 0.0
	var tray_m: StandardMaterial3D = BuildingForge.get_matte_mat("#8B9B95", 0.95, 0.0)
	var hdl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#266B53", 0.94, 0.0)

	MeshBuilder.add_box(_drawer_body, Vector3(0.70, 0.026, 0.54), Vector3(0.0, -0.08, -0.05), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.028, 0.14, 0.54), Vector3(-0.34, -0.01, -0.05), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.028, 0.14, 0.54), Vector3(0.34, -0.01, -0.05), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.70, 0.14, 0.028), Vector3(0.0, -0.01, 0.21), tray_m, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.76, 0.22, 0.038), Vector3(0.0, 0.01, -0.35), _drawer_hover_mat, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.18, 0.024, 0.022), Vector3(0.0, 0.01, -0.382), hdl_m, false)

	_drawer_slots = SlotItemVisuals.DirectSlotGroup.new()
	_drawer_body.add_child(_drawer_slots)
	_drawer_slots.setup(state, drawer_slot_specs, state.is_fixture_open("ph_counter_drawer"))


func _build_store_lights_and_desk_lamp() -> void:
	# Công tắc đèn trần hiệu thuốc cách tường mặt tiền (Z = 5.76) đúng 0.015m
	var sw_plate: StandardMaterial3D = BuildingForge.get_matte_mat("#E4ECE8", 0.96, 0.0)
	_light_sw_led = MeshBuilder.make_unique_material("#34D399", 0.92, 0.0)
	_light_sw_led.metallic_specular = 0.0
	var sw_p := Vector3(-0.40, FLOOR_Y + 1.26, 5.733)
	MeshBuilder.add_box(self, Vector3(0.12, 0.18, 0.024), sw_p, sw_plate, false)
	MeshBuilder.add_box(self, Vector3(0.04, 0.06, 0.014), sw_p + Vector3(0.0, 0.0, -0.019), _light_sw_led, false)
	_light_sw_area = MeshBuilder.add_interact_area(self, Vector3(0.32, 0.36, 0.24), sw_p, {})

	# 2 Đèn OmniLight3D dịu mắt (light_energy 0.40–0.54, không đổ bóng)
	_sales_omni = OmniLight3D.new()
	_sales_omni.position = Vector3(0.0, 2.96, 1.40)
	_sales_omni.light_color = Color("#EBF7F2")
	_sales_omni.light_energy = 0.50
	_sales_omni.omni_range = 10.8
	_sales_omni.shadow_enabled = false
	add_child(_sales_omni)

	_back_omni = OmniLight3D.new()
	_back_omni.position = Vector3(0.0, 2.88, -4.30)
	_back_omni.light_color = Color("#EEF6F2")
	_back_omni.light_energy = 0.42
	_back_omni.omni_range = 7.4
	_back_omni.shadow_enabled = false
	add_child(_back_omni)

	# Đèn Bàn Dược Sĩ phòng kho sau [3.62, FLOOR_Y + 0.80, -5.06]
	var l_root := Node3D.new()
	l_root.position = Vector3(3.62, FLOOR_Y + 0.80, -5.06)
	add_child(l_root)
	_lamp_hover_mat = MeshBuilder.make_unique_material("#2C6B56", 0.92, 0.0)
	_lamp_hover_mat.metallic_specular = 0.0
	_lamp_shade_mat = MeshBuilder.make_unique_material("#256B54", 0.94, 0.0)
	_lamp_shade_mat.metallic_specular = 0.0

	MeshBuilder.add_cylinder(l_root, 0.11, 0.12, 0.03, Vector3(0.0, 0.015, 0.0), _lamp_hover_mat, 12, false)
	MeshBuilder.add_cylinder(l_root, 0.016, 0.02, 0.38, Vector3(0.0, 0.20, 0.0), _lamp_hover_mat, 8, false)
	MeshBuilder.add_cylinder(l_root, 0.04, 0.13, 0.15, Vector3(-0.05, 0.41, 0.0), _lamp_shade_mat, 12, false, Vector3(0.0, 0.0, 0.36))
	_lamp_omni = OmniLight3D.new()
	_lamp_omni.position = Vector3(-0.08, 0.36, 0.06)
	_lamp_omni.light_color = Color("#FFE5AD")
	_lamp_omni.light_energy = 0.48
	_lamp_omni.omni_range = 4.2
	_lamp_omni.shadow_enabled = false
	l_root.add_child(_lamp_omni)
	_lamp_area = MeshBuilder.add_interact_area(l_root, Vector3(0.32, 0.52, 0.32), Vector3(-0.02, 0.24, 0.0), {})


func _build_backroom_inventory_chests() -> void:
	# Kiểu 2 (Chỉ thùng/rương kho sau tiệm mới mở UI Inventory ChestModal)
	state.register_container("ph_chest_01", "Thùng Dược Phẩm Dự Trữ GPP #1", 12, [
		state.make_catalog_instance("phc1_1", "antibiotic_blister"),
		state.make_catalog_instance("phc1_2", "painkiller_box"),
		state.make_catalog_instance("phc1_3", "gauze_roll"),
		state.make_catalog_instance("phc1_4", "surgical_mask_box"),
	])
	var chest1 := StorageChestProp.new()
	add_child(chest1)
	chest1.setup(state, "ph_chest_01", Vector3(1.25, FLOOR_Y, -3.18))

	state.register_container("ph_chest_02", "Hòm Vật Tư Cấp Cứu Kho Dược #2", 12, [
		state.make_catalog_instance("phc2_1", "antiseptic_alcohol"),
		state.make_catalog_instance("phc2_2", "sedative_vial"),
		state.make_catalog_instance("phc2_3", "electrolyte_bottle"),
		state.make_catalog_instance("phc2_4", "gauze_roll"),
	])
	var chest2 := StorageChestProp.new()
	add_child(chest2)
	chest2.setup(state, "ph_chest_02", Vector3(-4.48, FLOOR_Y, -4.25))
	chest2.rotation.y = PI * 0.5


func _on_fixture_changed(fid: String, is_open: bool) -> void:
	if fid == "ph_vaccine_fridge" and _vaccine_slots != null:
		_vaccine_slots.set_accessible(is_open)
	elif fid == "ph_counter_drawer" and _drawer_slots != null:
		_drawer_slots.set_accessible(is_open)
	elif fid == "ph_store_lights":
		_apply_store_lights()
		state.notify("Đèn chiếu sáng Hiệu Thuốc: %s" % ("ĐÃ BẬT" if is_open else "ĐÃ TẮT"))
	elif fid == "ph_desk_lamp":
		_apply_desk_lamp()
	_update_all_metas()


func _on_lighting_changed(_mode: String) -> void:
	_apply_store_lights()


func _apply_store_lights() -> void:
	var on: bool = state.is_fixture_open("ph_store_lights")
	var is_night: bool = (state.lighting_mode == "night_neon")
	_sales_omni.visible = on
	_back_omni.visible = on
	_sales_omni.light_energy = 0.54 if is_night else 0.42
	_back_omni.light_energy = 0.46 if is_night else 0.36
	var c: Color = Color("#34D399") if on else Color("#F59E0B")
	_light_sw_led.albedo_color = c
	_light_sw_led.emission_enabled = true
	_light_sw_led.emission = c
	_light_sw_led.emission_energy_multiplier = 0.8


func _apply_desk_lamp() -> void:
	var on: bool = state.is_fixture_open("ph_desk_lamp")
	_lamp_omni.visible = on
	_lamp_shade_mat.emission_enabled = on
	_lamp_shade_mat.emission = Color("#9EF0D0")
	_lamp_shade_mat.emission_energy_multiplier = 0.55 if on else 0.0


func _update_all_metas() -> void:
	if _vf_door_body != null:
		var vo: bool = state.is_fixture_open("ph_vaccine_fridge")
		_vf_door_body.set_meta("interact_target", {
			"id": "ph_vaccine_fridge",
			"label": "Tủ Lạnh Bảo Quản Vắc-Xin (2°C - 8°C)",
			"actionHint": "Nhấn [E] để %s Tủ Lạnh Vắc-Xin" % ("đóng" if vo else "mở"),
			"kind": "toggle_fixture",
			"payload": {"fixtureId": "ph_vaccine_fridge", "sfx": "door"},
		})
	if _drawer_body != null:
		var d_open: bool = state.is_fixture_open("ph_counter_drawer")
		_drawer_body.set_meta("interact_target", {
			"id": "ph_counter_drawer",
			"label": "Ngăn Kéo Quầy Đơn Thuốc",
			"actionHint": "Nhấn [E] để %s Ngăn Kéo Đơn Thuốc" % ("đóng" if d_open else "kéo mở"),
			"kind": "toggle_fixture",
			"payload": {"fixtureId": "ph_counter_drawer", "sfx": "drawer"},
		})
	if _light_sw_area != null:
		var lo: bool = state.is_fixture_open("ph_store_lights")
		_light_sw_area.set_meta("interact_target", {
			"id": "ph_light_switch",
			"label": "Công Tắc Điện Hiệu Thuốc",
			"actionHint": "Nhấn [E] để %s đèn LED & biển Chữ Thập" % ("tắt" if lo else "bật"),
			"kind": "toggle_fixture",
			"payload": {"fixtureId": "ph_store_lights", "sfx": "click"},
		})
	if _lamp_area != null:
		var b_on: bool = state.is_fixture_open("ph_desk_lamp")
		_lamp_area.set_meta("interact_target", {
			"id": "ph_desk_lamp",
			"label": "Đèn Bàn Dược Sĩ",
			"actionHint": "Nhấn [E] để %s Đèn Bàn Dược Sĩ" % ("tắt" if b_on else "bật"),
			"kind": "toggle_fixture",
			"payload": {"fixtureId": "ph_desk_lamp", "sfx": "click"},
		})


func _on_hovered_changed(target: Dictionary) -> void:
	var hid: String = str(target.get("id", ""))
	if _vf_hover_mat != null:
		MeshBuilder.set_hover_emission(_vf_hover_mat, hid == "ph_vaccine_fridge", "#5C4626", 0.48)
	if _drawer_hover_mat != null:
		MeshBuilder.set_hover_emission(_drawer_hover_mat, hid == "ph_counter_drawer", "#5C4626", 0.48)
	if _lamp_hover_mat != null:
		MeshBuilder.set_hover_emission(_lamp_hover_mat, hid == "ph_desk_lamp", "#5C4626", 0.50)
