class_name DoorAndCabinetProp
extends Node3D

var state: GameState

var _door_id: String = ""
var _door_name: String = ""
var _door_z: float = -2.5
var _door_body: AnimatableBody3D
var _door_hover_mats: Array[StandardMaterial3D] = []
var _current_door_angle: float = 0.0
var _active_door_sign: float = 1.0
var _prev_door_open: bool = false

var _cab_id: String = ""
var _cab_name: String = ""
var _cab_base_pos: Vector3 = Vector3.ZERO
var _drawer_body: AnimatableBody3D
var _drawer_hover_mats: Array[StandardMaterial3D] = []
var _drawer_items_root: Node3D
var _drawer_item_mats: Dictionary = {} # instanceId -> Array[StandardMaterial3D]
var _drawer_slot_mesh: MeshInstance3D
var _guide_mat_idle: StandardMaterial3D
var _guide_mat_hover: StandardMaterial3D
var _last_sel_item_id: String = "__init__"
var _current_drawer_slide: float = 0.0


func setup(game_state: GameState) -> void:
	state = game_state
	var fixtures: Dictionary = state.db.get("fixtures", {})
	var door_def: Dictionary = fixtures.get("door", {})
	var cab_def: Dictionary = fixtures.get("cabinet", {})

	_build_door(door_def)
	_build_cabinet_and_drawer(cab_def)

	_guide_mat_idle = MeshBuilder.get_material("#7dd3fc", 0.85, 0.0, "", "#38bdf8", 0.25, 0.24)
	_guide_mat_hover = MeshBuilder.get_material("#fbbf24", 0.85, 0.0, "", "#fbbf24", 0.55, 0.48)

	state.door_changed.connect(_on_door_changed)
	state.drawer_changed.connect(_on_drawer_changed)
	state.storables_changed.connect(_rebuild_drawer_items)
	state.hotbar_changed.connect(_on_hotbar_changed)
	state.hovered_target_changed.connect(_on_hovered_changed)
	_rebuild_drawer_items()


func _physics_process(delta: float) -> void:
	if state == null:
		return
	var dt := minf(delta, 0.05)

	# Tự nhận diện phía người chơi đứng theo tọa độ thế giới để đẩy mở 2 chiều ra xa người chơi
	if state.door_open and not _prev_door_open and _door_body != null:
		var dz_player: float = (state.player_position - _door_body.global_position).dot(_door_body.global_transform.basis.z)
		_active_door_sign = 1.0 if (absf(dz_player) <= 0.04 or dz_player >= 0.0) else -1.0
	_prev_door_open = state.door_open

	var target_angle := (_active_door_sign * PI * 0.58) if state.door_open else 0.0
	_current_door_angle = lerpf(_current_door_angle, target_angle, 1.0 - exp(-8.5 * dt))
	if _door_body != null:
		_door_body.rotation.y = _current_door_angle

	var target_slide := 0.38 if state.drawer_open else 0.0
	_current_drawer_slide = lerpf(_current_drawer_slide, target_slide, 1.0 - exp(-10.0 * dt))
	if _drawer_body != null:
		_drawer_body.position = Vector3(_cab_base_pos.x, _cab_base_pos.y + 0.62, _cab_base_pos.z + 0.04 + _current_drawer_slide)


func _build_door(door_def: Dictionary) -> void:
	_door_id = str(door_def.get("id", "test_door_frame_01"))
	_door_name = str(door_def.get("name", "Cửa Gỗ Kho Phụ"))
	var dims: Array = door_def.get("dimensions", [1.1, 2.2, 0.12])
	var init_pos: Array = door_def.get("initialPosition", [3.5, 0.0, -2.5])
	var dw: float = float(dims[0])
	var dh: float = float(dims[1])
	var dd: float = float(dims[2])
	var dx: float = float(init_pos[0])
	var dy: float = float(init_pos[1])
	var dz: float = float(init_pos[2])
	_door_z = dz

	var conc_mat := MeshBuilder.get_material("#585e66", 0.92, 0.0, "concrete")
	var base_mat := MeshBuilder.get_material("#43484f", 0.94, 0.0, "concrete")
	var wood_jamb := MeshBuilder.get_material("#47372b", 0.88, 0.0, "wood")
	var wood_trim := MeshBuilder.get_material("#3d2f25", 0.90, 0.0, "wood")
	var wood_lintel := MeshBuilder.get_material("#42352b", 0.88, 0.0, "wood")
	var metal_mat := MeshBuilder.get_material("#464d54", 0.58, 0.50, "metal")
	var metal_thresh := MeshBuilder.get_material("#586068", 0.62, 0.45, "metal")
	var brass_mat := MeshBuilder.get_material("#bfa67a", 0.52, 0.54, "metal")

	var frame_body := StaticBody3D.new()
	frame_body.position = Vector3(dx, dy, dz)
	frame_body.collision_layer = 1
	frame_body.collision_mask = 0
	add_child(frame_body)

	MeshBuilder.add_box_collider(frame_body, Vector3(0.84, dh + 0.16, 0.22), Vector3(-dw * 0.5 - 0.42, dh * 0.5 + 0.08, 0.0))
	MeshBuilder.add_box_collider(frame_body, Vector3(0.84, dh + 0.16, 0.22), Vector3(dw * 0.5 + 0.42, dh * 0.5 + 0.08, 0.0))
	MeshBuilder.add_box_collider(frame_body, Vector3(dw + 1.68, 0.24, 0.22), Vector3(0.0, dh + 0.12, 0.0))

	# 2 Vách ngăn bê tông 2 bên
	for side: float in [-1.0, 1.0]:
		var wall_x: float = side * (dw * 0.5 + 0.42)
		MeshBuilder.add_box(frame_body, Vector3(0.84, dh + 0.16, 0.22), Vector3(wall_x, dh * 0.5 + 0.08, 0.0), conc_mat, true)
		MeshBuilder.add_box(frame_body, Vector3(0.85, 0.13, 0.244), Vector3(wall_x, 0.065, 0.0), base_mat)
		MeshBuilder.add_box(frame_body, Vector3(0.025, dh + 0.16, 0.236), Vector3(wall_x + side * 0.415, dh * 0.5 + 0.08, 0.0), metal_mat)

	# Khuôn bao gỗ & chỉ nẹp 2 mặt
	for side: float in [-1.0, 1.0]:
		var jx: float = side * (dw * 0.5 + 0.028)
		MeshBuilder.add_box(frame_body, Vector3(0.056, dh + 0.03, 0.232), Vector3(jx, dh * 0.5 + 0.015, 0.0), wood_jamb)
		for mz: float in [-0.122, 0.122]:
			MeshBuilder.add_box(frame_body, Vector3(0.082, dh + 0.06, 0.02), Vector3(jx + side * 0.018, dh * 0.5 + 0.015, mz), wood_trim)

	# Đà ngang đỉnh & nẹp trên 2 mặt + ngưỡng cửa kim loại
	MeshBuilder.add_box(frame_body, Vector3(dw + 1.68, 0.24, 0.24), Vector3(0.0, dh + 0.12, 0.0), wood_lintel, true)
	for mz in [-0.124, 0.124]:
		MeshBuilder.add_box(frame_body, Vector3(dw + 0.21, 0.072, 0.022), Vector3(0.0, dh + 0.03, mz), wood_trim)
	MeshBuilder.add_box(frame_body, Vector3(dw + 0.02, 0.014, 0.2), Vector3(0.0, 0.007, 0.0), metal_thresh)

	var hinge_ys := [dh * 0.16, dh * 0.5, dh * 0.84]
	for hy in hinge_ys:
		MeshBuilder.add_cylinder(frame_body, 0.014, 0.014, 0.095, Vector3(-dw * 0.5 - 0.002, hy, 0.0), metal_mat, 8)

	# Cánh cửa xoay quanh bản lề trái
	_door_body = AnimatableBody3D.new()
	_door_body.sync_to_physics = true
	_door_body.position = Vector3(dx - dw * 0.5, dy, dz)
	_door_body.collision_layer = 1
	_door_body.collision_mask = 0
	add_child(_door_body)

	MeshBuilder.add_box_collider(_door_body, Vector3(dw, dh, dd), Vector3(dw * 0.5, dh * 0.5, 0.0))
	_update_door_meta()

	var leaf := Node3D.new()
	leaf.position = Vector3(dw * 0.5, dh * 0.5, 0.0)
	_door_body.add_child(leaf)

	var door_core_mat := MeshBuilder.make_unique_material(str(door_def.get("color", "#6e523d")), 0.86, 0.0, "wood")
	var door_stile_mat := MeshBuilder.make_unique_material("#574131", 0.87, 0.0, "wood")
	var door_panel_mat := MeshBuilder.make_unique_material("#6a503c", 0.88, 0.0, "wood")
	_door_hover_mats = [door_core_mat, door_stile_mat, door_panel_mat]

	MeshBuilder.add_box(leaf, Vector3(dw, dh, dd), Vector3.ZERO, door_core_mat, true)
	for sx in [-dw * 0.41, dw * 0.41]:
		MeshBuilder.add_box(leaf, Vector3(dw * 0.16, dh - 0.02, dd + 0.018), Vector3(sx, 0.0, 0.0), door_stile_mat)
	for rail in [[dh * 0.44, dh * 0.11], [-0.02, dh * 0.1], [-dh * 0.42, dh * 0.14]]:
		MeshBuilder.add_box(leaf, Vector3(dw * 0.72, rail[1], dd + 0.018), Vector3(0.0, rail[0], 0.0), door_stile_mat)
	for py in [dh * 0.21, -dh * 0.22]:
		MeshBuilder.add_box(leaf, Vector3(dw * 0.56, dh * 0.26, dd + 0.01), Vector3(0.0, py, 0.0), door_panel_mat)

	# Tấm thép chống đạp chân cửa & 3 lá bản lề
	MeshBuilder.add_box(leaf, Vector3(dw - 0.03, 0.14, dd + 0.022), Vector3(0.0, -dh * 0.5 + 0.085, 0.0), metal_mat)
	for hy in hinge_ys:
		MeshBuilder.add_box(leaf, Vector3(0.046, 0.082, dd + 0.016), Vector3(-dw * 0.5 + 0.024, hy - dh * 0.5, 0.0), metal_mat)

	# Ổ khóa & Tay gạt 2 mặt
	var handle_grp := Node3D.new()
	handle_grp.position = Vector3(dw * 0.37, -0.04, 0.0)
	leaf.add_child(handle_grp)
	MeshBuilder.add_box(handle_grp, Vector3(0.052, 0.22, dd + 0.024), Vector3.ZERO, metal_mat)
	MeshBuilder.add_cylinder(handle_grp, 0.015, 0.015, dd + 0.032, Vector3(0.0, -0.055, 0.0), brass_mat, 10, false, Vector3(PI * 0.5, 0.0, 0.0))
	for side in [-1.0, 1.0]:
		MeshBuilder.add_cylinder(handle_grp, 0.013, 0.015, 0.036, Vector3(0.0, 0.035, side * (dd * 0.5 + 0.014)), brass_mat, 10, false, Vector3(PI * 0.5, 0.0, 0.0))
		MeshBuilder.add_box(handle_grp, Vector3(0.135, 0.022, 0.018), Vector3(-0.055, 0.035, side * (dd * 0.5 + 0.038)), brass_mat)


func _build_cabinet_and_drawer(cab_def: Dictionary) -> void:
	_cab_id = str(cab_def.get("id", "drawer_cabinet_01"))
	_cab_name = str(cab_def.get("name", "Tủ Gỗ Ngăn Kéo Quầy Thu Ngân"))
	var dims: Array = cab_def.get("dimensions", [0.92, 0.92, 0.62])
	var init_pos: Array = cab_def.get("initialPosition", [2.2, 0.0, -3.5])
	var cw: float = float(dims[0])
	var ch: float = float(dims[1])
	var cd: float = float(dims[2])
	_cab_base_pos = Vector3(float(init_pos[0]), float(init_pos[1]), float(init_pos[2]))

	var cab_color: String = str(cab_def.get("color", "#665140"))
	var accent_color: String = str(cab_def.get("accentColor", "#bfa67a"))

	var wood_main := MeshBuilder.get_material(cab_color, 0.87, 0.0, "wood")
	var wood_dark := MeshBuilder.get_material("#3b2d23", 0.93, 0.0, "wood")
	var wood_door := MeshBuilder.get_material("#584435", 0.88, 0.0, "wood")
	var wood_pano := MeshBuilder.get_material("#6b5442", 0.86, 0.0, "wood")
	var wood_top := MeshBuilder.get_material("#5c4738", 0.84, 0.0, "wood")
	var wood_trim := MeshBuilder.get_material("#47372a", 0.88, 0.0, "wood")
	var metal_mat := MeshBuilder.get_material("#464d54", 0.60, 0.46, "metal")
	var rail_mat := MeshBuilder.get_material("#7c848c", 0.56, 0.50, "metal")
	var brass_mat := MeshBuilder.get_material(accent_color, 0.52, 0.52, "metal")

	var cab_body := StaticBody3D.new()
	cab_body.position = _cab_base_pos
	cab_body.collision_layer = 1
	cab_body.collision_mask = 0
	add_child(cab_body)

	MeshBuilder.add_box_collider(cab_body, Vector3(cw, 0.48, cd), Vector3(0.0, 0.24, 0.0))
	MeshBuilder.add_box_collider(cab_body, Vector3(cw, 0.08, cd), Vector3(0.0, ch - 0.04, 0.0))

	# Chân đế thụt & thân dưới
	MeshBuilder.add_box(cab_body, Vector3(cw - 0.06, 0.07, cd - 0.06), Vector3(0.0, 0.035, -0.01), wood_dark)
	MeshBuilder.add_box(cab_body, Vector3(cw, 0.41, cd), Vector3(0.0, 0.275, 0.0), wood_main, true)

	# 2 Cánh cửa giả giật cấp mặt tiền
	for idx in range(2):
		var door_x := -cw * 0.23 if idx == 0 else cw * 0.23
		var knob_x := cw * 0.15 if idx == 0 else -cw * 0.15
		MeshBuilder.add_box(cab_body, Vector3(cw * 0.43, 0.34, 0.016), Vector3(door_x, 0.275, cd * 0.5 + 0.008), wood_door)
		MeshBuilder.add_box(cab_body, Vector3(cw * 0.33, 0.24, 0.01), Vector3(door_x, 0.275, cd * 0.5 + 0.016), wood_pano)
		MeshBuilder.add_cylinder(cab_body, 0.015, 0.012, 0.022, Vector3(door_x + knob_x, 0.315, cd * 0.5 + 0.03), brass_mat, 10, false, Vector3(PI * 0.5, 0.0, 0.0))

	# 2 Thành bên & vách hậu khoang trên
	MeshBuilder.add_box(cab_body, Vector3(0.08, 0.4, cd), Vector3(-cw * 0.5 + 0.04, 0.68, 0.0), wood_main, true)
	MeshBuilder.add_box(cab_body, Vector3(0.08, 0.4, cd), Vector3(cw * 0.5 - 0.04, 0.68, 0.0), wood_main, true)
	MeshBuilder.add_box(cab_body, Vector3(cw - 0.16, 0.4, 0.06), Vector3(0.0, 0.68, -cd * 0.5 + 0.03), wood_door)

	# Nẹp hông & bo góc sắt
	for side in [-1.0, 1.0]:
		MeshBuilder.add_box(cab_body, Vector3(0.012, 0.72, cd - 0.08), Vector3(side * (cw * 0.5 + 0.006), 0.47, 0.0), wood_door)
		MeshBuilder.add_box(cab_body, Vector3(0.045, 0.045, 0.045), Vector3(side * (cw * 0.5 - 0.015), 0.09, cd * 0.5 - 0.015), metal_mat)

	# Nóc tủ giật cấp 2 lớp + gờ hậu
	MeshBuilder.add_box(cab_body, Vector3(cw + 0.016, 0.022, cd + 0.016), Vector3(0.0, ch - 0.068, 0.0), wood_trim)
	MeshBuilder.add_box(cab_body, Vector3(cw + 0.05, 0.056, cd + 0.05), Vector3(0.0, ch - 0.03, 0.0), wood_top, true)
	MeshBuilder.add_box(cab_body, Vector3(cw + 0.04, 0.038, 0.026), Vector3(0.0, ch + 0.016, -cd * 0.5 + 0.005), wood_door)

	# Ngăn kéo trượt
	_drawer_body = AnimatableBody3D.new()
	_drawer_body.sync_to_physics = true
	_drawer_body.position = Vector3(_cab_base_pos.x, _cab_base_pos.y + 0.62, _cab_base_pos.z + 0.04)
	_drawer_body.collision_layer = 1
	_drawer_body.collision_mask = 0
	add_child(_drawer_body)

	MeshBuilder.add_box_collider(_drawer_body, Vector3(cw * 0.76, 0.26, cd * 0.84), Vector3.ZERO)
	_update_drawer_meta()

	var drw_front_mat := MeshBuilder.make_unique_material("#6a5340", 0.85, 0.0, "wood")
	var drw_frame_mat := MeshBuilder.make_unique_material("#785f4a", 0.84, 0.0, "wood")
	_drawer_hover_mats = [drw_front_mat, drw_frame_mat]

	# Lòng ngăn kéo 4 mặt + vách ngăn giữa + 2 ray trượt kim loại
	MeshBuilder.add_box(_drawer_body, Vector3(cw * 0.76, 0.03, cd * 0.8), Vector3(0.0, -0.1, 0.0), wood_dark)
	MeshBuilder.add_box(_drawer_body, Vector3(0.03, 0.18, cd * 0.8), Vector3(-cw * 0.365, -0.01, 0.0), wood_main)
	MeshBuilder.add_box(_drawer_body, Vector3(0.03, 0.18, cd * 0.8), Vector3(cw * 0.365, -0.01, 0.0), wood_main)
	MeshBuilder.add_box(_drawer_body, Vector3(cw * 0.76, 0.18, 0.03), Vector3(0.0, -0.01, -cd * 0.385), wood_door)
	MeshBuilder.add_box(_drawer_body, Vector3(0.018, 0.09, cd * 0.74), Vector3(0.01, -0.045, 0.0), wood_trim)
	for rx in [-cw * 0.385, cw * 0.385]:
		MeshBuilder.add_box(_drawer_body, Vector3(0.014, 0.034, cd * 0.76), Vector3(rx, -0.02, -0.02), rail_mat)

	# Mặt tiền ngăn kéo giật cấp 2 lớp + tay nắm + ổ khóa nhỏ
	MeshBuilder.add_box(_drawer_body, Vector3(cw * 0.81, 0.285, 0.038), Vector3(0.0, 0.02, cd * 0.41), drw_front_mat, true)
	MeshBuilder.add_box(_drawer_body, Vector3(cw * 0.72, 0.21, 0.012), Vector3(0.0, 0.02, cd * 0.432), drw_frame_mat)

	var h_z := cd * 0.44
	MeshBuilder.add_box(_drawer_body, Vector3(0.24, 0.056, 0.008), Vector3(0.0, 0.02, h_z), metal_mat)
	for px in [-0.075, 0.075]:
		MeshBuilder.add_box(_drawer_body, Vector3(0.018, 0.022, 0.026), Vector3(px, 0.02, h_z + 0.016), brass_mat)
	MeshBuilder.add_box(_drawer_body, Vector3(0.19, 0.022, 0.018), Vector3(0.0, 0.02, h_z + 0.032), brass_mat)
	MeshBuilder.add_cylinder(_drawer_body, 0.014, 0.014, 0.012, Vector3(cw * 0.28, 0.085, cd * 0.442), brass_mat, 10, false, Vector3(PI * 0.5, 0.0, 0.0))

	# Sổ kiểm kho trong ngăn kéo
	var paper_mat := MeshBuilder.get_material("#dfd5be", 0.94, 0.0)
	var clip_mat := MeshBuilder.get_material("#586068", 0.60, 0.45, "metal")
	var notebook := Node3D.new()
	notebook.position = Vector3(0.14, -0.08, 0.08)
	notebook.rotation = Vector3(0.0, -0.18, 0.0)
	_drawer_body.add_child(notebook)
	MeshBuilder.add_box(notebook, Vector3(0.18, 0.006, 0.24), Vector3.ZERO, paper_mat)
	MeshBuilder.add_box(notebook, Vector3(0.08, 0.008, 0.022), Vector3(0.0, 0.005, -0.095), clip_mat)

	_drawer_items_root = Node3D.new()
	_drawer_body.add_child(_drawer_items_root)


func _on_hotbar_changed() -> void:
	if not state.drawer_open:
		return
	var sel_item: Variant = state.get_selected_hotbar_item()
	var sel_id: String = "" if sel_item == null else str((sel_item as Dictionary).get("instanceId", ""))
	if sel_id == _last_sel_item_id:
		return
	_last_sel_item_id = sel_id
	_rebuild_drawer_items()


func _rebuild_drawer_items() -> void:
	if _drawer_items_root == null:
		return
	for c: Node in _drawer_items_root.get_children():
		c.queue_free()
	_drawer_item_mats.clear()
	_drawer_slot_mesh = null

	# Chặn tương tác xuyên mặt tủ khi ngăn kéo đang đóng
	if not state.drawer_open:
		return

	var sel_now: Variant = state.get_selected_hotbar_item()
	_last_sel_item_id = "" if sel_now == null else str((sel_now as Dictionary).get("instanceId", ""))

	var has_item: bool = false
	for inst_var: Variant in state.storable_instances:
		var inst: Dictionary = inst_var
		if bool(inst.get("insideDrawer", false)):
			has_item = true
			var inst_id: String = str(inst["instanceId"])
			var item_node := Node3D.new()
			item_node.position = Vector3(-0.12, -0.07, 0.08)
			_drawer_items_root.add_child(item_node)
			_drawer_item_mats[inst_id] = SlotItemVisuals.build_item_visual(item_node, inst)
			MeshBuilder.add_interact_area(item_node, Vector3(0.22, 0.24, 0.22), Vector3(0.0, 0.08, 0.0), {
				"id": inst_id,
				"label": str(inst["name"]),
				"actionHint": "Nhấn [E] để lấy \"%s\" vào hành trang" % str(inst["name"]),
				"kind": "pickup_hotbar",
			})

	# Nếu slot ngăn kéo trống và người chơi đang chọn đồ trên Hotbar -> hiện khối dẫn hướng cất đồ vào ngăn kéo
	if not has_item and sel_now != null:
		var sel_dict: Dictionary = sel_now
		var guide_node := Node3D.new()
		guide_node.position = Vector3(-0.12, -0.01, 0.08)
		_drawer_items_root.add_child(guide_node)

		_drawer_slot_mesh = MeshBuilder.add_box(guide_node, Vector3(0.18, 0.14, 0.18), Vector3.ZERO, _guide_mat_idle, false)
		_drawer_slot_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		MeshBuilder.add_interact_area(guide_node, Vector3(0.26, 0.22, 0.26), Vector3.ZERO, {
			"id": "drawer_snap_slot_01",
			"label": "%s (Ngăn kéo)" % _cab_name,
			"actionHint": "Nhấn [E] để cất \"%s\" vào ngăn kéo tủ" % str(sel_dict["name"]),
			"kind": "drawer_slot",
		})


func _update_door_meta() -> void:
	if _door_body == null:
		return
	_door_body.set_meta("interact_target", {
		"id": _door_id,
		"label": _door_name,
		"actionHint": "Nhấn [E] để %s %s" % ["đóng" if state.door_open else "đẩy mở", _door_name],
		"kind": "toggle_door",
	})


func _update_drawer_meta() -> void:
	if _drawer_body == null:
		return
	_drawer_body.set_meta("interact_target", {
		"id": _cab_id,
		"label": _cab_name,
		"actionHint": "Nhấn [E] để %s ngăn kéo tủ" % ("đóng" if state.drawer_open else "kéo mở"),
		"kind": "toggle_drawer",
	})


func _on_door_changed(_is_open: bool) -> void:
	_update_door_meta()


func _on_drawer_changed(_is_open: bool) -> void:
	_update_drawer_meta()
	_rebuild_drawer_items()


func _on_hovered_changed(target: Dictionary) -> void:
	var hov_id := str(target.get("id", ""))
	var is_door := hov_id == _door_id
	for mat in _door_hover_mats:
		MeshBuilder.set_hover_emission(mat, is_door, "#5c4626", 0.52)

	var is_drw := hov_id == _cab_id
	for mat in _drawer_hover_mats:
		MeshBuilder.set_hover_emission(mat, is_drw, "#5c4626", 0.55)

	for inst_id: String in _drawer_item_mats.keys():
		var is_item: bool = (hov_id == inst_id)
		var mats: Array = _drawer_item_mats[inst_id]
		for m_i: int in range(mats.size()):
			var mat: StandardMaterial3D = mats[m_i]
			MeshBuilder.set_hover_emission(mat, is_item, "#66522e", 0.55 if m_i == 0 else 0.28)

	if _drawer_slot_mesh != null and is_instance_valid(_drawer_slot_mesh):
		var is_slot: bool = (hov_id == "drawer_snap_slot_01")
		_drawer_slot_mesh.material_override = _guide_mat_hover if is_slot else _guide_mat_idle
