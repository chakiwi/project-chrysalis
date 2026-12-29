class_name GroceryMechanics
extends Node3D

# Toàn bộ cơ chế động & tương tác 1:1 của Tiệm Tạp Hóa (Cửa cuốn, 3 Cửa bản lề, Cánh tủ mát, Ngăn kéo thu ngân, Công tắc đèn, Radio & Đèn kho, 3 Thùng vật lý, 2 Rương kho)
const FLOOR_Y: float = 0.04

var state: GameState
var _fridge_slots: SlotItemVisuals.DirectSlotGroup
var _fridge_door_body: AnimatableBody3D
var _fridge_hover_mat: StandardMaterial3D
var _fridge_angle: float = 0.0

var _drawer_body: AnimatableBody3D
var _drawer_slots: SlotItemVisuals.DirectSlotGroup
var _drawer_hover_mat: StandardMaterial3D
var _drawer_slide: float = 0.0

var _light_sw_area: Area3D
var _light_sw_led: StandardMaterial3D
var _sales_omni: OmniLight3D
var _back_omni: OmniLight3D

var _radio_area: Area3D
var _radio_hover_mat: StandardMaterial3D
var _radio_dial_mat: StandardMaterial3D
var _radio_needle: MeshInstance3D
var _radio_dial_w: float = 0.328

var _lamp_area: Area3D
var _lamp_hover_mat: StandardMaterial3D
var _lamp_bulb_mat: StandardMaterial3D
var _lamp_omni: OmniLight3D


func setup(
	game_state: GameState,
	fridge_slots: SlotItemVisuals.DirectSlotGroup,
	drawer_slot_specs: Array,
	dyn_group: DynamicPropsGroup
) -> void:
	state = game_state
	_fridge_slots = fridge_slots

	_build_doors_and_shutter()
	_build_fridge_glass_door()
	_build_cashier_sliding_drawer(drawer_slot_specs)
	_build_store_lights_and_switch()
	_build_backroom_radio_and_lamp()
	_build_backroom_chests_and_dynamic_boxes(dyn_group)

	state.fixture_changed.connect(_on_fixture_changed)
	state.lighting_mode_changed.connect(_on_lighting_mode_changed)
	state.radio_frequency_changed.connect(_on_radio_freq_changed)
	state.hovered_target_changed.connect(_on_hovered_changed)

	_apply_store_lights()
	_apply_backroom_lamp()
	_apply_radio_visual()
	_update_all_metas()


func _physics_process(delta: float) -> void:
	if state == null:
		return
	var dt: float = minf(delta, 0.05)

	var f_open: bool = state.is_fixture_open("fridge_door")
	var target_fa: float = (PI * 0.62) if f_open else 0.0
	if not is_equal_approx(_fridge_angle, target_fa) and _fridge_door_body != null:
		_fridge_angle = lerpf(_fridge_angle, target_fa, 1.0 - exp(-8.5 * dt))
		_fridge_door_body.rotation.y = _fridge_angle

	var d_open: bool = state.is_fixture_open("cashier_drawer")
	var target_ds: float = -0.36 if d_open else 0.0
	if not is_equal_approx(_drawer_slide, target_ds) and _drawer_body != null:
		_drawer_slide = lerpf(_drawer_slide, target_ds, 1.0 - exp(-10.0 * dt))
		_drawer_body.position.z = 3.87 + _drawer_slide


func _build_doors_and_shutter() -> void:
	# Mặt hộp nút bấm cửa cuốn gắn gọn trên tường trong (cách Z = 5.76 đúng 0.013m, không đâm tường)
	var sh_sw_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#E6DFD1", 0.96, 0.0)
	MeshBuilder.add_box(self, Vector3(0.14, 0.24, 0.024), Vector3(-0.08, FLOOR_Y + 1.22, 5.735), sh_sw_mat, false)
	var shutter := InteractiveFixtures.RollerShutterFixture.new()
	add_child(shutter)
	shutter.setup(state, "roller_shutter", Vector3(-2.20, FLOOR_Y, 6.16), 3.80, 2.55)

	# 3 cửa bản lề khớp khít 100% vào lòng ô khoét tường dày 0.24m (0% chồng khung jamb vào tường!)
	var front_door := InteractiveFixtures.HingedDoorFixture.new()
	add_child(front_door)
	front_door.setup(state, "front_glass_door", "Cửa Kính Mặt Tiền", Vector3(-0.92, FLOOR_Y, 5.88), 0.0, 1.16, 2.12, "#3f464d", true, "roller_shutter", "")

	var back_door := InteractiveFixtures.HingedDoorFixture.new()
	add_child(back_door)
	back_door.setup(state, "backroom_door", "Cửa Gỗ Phòng Kho Sau", Vector3(1.45, FLOOR_Y, -2.40), 0.0, 1.04, 2.12, "#6e523d", false, "", "")

	var rear_locked := InteractiveFixtures.HingedDoorFixture.new()
	add_child(rear_locked)
	rear_locked.setup(
		state, "rear_exit_locked", "Cửa Sắt Hẻm Sau", Vector3(-1.60, FLOOR_Y, -5.88), 0.0, 1.00, 2.12, "#4a5057", false, "",
		"Cửa hậu ra hẻm sau đang bị chèn thanh gỗ và khóa chốt từ bên trong."
	)


func _build_fridge_glass_door() -> void:
	# Cánh kính khung nhôm Tủ Mát [4.36, 0.04, 0.70], rot_y = -PI/2; bản lề ở mép phải cánh
	var fridge_pivot := Node3D.new()
	fridge_pivot.position = Vector3(4.36, FLOOR_Y, 0.70)
	fridge_pivot.rotation.y = -PI * 0.5
	add_child(fridge_pivot)

	var w: float = 1.32
	var door_w: float = w - 0.08
	var door_h: float = 1.30
	_fridge_door_body = AnimatableBody3D.new()
	_fridge_door_body.sync_to_physics = true
	_fridge_door_body.position = Vector3(w * 0.5 - 0.04, 1.11, 0.34)
	_fridge_door_body.collision_layer = 1
	_fridge_door_body.collision_mask = 0
	fridge_pivot.add_child(_fridge_door_body)

	# Collider mỏng đúng bề dày cánh kính (0.04m) để khi mở hoàn toàn không chắn 9 slot bên trong!
	MeshBuilder.add_box_collider(_fridge_door_body, Vector3(door_w, door_h, 0.045), Vector3(-door_w * 0.5, 0.0, 0.022))

	_fridge_hover_mat = MeshBuilder.make_unique_material("#3f4750", 0.60, 0.46, "metal")
	var glass_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#a7d3e8", 0.22, 0.05, "", 0.28)
	var handle_mat: StandardMaterial3D = MeshBuilder.get_material("#b8c1c9", 0.50, 0.54, "metal")

	MeshBuilder.add_box(_fridge_door_body, Vector3(door_w - 0.10, door_h - 0.10, 0.02), Vector3(-door_w * 0.5, 0.0, 0.02), glass_mat, false)
	MeshBuilder.add_box(_fridge_door_body, Vector3(0.056, door_h, 0.044), Vector3(-door_w + 0.028, 0.0, 0.022), _fridge_hover_mat, false)
	MeshBuilder.add_box(_fridge_door_body, Vector3(0.056, door_h, 0.044), Vector3(-0.028, 0.0, 0.022), _fridge_hover_mat, false)
	MeshBuilder.add_box(_fridge_door_body, Vector3(door_w, 0.056, 0.044), Vector3(-door_w * 0.5, door_h * 0.5 - 0.028, 0.022), _fridge_hover_mat, false)
	MeshBuilder.add_box(_fridge_door_body, Vector3(door_w, 0.056, 0.044), Vector3(-door_w * 0.5, -door_h * 0.5 + 0.028, 0.022), _fridge_hover_mat, false)
	MeshBuilder.add_cylinder(_fridge_door_body, 0.015, 0.015, 0.44, Vector3(-door_w + 0.04, 0.0, 0.075), handle_mat, 10, false)


func _build_cashier_sliding_drawer(drawer_slot_specs: Array) -> void:
	# Hộc ngăn kéo 5 mặt + ray kim loại tại Quầy Thu Ngân [2.75 + 0.38, FLOOR_Y + 0.75, 3.85 + 0.02]
	_drawer_body = AnimatableBody3D.new()
	_drawer_body.sync_to_physics = true
	_drawer_body.position = Vector3(3.13, FLOOR_Y + 0.75, 3.87)
	_drawer_body.collision_layer = 1
	_drawer_body.collision_mask = 0
	add_child(_drawer_body)

	# Collider mỏng đặt đúng mặt tiền ngăn kéo (-0.35 Z) để KHÔNG bao giờ che 2 slot bên trong lòng khay!
	MeshBuilder.add_box_collider(_drawer_body, Vector3(0.82, 0.23, 0.06), Vector3(0.0, 0.01, -0.35))

	_drawer_hover_mat = MeshBuilder.make_unique_material("#755c48", 0.85, 0.0, "wood")
	var tray_mat: StandardMaterial3D = MeshBuilder.get_material("#47362a", 0.90, 0.0, "wood")
	var side_mat: StandardMaterial3D = MeshBuilder.get_material("#634d3c", 0.87, 0.0, "wood")
	var rail_mat: StandardMaterial3D = MeshBuilder.get_material("#8f979e", 0.54, 0.52, "metal")
	var brass_mat: StandardMaterial3D = MeshBuilder.get_material("#bfa67a", 0.52, 0.52, "metal")

	MeshBuilder.add_box(_drawer_body, Vector3(0.74, 0.028, 0.56), Vector3(0.0, -0.08, -0.05), tray_mat, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.03, 0.15, 0.56), Vector3(-0.36, -0.01, -0.05), side_mat, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.03, 0.15, 0.56), Vector3(0.36, -0.01, -0.05), side_mat, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.74, 0.15, 0.03), Vector3(0.0, -0.01, 0.22), side_mat, false)
	for rx: float in [-0.38, 0.38]:
		MeshBuilder.add_box(_drawer_body, Vector3(0.014, 0.032, 0.54), Vector3(rx, -0.03, -0.04), rail_mat, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.82, 0.23, 0.04), Vector3(0.0, 0.01, -0.35), _drawer_hover_mat, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.74, 0.165, 0.012), Vector3(0.0, 0.01, -0.372), _drawer_hover_mat, false)
	MeshBuilder.add_box(_drawer_body, Vector3(0.19, 0.022, 0.022), Vector3(0.0, 0.01, -0.398), brass_mat, false)

	_drawer_slots = SlotItemVisuals.DirectSlotGroup.new()
	_drawer_body.add_child(_drawer_slots)
	_drawer_slots.setup(state, drawer_slot_specs, state.is_fixture_open("cashier_drawer"))


func _build_store_lights_and_switch() -> void:
	# Công tắc điện cách mặt trong tường mặt tiền (Z = 5.76) đúng 0.015m -> lưng tại Z = 5.745
	var sw_plate: StandardMaterial3D = BuildingForge.get_matte_mat("#EAE3D5", 0.96, 0.0)
	_light_sw_led = MeshBuilder.make_unique_material("#34D399", 0.90, 0.0)
	_light_sw_led.metallic_specular = 0.0
	var sw_p := Vector3(0.32, FLOOR_Y + 1.26, 5.733)
	MeshBuilder.add_box(self, Vector3(0.12, 0.18, 0.024), sw_p, sw_plate, false)
	MeshBuilder.add_box(self, Vector3(0.04, 0.06, 0.014), sw_p + Vector3(0.0, 0.0, -0.019), _light_sw_led, false)
	_light_sw_area = MeshBuilder.add_interact_area(self, Vector3(0.32, 0.36, 0.24), sw_p, {})

	# 2 đèn OmniLight3D mức dịu nhẹ (0.42–0.52, không đổ bóng) để tường #CBBCA8 giữ đúng sắc da cũ ấm
	_sales_omni = OmniLight3D.new()
	_sales_omni.position = Vector3(0.0, 2.95, 1.50)
	_sales_omni.light_color = Color("#FFF0D4")
	_sales_omni.light_energy = 0.48
	_sales_omni.omni_range = 10.5
	_sales_omni.shadow_enabled = false
	add_child(_sales_omni)

	_back_omni = OmniLight3D.new()
	_back_omni.position = Vector3(0.0, 2.88, -4.20)
	_back_omni.light_color = Color("#FFE3B5")
	_back_omni.light_energy = 0.42
	_back_omni.omni_range = 7.5
	_back_omni.shadow_enabled = false
	add_child(_back_omni)


func _build_backroom_radio_and_lamp() -> void:
	# 1. Máy Radio Chú Lâm trên bàn kho sau (2.80, FLOOR_Y + 0.81, -5.02)
	var r_root := Node3D.new()
	r_root.position = Vector3(2.80, FLOOR_Y + 0.81, -5.02)
	r_root.rotation.y = -0.18
	add_child(r_root)

	var rw: float = 0.40
	var rh: float = 0.24
	var rd: float = 0.17
	_radio_dial_w = rw * 0.82
	_radio_hover_mat = MeshBuilder.make_unique_material("#453930", 0.85, 0.0, "wood")
	var panel_mat: StandardMaterial3D = MeshBuilder.get_material("#24282c", 0.82, 0.20, "metal")
	var metal_mat: StandardMaterial3D = MeshBuilder.get_material("#7c858e", 0.54, 0.52, "metal")
	var brass_mat: StandardMaterial3D = MeshBuilder.get_material("#bfa67a", 0.54, 0.50, "metal")
	var needle_mat: StandardMaterial3D = MeshBuilder.get_material("#c94436", 0.70, 0.0)
	_radio_dial_mat = MeshBuilder.make_unique_material("#f5deb3", 0.78, 0.0)

	MeshBuilder.add_box(r_root, Vector3(rw, rh, rd), Vector3(0.0, 0.012 + rh * 0.5, 0.0), _radio_hover_mat, false)
	MeshBuilder.add_box(r_root, Vector3(rw - 0.036, rh - 0.036, 0.006), Vector3(0.0, 0.012 + rh * 0.5, rd * 0.5 + 0.002), panel_mat, false)
	MeshBuilder.add_box(r_root, Vector3(_radio_dial_w, 0.032, 0.004), Vector3(0.0, 0.012 + rh * 0.78, rd * 0.5 + 0.006), _radio_dial_mat, false)
	_radio_needle = MeshBuilder.add_box(r_root, Vector3(0.005, 0.03, 0.004), Vector3(0.0, 0.012 + rh * 0.78, rd * 0.5 + 0.009), needle_mat, false)
	for ny: float in [0.012 + rh * 0.48, 0.012 + rh * 0.22]:
		MeshBuilder.add_cylinder(r_root, 0.02, 0.022, 0.018, Vector3(rw * 0.31, ny, rd * 0.5 + 0.012), brass_mat, 10, false, Vector3(PI * 0.5, 0.0, 0.0))
	MeshBuilder.add_cylinder(r_root, 0.006, 0.008, 0.36, Vector3(-0.14, 0.012 + rh + 0.16, -0.04), metal_mat, 8, false, Vector3(0.0, 0.0, -0.26))
	_radio_area = MeshBuilder.add_interact_area(r_root, Vector3(0.46, 0.34, 0.24), Vector3(0.0, 0.14, 0.0), {})

	# 2. Đèn bàn ấm áp phòng kho (3.62, FLOOR_Y + 0.81, -5.08)
	var l_root := Node3D.new()
	l_root.position = Vector3(3.56, FLOOR_Y + 0.81, -5.08)
	add_child(l_root)
	_lamp_hover_mat = MeshBuilder.make_unique_material("#343a40", 0.90, 0.20)
	_lamp_hover_mat.metallic_specular = 0.0
	var shade_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#4a584e", 0.96, 0.0)
	_lamp_bulb_mat = MeshBuilder.make_unique_material("#fff4db", 0.90, 0.0)
	_lamp_bulb_mat.metallic_specular = 0.0

	MeshBuilder.add_cylinder(l_root, 0.115, 0.125, 0.032, Vector3(0.0, 0.016, 0.0), _lamp_hover_mat, 12, false)
	MeshBuilder.add_cylinder(l_root, 0.016, 0.018, 0.38, Vector3(0.0, 0.21, 0.0), _lamp_hover_mat, 8, false)
	MeshBuilder.add_cylinder(l_root, 0.04, 0.135, 0.16, Vector3(-0.06, 0.42, 0.0), shade_mat, 12, false, Vector3(0.0, 0.0, 0.40))
	MeshBuilder.add_sphere(l_root, 0.032, Vector3(-0.07, 0.39, 0.0), _lamp_bulb_mat, false)
	_lamp_omni = OmniLight3D.new()
	_lamp_omni.position = Vector3(-0.08, 0.36, 0.05)
	_lamp_omni.light_color = Color("#FFC46B")
	_lamp_omni.light_energy = 0.50
	_lamp_omni.omni_range = 4.2
	_lamp_omni.shadow_enabled = false
	l_root.add_child(_lamp_omni)
	_lamp_area = MeshBuilder.add_interact_area(l_root, Vector3(0.32, 0.54, 0.32), Vector3(-0.02, 0.25, 0.0), {})


func _build_backroom_chests_and_dynamic_boxes(dyn_group: DynamicPropsGroup) -> void:
	# Kiểu 2 (Mở UI Inventory): 2 Rương/Thùng kho lớn có nắp ở góc kho Tây-Bắc
	state.register_container("grocery_chest_01", "Hòm Tiếp Tế Kho Sau #1", 12, [
		state.make_catalog_instance("gc1_1", "noodle_pack_beef"),
		state.make_catalog_instance("gc1_2", "canned_beans"),
		state.make_catalog_instance("gc1_3", "condensed_milk"),
		state.make_catalog_instance("gc1_4", "water_bottle_pure"),
	])
	var chest1 := StorageChestProp.new()
	add_child(chest1)
	chest1.setup(state, "grocery_chest_01", Vector3(-4.34, FLOOR_Y, -3.55))
	chest1.rotation.y = PI * 0.5

	state.register_container("grocery_chest_02", "Thùng Vật Tư Dự Trữ #2", 12, [
		state.make_catalog_instance("gc2_1", "duct_tape_roll"),
		state.make_catalog_instance("gc2_2", "steel_nail_box"),
		state.make_catalog_instance("gc2_3", "pry_crowbar"),
		state.make_catalog_instance("gc2_4", "surgical_mask_box"),
	])
	var chest2 := StorageChestProp.new()
	add_child(chest2)
	chest2.setup(state, "grocery_chest_02", Vector3(-4.34, FLOOR_Y, -4.95))
	chest2.rotation.y = PI * 0.5

	# 3 Thùng carton vật lý cầm/ném trong kho (1:1 BACKROOM_CRATES từ GroceryBackroomProps.tsx)
	if dyn_group != null:
		var specs: Array = [
			{"id": "grocery_box_01", "name": "Thùng Carton Hàng Tồn #1", "shape": "carton_box", "color": "#a67f58", "accentColor": "#5e432a", "dimensions": [0.54, 0.42, 0.48], "mass": 2.1, "local_p": Vector3(-0.75, FLOOR_Y + 0.25, -4.85)},
			{"id": "grocery_box_02", "name": "Thùng Carton Mì Khô #2", "shape": "carton_box", "color": "#96714c", "accentColor": "#5e432a", "dimensions": [0.48, 0.36, 0.44], "mass": 1.9, "local_p": Vector3(-0.72, FLOOR_Y + 0.72, -4.82)},
			{"id": "grocery_box_03", "name": "Kiện Hàng Gia Vị #3", "shape": "carton_box", "color": "#8c6947", "accentColor": "#5e432a", "dimensions": [0.50, 0.38, 0.46], "mass": 2.0, "local_p": Vector3(-0.10, FLOOR_Y + 0.24, -5.05)},
		]
		for sp_var: Variant in specs:
			var sp: Dictionary = sp_var
			var lp: Vector3 = sp["local_p"]
			dyn_group.spawn_custom_prop(sp, global_transform * Transform3D(Basis.IDENTITY, lp))


func _on_fixture_changed(fid: String, is_open: bool) -> void:
	if fid == "fridge_door" and _fridge_slots != null:
		_fridge_slots.set_accessible(is_open)
	elif fid == "cashier_drawer" and _drawer_slots != null:
		_drawer_slots.set_accessible(is_open)
	elif fid == "store_lights":
		_apply_store_lights()
		state.notify("Điện chiếu sáng cửa tiệm: %s" % ("ĐÃ BẬT" if is_open else "ĐÃ TẮT"))
	elif fid == "backroom_lamp":
		_apply_backroom_lamp()
	_update_all_metas()


func _on_lighting_mode_changed(_mode: String) -> void:
	_apply_store_lights()


func _apply_store_lights() -> void:
	var on: bool = state.is_fixture_open("store_lights")
	var is_night: bool = (state.lighting_mode == "night_neon")
	_sales_omni.visible = on
	_back_omni.visible = on
	_sales_omni.light_energy = 0.55 if is_night else 0.42
	_back_omni.light_energy = 0.48 if is_night else 0.36
	var c: Color = Color("#34D399") if on else Color("#F59E0B")
	_light_sw_led.albedo_color = c
	_light_sw_led.emission_enabled = true
	_light_sw_led.emission = c
	_light_sw_led.emission_energy_multiplier = 0.8


func _apply_backroom_lamp() -> void:
	var on: bool = state.is_fixture_open("backroom_lamp")
	_lamp_omni.visible = on
	_lamp_bulb_mat.emission_enabled = on
	_lamp_bulb_mat.emission = Color("#ffc46b")
	_lamp_bulb_mat.emission_energy_multiplier = 2.0 if on else 0.0


func _apply_radio_visual() -> void:
	if _radio_needle == null:
		return
	var target_f: float = float((state.db.get("radioConfig", {}) as Dictionary).get("targetFreq", 94.5))
	var locked: bool = (absf(state.radio_frequency - target_f) <= 0.3)
	var ratio: float = clampf((state.radio_frequency - 88.0) / 20.0, 0.0, 1.0)
	_radio_needle.position.x = (ratio - 0.5) * (_radio_dial_w * 0.86)
	_radio_dial_mat.emission_enabled = true
	_radio_dial_mat.emission = Color("#52e088") if locked else Color("#e0a94f")
	_radio_dial_mat.emission_energy_multiplier = 1.45 if locked else 0.75


func _update_all_metas() -> void:
	if _fridge_door_body != null:
		var fo: bool = state.is_fixture_open("fridge_door")
		_fridge_door_body.set_meta("interact_target", {
			"id": "fridge_door",
			"label": "Cửa Kính Tủ Mát Đồ Uống",
			"actionHint": "Nhấn [E] để %s Cửa Kính Tủ Mát" % ("đóng" if fo else "mở"),
			"kind": "toggle_fixture",
			"payload": {"fixtureId": "fridge_door", "sfx": "door"},
		})
	if _drawer_body != null:
		var d_open: bool = state.is_fixture_open("cashier_drawer")
		_drawer_body.set_meta("interact_target", {
			"id": "cashier_drawer",
			"label": "Ngăn Kéo Quầy Thu Ngân",
			"actionHint": "Nhấn [E] để %s Ngăn Kéo Thu Ngân" % ("đóng" if d_open else "kéo mở"),
			"kind": "toggle_fixture",
			"payload": {"fixtureId": "cashier_drawer", "sfx": "drawer"},
		})
	if _light_sw_area != null:
		var lo: bool = state.is_fixture_open("store_lights")
		_light_sw_area.set_meta("interact_target", {
			"id": "store_light_switch",
			"label": "Công Tắc Điện Cửa Tiệm",
			"actionHint": "Nhấn [E] để %s đèn trần & biển hiệu" % ("tắt" if lo else "bật"),
			"kind": "toggle_fixture",
			"payload": {"fixtureId": "store_lights", "sfx": "click"},
		})
	if _radio_area != null:
		_radio_area.set_meta("interact_target", {
			"id": "backroom_radio",
			"label": "Máy Radio Phòng Kho Chú Lâm",
			"actionHint": "Nhấn [E] dò sóng Radio (%.1f MHz)" % state.radio_frequency,
			"kind": "open_radio",
		})
	if _lamp_area != null:
		var b_on: bool = state.is_fixture_open("backroom_lamp")
		_lamp_area.set_meta("interact_target", {
			"id": "backroom_lamp",
			"label": "Đèn Bàn Phòng Kho",
			"actionHint": "Nhấn [E] để %s Đèn Bàn Phòng Kho" % ("tắt" if b_on else "bật"),
			"kind": "toggle_fixture",
			"payload": {"fixtureId": "backroom_lamp", "sfx": "click"},
		})


func _on_radio_freq_changed(_freq: float) -> void:
	_apply_radio_visual()
	_update_all_metas()


func _on_hovered_changed(target: Dictionary) -> void:
	var hid: String = str(target.get("id", ""))
	if _fridge_hover_mat != null:
		MeshBuilder.set_hover_emission(_fridge_hover_mat, hid == "fridge_door", "#5c4626", 0.50)
	if _drawer_hover_mat != null:
		MeshBuilder.set_hover_emission(_drawer_hover_mat, hid == "cashier_drawer", "#5c4626", 0.55)
	if _radio_hover_mat != null:
		MeshBuilder.set_hover_emission(_radio_hover_mat, hid == "backroom_radio", "#5c4626", 0.55)
	if _lamp_hover_mat != null:
		MeshBuilder.set_hover_emission(_lamp_hover_mat, hid == "backroom_lamp", "#5c4626", 0.55)
