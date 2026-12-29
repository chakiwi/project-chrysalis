class_name StressTestSpawner
extends Node3D

var state: GameState
var _container: Node3D


func setup(game_state: GameState) -> void:
	state = game_state
	state.stress_test_changed.connect(_on_stress_test_changed)


func _on_stress_test_changed(enabled: bool) -> void:
	_clear()
	if enabled:
		_spawn_stress_test()


func _clear() -> void:
	if _container != null and is_instance_valid(_container):
		_container.queue_free()
		_container = null


func _spawn_stress_test() -> void:
	_container = Node3D.new()
	_container.name = "StressTestGroup"
	# Đặt cụm Stress Test sang dãy ô đất trống phía Nam qua đường (Z = +16.5, cao độ nền ô đất y = 0.08) để không đè lên Phòng Gym & Tiệm Tạp Hóa!
	_container.position = Vector3(0.0, 0.08, 16.5)
	add_child(_container)

	# 1. Tạo 4 vách tường kho lớn quanh biên sân 30x30m
	var wall_body := StaticBody3D.new()
	wall_body.collision_layer = 1
	wall_body.collision_mask = 0
	_container.add_child(wall_body)

	var wall_mat := MeshBuilder.get_material("#4c5259", 0.92, 0.0, "concrete")
	var wall_trim := MeshBuilder.get_material("#3b4047", 0.88, 0.15, "metal")
	var wall_h := 4.8
	var half := 14.7

	var wall_defs := [
		[Vector3(29.6, wall_h, 0.35), Vector3(0.0, wall_h * 0.5, -half)],
		[Vector3(29.6, wall_h, 0.35), Vector3(0.0, wall_h * 0.5, half)],
		[Vector3(0.35, wall_h, 29.6), Vector3(-half, wall_h * 0.5, 0.0)],
		[Vector3(0.35, wall_h, 29.6), Vector3(half, wall_h * 0.5, 0.0)],
	]
	for wd in wall_defs:
		MeshBuilder.add_box(wall_body, wd[0], wd[1], wall_mat, false)
		MeshBuilder.add_box_collider(wall_body, wd[0], wd[1])
		# Nẹp đỉnh tường
		var trim_sz: Vector3 = wd[0]
		trim_sz.y = 0.18
		var trim_pos: Vector3 = wd[1]
		trim_pos.y = wall_h + 0.09
		MeshBuilder.add_box(wall_body, trim_sz, trim_pos, wall_trim, false)

	# 2. Tính toán vị trí 28 kệ sắt dọc 4 hành lang biên (7 kệ/cạnh)
	var shelf_transforms: Array[Transform3D] = []
	for i in range(7):
		var offset := -8.4 + float(i) * 2.8
		# Bắc (-Z), hướng vào trong (+Z)
		shelf_transforms.append(Transform3D(Basis.IDENTITY, Vector3(offset, 0.0, -11.8)))
		# Nam (+Z), xoay 180°
		shelf_transforms.append(Transform3D(Basis.from_euler(Vector3(0.0, PI, 0.0)), Vector3(offset, 0.0, 11.8)))
		# Tây (-X), xoay +90°
		shelf_transforms.append(Transform3D(Basis.from_euler(Vector3(0.0, PI * 0.5, 0.0)), Vector3(-11.8, 0.0, offset)))
		# Đông (+X), xoay -90°
		shelf_transforms.append(Transform3D(Basis.from_euler(Vector3(0.0, -PI * 0.5, 0.0)), Vector3(11.8, 0.0, offset)))

	# Static collider đơn giản cho 28 kệ
	var shelf_colliders := StaticBody3D.new()
	shelf_colliders.collision_layer = 1
	shelf_colliders.collision_mask = 0
	_container.add_child(shelf_colliders)
	for st in shelf_transforms:
		var col := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(1.8, 1.85, 0.6)
		col.shape = box
		col.transform = st * Transform3D(Basis.IDENTITY, Vector3(0.0, 0.925, 0.0))
		shelf_colliders.add_child(col)

	# 3. MultiMeshInstance3D cho toàn bộ trụ kệ (28 * 4 = 112 trụ)
	var post_mm := MultiMesh.new()
	post_mm.transform_format = MultiMesh.TRANSFORM_3D
	var post_mesh := BoxMesh.new()
	post_mesh.size = Vector3(0.055, 1.85, 0.055)
	post_mm.mesh = post_mesh
	post_mm.instance_count = shelf_transforms.size() * 4

	var p_idx := 0
	var local_posts := [
		Vector3(-0.87, 0.925, -0.27),
		Vector3(0.87, 0.925, -0.27),
		Vector3(-0.87, 0.925, 0.27),
		Vector3(0.87, 0.925, 0.27),
	]
	for st in shelf_transforms:
		for lp in local_posts:
			post_mm.set_instance_transform(p_idx, st * Transform3D(Basis.IDENTITY, lp))
			p_idx += 1

	var post_mmi := MultiMeshInstance3D.new()
	post_mmi.multimesh = post_mm
	post_mmi.material_override = MeshBuilder.get_material("#464d54", 0.72, 0.40, "metal")
	post_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_container.add_child(post_mmi)

	# 4. MultiMeshInstance3D cho toàn bộ mâm tầng kệ (28 * 4 = 112 mâm)
	var deck_mm := MultiMesh.new()
	deck_mm.transform_format = MultiMesh.TRANSFORM_3D
	var deck_mesh := BoxMesh.new()
	deck_mesh.size = Vector3(1.78, 0.036, 0.58)
	deck_mm.mesh = deck_mesh
	deck_mm.instance_count = shelf_transforms.size() * 4

	var d_idx := 0
	var deck_ys := [0.34, 0.88, 1.42, 1.82]
	for st in shelf_transforms:
		for dy in deck_ys:
			deck_mm.set_instance_transform(d_idx, st * Transform3D(Basis.IDENTITY, Vector3(0.0, dy, 0.0)))
			d_idx += 1

	var deck_mmi := MultiMeshInstance3D.new()
	deck_mmi.multimesh = deck_mm
	deck_mmi.material_override = MeshBuilder.get_material("#636c75", 0.76, 0.34, "metal")
	deck_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_container.add_child(deck_mmi)

	# 5. MultiMeshInstance3D cho ~224 vật phẩm đặt trên 28 kệ (28 * 8 = 224 lon/hộp)
	var item_mm := MultiMesh.new()
	item_mm.transform_format = MultiMesh.TRANSFORM_3D
	item_mm.use_colors = true
	var item_mesh := CylinderMesh.new()
	item_mesh.top_radius = 0.075
	item_mesh.bottom_radius = 0.075
	item_mesh.height = 0.18
	item_mesh.radial_segments = 10
	item_mm.mesh = item_mesh
	item_mm.instance_count = shelf_transforms.size() * 8

	var palette := [
		Color("#b55239"),
		Color("#3d6b7d"),
		Color("#7d5c3d"),
		Color("#4f7a5a"),
		Color("#a9825a"),
		Color("#6f93a6"),
	]
	var slot_offsets := [
		Vector3(-0.52, 0.45, 0.04),
		Vector3(0.0, 0.45, 0.04),
		Vector3(0.52, 0.45, 0.04),
		Vector3(-0.52, 0.99, 0.04),
		Vector3(0.0, 0.99, 0.04),
		Vector3(0.52, 0.99, 0.04),
		Vector3(-0.35, 1.53, 0.04),
		Vector3(0.35, 1.53, 0.04),
	]
	var it_idx := 0
	for s_i in range(shelf_transforms.size()):
		var st := shelf_transforms[s_i]
		for k in range(slot_offsets.size()):
			item_mm.set_instance_transform(it_idx, st * Transform3D(Basis.IDENTITY, slot_offsets[k]))
			item_mm.set_instance_color(it_idx, palette[(s_i + k) % palette.size()])
			it_idx += 1

	var item_mat := StandardMaterial3D.new()
	item_mat.vertex_color_use_as_albedo = true
	item_mat.roughness = 0.84
	item_mat.metallic = 0.08

	var item_mmi := MultiMeshInstance3D.new()
	item_mmi.multimesh = item_mm
	item_mmi.material_override = item_mat
	item_mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_container.add_child(item_mmi)

	# 6. Sinh thêm 12 thùng vật lý RigidBody3D xung quanh sân
	var crate_mat := MeshBuilder.get_material("#9b7650", 0.90, 0.0, "cardboard")
	var tape_mat := MeshBuilder.get_material("#59412a", 0.78, 0.0)
	var crate_clusters := [
		Vector3(-6.8, 0.0, -5.8),
		Vector3(6.8, 0.0, -5.8),
		Vector3(-6.8, 0.0, 5.8),
		Vector3(6.8, 0.0, 5.8),
	]
	for c_idx in range(crate_clusters.size()):
		var base_p: Vector3 = crate_clusters[c_idx]
		for stack_i in range(3):
			var rb := RigidBody3D.new()
			rb.mass = 2.0
			rb.linear_damp = 0.5
			rb.angular_damp = 0.7
			rb.collision_layer = 1
			rb.collision_mask = 1 | 4
			var ox := (float(stack_i % 2) - 0.5) * 0.56 if stack_i < 2 else 0.0
			var oy := 0.25 if stack_i < 2 else 0.72
			rb.position = base_p + Vector3(ox, oy, 0.0)
			MeshBuilder.add_box_collider(rb, Vector3(0.48, 0.44, 0.48))
			MeshBuilder.add_box(rb, Vector3(0.48, 0.44, 0.48), Vector3.ZERO, crate_mat, false)
			MeshBuilder.add_box(rb, Vector3(0.49, 0.008, 0.07), Vector3(0.0, 0.222, 0.0), tape_mat, false)
			_container.add_child(rb)
