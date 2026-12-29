class_name DynamicPropsGroup
extends Node3D

var state: GameState
var _bodies: Dictionary = {} # id -> RigidBody3D
var _hover_mats: Dictionary = {} # id -> Array[StandardMaterial3D]


func setup(game_state: GameState) -> void:
	state = game_state
	var items: Array = state.db.get("dynamicProps", [])
	for item_def in items:
		_spawn_dynamic_prop(item_def)
	state.hovered_target_changed.connect(_on_hovered_changed)


func spawn_custom_prop(item_def: Dictionary, world_transform: Transform3D) -> void:
	_spawn_dynamic_prop(item_def, true, world_transform)


func _physics_process(_delta: float) -> void:
	if state == null:
		return

	for prop_id in _bodies.keys():
		var rb: RigidBody3D = _bodies[prop_id]
		if not is_instance_valid(rb):
			continue

		if state.held_dynamic_id != prop_id:
			if rb.gravity_scale < 0.5:
				rb.gravity_scale = 1.0
			continue

		# Xử lý lệnh Ném [Q/LMB] hoặc Đặt nhẹ [R/E]
		if state.pending_throw_action != "":
			var action := state.pending_throw_action
			rb.gravity_scale = 1.0
			rb.sleeping = false
			if action == "throw":
				var d := state.throw_direction
				rb.linear_velocity = Vector3(d.x * 11.2, d.y * 9.5 + 1.4, d.z * 11.2)
				rb.angular_velocity = Vector3(2.2, 1.4, -1.8)
			else:
				rb.linear_velocity = Vector3(state.player_forward.x * 0.6, -0.35, state.player_forward.z * 0.6)
				rb.angular_velocity = Vector3.ZERO
			state.clear_held_action()
			state.set_held_dynamic("")
			continue

		# Kéo mượt vật thể trước mặt nhân vật
		rb.gravity_scale = 0.0
		rb.sleeping = false
		var to_target := state.hold_point - rb.global_position
		rb.linear_velocity = to_target * 16.0
		rb.angular_velocity = rb.angular_velocity * 0.7


func _spawn_dynamic_prop(item: Dictionary, use_world_xform: bool = false, world_xform: Transform3D = Transform3D.IDENTITY) -> void:
	var prop_id: String = str(item.get("id", ""))
	var prop_name: String = str(item.get("name", "Vật phẩm"))
	var shape: String = str(item.get("shape", "carton_box"))
	var dims: Array = item.get("dimensions", [0.5, 0.4, 0.5])
	var init_pos: Array = item.get("initialPosition", [-2.5, 0.5, -2.0])
	var init_rot: Array = item.get("initialRotation", [0.0, 0.0, 0.0])
	var w: float = float(dims[0])
	var h: float = float(dims[1])
	var d: float = float(dims[2])

	var rb := RigidBody3D.new()
	if use_world_xform:
		rb.top_level = true
		rb.transform = world_xform
	else:
		rb.position = Vector3(float(init_pos[0]), float(init_pos[1]), float(init_pos[2]))
		rb.rotation = Vector3(float(init_rot[0]), float(init_rot[1]), float(init_rot[2]))
	rb.mass = float(item.get("mass", 2.0))
	rb.linear_damp = 0.65
	rb.angular_damp = 0.8
	rb.continuous_cd = true
	rb.collision_layer = 1
	rb.collision_mask = 1 | 4
	rb.set_meta("interact_target", {
		"id": prop_id,
		"label": prop_name,
		"actionHint": "Nhấn [E] để nhặt %s" % prop_name,
		"kind": "pickup_dynamic",
	})

	var phys_mat := PhysicsMaterial.new()
	phys_mat.friction = 0.85
	phys_mat.bounce = 0.12
	rb.physics_material_override = phys_mat

	MeshBuilder.add_box_collider(rb, Vector3(w, h, d))
	add_child(rb)

	var color_hex: String = str(item.get("color", "#a9825a"))
	var accent_hex: String = str(item.get("accentColor", "#6e4f32"))
	var h_mats: Array[StandardMaterial3D] = []

	match shape:
		"carton_box":
			_build_carton_visual(rb, w, h, d, color_hex, accent_hex, h_mats)
		"water_jug":
			_build_water_jug_visual(rb, w, h, color_hex, accent_hex, h_mats)
		"crowbar":
			_build_crowbar_visual(rb, h, color_hex, accent_hex, h_mats)

	_bodies[prop_id] = rb
	_hover_mats[prop_id] = h_mats


func _build_carton_visual(parent: Node3D, w: float, h: float, d: float, color_hex: String, tape_hex: String, out_hover: Array[StandardMaterial3D]) -> void:
	var box_mat := MeshBuilder.make_unique_material(color_hex, 0.91, 0.0, "cardboard")
	out_hover.append(box_mat)
	var tape_mat := MeshBuilder.get_material(tape_hex, 0.76, 0.0)
	var grip_mat := MeshBuilder.get_material("#36281c", 0.94, 0.0)
	var strap_mat := MeshBuilder.get_material("#3c4045", 0.82, 0.0)
	var paper_mat := MeshBuilder.get_material("#e3dac9", 0.92, 0.0)
	var ink_dark := MeshBuilder.get_material("#2a2622", 0.90, 0.0)
	var ink_mid := MeshBuilder.get_material("#6e6357", 0.90, 0.0)
	var arrow_mat := MeshBuilder.get_material("#9c4838", 0.90, 0.0)

	# Thân thùng & 2 cánh nắp gập
	MeshBuilder.add_box(parent, Vector3(w, h, d), Vector3.ZERO, box_mat, true)
	for fz in [-d * 0.245, d * 0.245]:
		MeshBuilder.add_box(parent, Vector3(w - 0.008, 0.005, d * 0.475), Vector3(0.0, h * 0.5 + 0.002, fz), box_mat)

	# Băng keo dán niêm phong đỉnh & 2 bên hông
	MeshBuilder.add_box(parent, Vector3(w + 0.008, 0.004, 0.072), Vector3(0.0, h * 0.5 + 0.006, 0.0), tape_mat)
	for tx in [-w * 0.5 - 0.003, w * 0.5 + 0.003]:
		MeshBuilder.add_box(parent, Vector3(0.004, h * 0.28, 0.072), Vector3(tx, h * 0.36, 0.0), tape_mat)

	# 2 Khe tay cầm khoét âm 2 bên hông
	for hx in [-w * 0.5 - 0.002, w * 0.5 + 0.002]:
		MeshBuilder.add_box(parent, Vector3(0.005, 0.036, 0.12), Vector3(hx, h * 0.14, 0.0), grip_mat)

	# 2 Dây đai đóng hàng nhựa
	for sx in [-w * 0.28, w * 0.28]:
		MeshBuilder.add_box(parent, Vector3(0.014, h + 0.012, d + 0.01), Vector3(sx, 0.0, 0.0), strap_mat)

	# Nhãn kho hàng + vạch in & dấu mũi tên đỏ mặt trước
	var lbl := Node3D.new()
	lbl.position = Vector3(w * 0.12, 0.03, d * 0.5 + 0.003)
	parent.add_child(lbl)
	MeshBuilder.add_box(lbl, Vector3(w * 0.4, h * 0.34, 0.002), Vector3.ZERO, paper_mat)
	MeshBuilder.add_box(lbl, Vector3(w * 0.32, 0.014, 0.002), Vector3(0.0, h * 0.07, 0.0015), ink_dark)
	MeshBuilder.add_box(lbl, Vector3(w * 0.24, 0.01, 0.002), Vector3(-w * 0.04, -h * 0.02, 0.0015), ink_mid)
	MeshBuilder.add_box(lbl, Vector3(w * 0.3, 0.02, 0.002), Vector3(0.0, -h * 0.09, 0.0015), ink_dark)
	MeshBuilder.add_box(parent, Vector3(0.055, 0.055, 0.003), Vector3(-w * 0.32, -h * 0.24, d * 0.5 + 0.003), arrow_mat)


func _build_water_jug_visual(parent: Node3D, w: float, h: float, color_hex: String, accent_hex: String, out_hover: Array[StandardMaterial3D]) -> void:
	var jug_mat := MeshBuilder.make_unique_material(color_hex, 0.78, 0.0, "plastic_matte")
	out_hover.append(jug_mat)
	var accent_mat := MeshBuilder.get_material(accent_hex, 0.75, 0.0)
	var band_white := MeshBuilder.get_material("#d8e3e8", 0.88, 0.0)

	# Đế, thân, 3 vòng gân, dải nhãn, vai, vòng cổ, nắp & quai 3 mảnh
	MeshBuilder.add_cylinder(parent, w * 0.5, w * 0.47, h * 0.1, Vector3(0.0, -h * 0.44, 0.0), jug_mat, 16)
	MeshBuilder.add_cylinder(parent, w * 0.48, w * 0.495, h * 0.68, Vector3(0.0, -h * 0.07, 0.0), jug_mat, 16, true)
	for ry in [-h * 0.27, -h * 0.07, h * 0.13]:
		MeshBuilder.add_cylinder(parent, w * 0.508, w * 0.508, 0.018, Vector3(0.0, ry, 0.0), jug_mat, 16)

	MeshBuilder.add_cylinder(parent, w * 0.502, w * 0.502, h * 0.24, Vector3(0.0, -h * 0.07, 0.0), band_white, 16)
	MeshBuilder.add_cylinder(parent, w * 0.505, w * 0.505, h * 0.07, Vector3(0.0, -h * 0.07, 0.0), accent_mat, 16)

	MeshBuilder.add_cylinder(parent, 0.052, w * 0.47, h * 0.12, Vector3(0.0, h * 0.32, 0.0), jug_mat, 16, true)
	MeshBuilder.add_cylinder(parent, 0.058, 0.058, 0.022, Vector3(0.0, h * 0.4, 0.0), accent_mat, 14)
	MeshBuilder.add_cylinder(parent, 0.048, 0.05, 0.056, Vector3(0.0, h * 0.445, 0.0), accent_mat, 14, true)
	MeshBuilder.add_cylinder(parent, 0.042, 0.046, 0.01, Vector3(0.0, h * 0.476, 0.0), accent_mat, 14)

	var handle := Node3D.new()
	handle.position = Vector3(0.078, h * 0.345, 0.0)
	parent.add_child(handle)
	MeshBuilder.add_box(handle, Vector3(0.068, 0.022, 0.028), Vector3(-0.018, 0.042, 0.0), accent_mat, false, Vector3(0.0, 0.0, -0.18))
	MeshBuilder.add_box(handle, Vector3(0.062, 0.022, 0.028), Vector3(-0.012, -0.045, 0.0), accent_mat, false, Vector3(0.0, 0.0, 0.25))
	MeshBuilder.add_box(handle, Vector3(0.024, 0.1, 0.03), Vector3(0.018, 0.0, 0.0), accent_mat)


func _build_crowbar_visual(parent: Node3D, h: float, color_hex: String, steel_hex: String, out_hover: Array[StandardMaterial3D]) -> void:
	var bar_mat := MeshBuilder.make_unique_material(color_hex, 0.62, 0.45, "metal")
	out_hover.append(bar_mat)
	var grip_mat := MeshBuilder.get_material("#272b30", 0.90, 0.0)
	var steel_mat := MeshBuilder.get_material(steel_hex, 0.55, 0.56, "metal")
	var tip_mat := MeshBuilder.get_material("#767e87", 0.52, 0.58, "metal")

	# Thân thép lục giác, tay bọc cao su, cổ cong + 2 ngạnh chữ V + đầu nạy dẹp
	MeshBuilder.add_cylinder(parent, 0.017, 0.017, h * 0.84, Vector3.ZERO, bar_mat, 6, true)
	MeshBuilder.add_cylinder(parent, 0.022, 0.022, h * 0.26, Vector3(0.0, -h * 0.06, 0.0), grip_mat, 8)
	for cy in [-h * 0.19, h * 0.07]:
		MeshBuilder.add_cylinder(parent, 0.024, 0.024, 0.014, Vector3(0.0, cy, 0.0), steel_mat, 8)

	MeshBuilder.add_box(parent, Vector3(0.068, 0.028, 0.032), Vector3(0.022, h * 0.43, 0.0), steel_mat, true, Vector3(0.0, 0.0, -0.45))
	for cz in [-0.011, 0.011]:
		MeshBuilder.add_box(parent, Vector3(0.064, 0.016, 0.012), Vector3(0.066, h * 0.405, cz), tip_mat, true, Vector3(0.0, 0.0, -1.15))

	MeshBuilder.add_box(parent, Vector3(0.032, 0.078, 0.038), Vector3(-0.01, -h * 0.43, 0.0), steel_mat, true, Vector3(0.0, 0.0, 0.18))
	MeshBuilder.add_box(parent, Vector3(0.018, 0.032, 0.04), Vector3(-0.018, -h * 0.475, 0.0), tip_mat, false, Vector3(0.0, 0.0, 0.24))


func _on_hovered_changed(target: Dictionary) -> void:
	var hov_id: String = str(target.get("id", ""))
	for prop_id: String in _hover_mats.keys():
		var is_hov: bool = (hov_id == prop_id and state.held_dynamic_id != prop_id)
		for mat: StandardMaterial3D in _hover_mats[prop_id]:
			MeshBuilder.set_hover_emission(mat, is_hov, "#66522e", 0.55)
