class_name StorageChestProp
extends StaticBody3D

const W := 1.2
const D := 0.74
const BASE_H := 0.56
const LID_H := 0.16
const TOTAL_H := BASE_H + LID_H
const WALL_T := 0.06
const FOOT_H := 0.05

var state: GameState
var chest_id: String = "chest_test_gym_01"

var _lid_pivot: Node3D
var _current_angle: float = 0.0
var _hover_mats: Array[StandardMaterial3D] = []


func setup(game_state: GameState, p_chest_id: String, pos: Vector3) -> void:
	state = game_state
	chest_id = p_chest_id
	position = pos
	collision_layer = 1
	collision_mask = 0

	MeshBuilder.add_box_collider(self, Vector3(W, TOTAL_H, D), Vector3(0.0, TOTAL_H * 0.5, 0.0))
	_update_interact_meta()
	_build_visuals()

	state.hovered_target_changed.connect(_on_hovered_changed)
	state.chests_changed.connect(_on_chests_changed)


func _process(delta: float) -> void:
	if state == null or _lid_pivot == null:
		return
	var dt := minf(delta, 0.05)
	var chest_data: Dictionary = state.chests.get(chest_id, {})
	var is_open: bool = bool(chest_data.get("isOpen", false))
	var target_angle := deg_to_rad(75.0) if is_open else 0.0
	_current_angle = lerpf(_current_angle, target_angle, 1.0 - exp(-10.0 * dt))
	_lid_pivot.rotation.x = _current_angle


func _build_visuals() -> void:
	var wall_h := BASE_H - FOOT_H
	var wall_cy := FOOT_H + wall_h * 0.5
	var strap_xs := [-W * 0.28, W * 0.28]

	var wood_outer := MeshBuilder.make_unique_material("#6b442a", 0.88, 0.0, "wood")
	var wood_lid := MeshBuilder.make_unique_material("#744b2f", 0.86, 0.0, "wood")
	var wood_lid_cap := MeshBuilder.make_unique_material("#7e5335", 0.84, 0.0, "wood")
	_hover_mats = [wood_outer, wood_lid, wood_lid_cap]

	var wood_inner := MeshBuilder.get_material("#2c1d14", 0.95, 0.0, "wood")
	var wood_divider := MeshBuilder.get_material("#3d291c", 0.92, 0.0, "wood")
	var wood_foot := MeshBuilder.get_material("#3b2619", 0.95, 0.0, "wood")
	var iron_mat := MeshBuilder.get_material("#3a3f47", 0.52, 0.56, "metal")
	var iron_dark := MeshBuilder.get_material("#2a2e35", 0.54, 0.54, "metal")
	var brass_mat := MeshBuilder.get_material("#c49b45", 0.50, 0.56, "metal")
	var keyhole_mat := MeshBuilder.get_material("#171412", 0.90, 0.0)

	# 2 Chân đế gỗ
	for fx in [-W * 0.5 + 0.14, W * 0.5 - 0.14]:
		MeshBuilder.add_box(self, Vector3(0.14, FOOT_H, D - 0.04), Vector3(fx, FOOT_H * 0.5, 0.0), wood_foot)

	# Đáy rương + Vách ngăn thấp bên trong
	MeshBuilder.add_box(self, Vector3(W - 0.02, 0.06, D - 0.02), Vector3(0.0, FOOT_H + 0.03, 0.0), wood_inner)
	MeshBuilder.add_box(self, Vector3(0.03, 0.1, D - WALL_T * 2.0 - 0.02), Vector3(0.0, FOOT_H + 0.11, 0.0), wood_divider)

	# 4 Vách thân rương
	MeshBuilder.add_box(self, Vector3(W, wall_h, WALL_T), Vector3(0.0, wall_cy, -(D * 0.5 - WALL_T * 0.5)), wood_outer, true)
	MeshBuilder.add_box(self, Vector3(W, wall_h, WALL_T), Vector3(0.0, wall_cy, D * 0.5 - WALL_T * 0.5), wood_outer, true)
	MeshBuilder.add_box(self, Vector3(WALL_T, wall_h, D - WALL_T * 2.0), Vector3(-(W * 0.5 - WALL_T * 0.5), wall_cy, 0.0), wood_outer, true)
	MeshBuilder.add_box(self, Vector3(WALL_T, wall_h, D - WALL_T * 2.0), Vector3(W * 0.5 - WALL_T * 0.5, wall_cy, 0.0), wood_outer, true)

	# Lớp lót tối màu mặt trong 4 vách
	MeshBuilder.add_box(self, Vector3(W - WALL_T * 2.0, wall_h - 0.04, 0.008), Vector3(0.0, wall_cy, -(D * 0.5 - WALL_T - 0.004)), wood_inner)
	MeshBuilder.add_box(self, Vector3(W - WALL_T * 2.0, wall_h - 0.04, 0.008), Vector3(0.0, wall_cy, D * 0.5 - WALL_T - 0.004), wood_inner)
	MeshBuilder.add_box(self, Vector3(0.008, wall_h - 0.04, D - WALL_T * 2.0), Vector3(-(W * 0.5 - WALL_T - 0.004), wall_cy, 0.0), wood_inner)
	MeshBuilder.add_box(self, Vector3(0.008, wall_h - 0.04, D - WALL_T * 2.0), Vector3(W * 0.5 - WALL_T - 0.004, wall_cy, 0.0), wood_inner)

	# 4 Thanh bo góc kim loại
	for corner in [
		Vector2(-(W * 0.5 - 0.02), -(D * 0.5 - 0.02)),
		Vector2(W * 0.5 - 0.02, -(D * 0.5 - 0.02)),
		Vector2(-(W * 0.5 - 0.02), D * 0.5 - 0.02),
		Vector2(W * 0.5 - 0.02, D * 0.5 - 0.02),
	]:
		MeshBuilder.add_box(self, Vector3(0.06, wall_h + 0.008, 0.06), Vector3(corner.x, wall_cy, corner.y), iron_dark)

	# Viền sắt ngang trên & dưới 4 mặt
	for ry in [FOOT_H + 0.025, BASE_H - 0.022]:
		MeshBuilder.add_box(self, Vector3(W + 0.02, 0.042, 0.012), Vector3(0.0, ry, -(D * 0.5 + 0.006)), iron_mat)
		MeshBuilder.add_box(self, Vector3(W + 0.02, 0.042, 0.012), Vector3(0.0, ry, D * 0.5 + 0.006), iron_mat)
		MeshBuilder.add_box(self, Vector3(0.012, 0.042, D + 0.02), Vector3(-(W * 0.5 + 0.006), ry, 0.0), iron_mat)
		MeshBuilder.add_box(self, Vector3(0.012, 0.042, D + 0.02), Vector3(W * 0.5 + 0.006, ry, 0.0), iron_mat)

	# 2 Đai sắt dọc & 2 Bản lề sau (+Z)
	for sx in strap_xs:
		MeshBuilder.add_box(self, Vector3(0.075, wall_h, 0.014), Vector3(sx, wall_cy, -(D * 0.5 + 0.009)), iron_mat)
		MeshBuilder.add_box(self, Vector3(0.075, wall_h, 0.014), Vector3(sx, wall_cy, D * 0.5 + 0.009), iron_mat)
		MeshBuilder.add_box(self, Vector3(0.105, 0.045, 0.032), Vector3(sx, BASE_H, D * 0.5 + 0.016), iron_dark)

	# 2 Tay cầm 2 hông (-X, +X)
	for side in [-1.0, 1.0]:
		var hgroup := Node3D.new()
		hgroup.position = Vector3(side * (W * 0.5 + 0.008), wall_cy + 0.04, 0.0)
		add_child(hgroup)
		MeshBuilder.add_box(hgroup, Vector3(0.016, 0.14, 0.24), Vector3.ZERO, iron_dark)
		for hz in [-0.075, 0.075]:
			MeshBuilder.add_box(hgroup, Vector3(0.024, 0.035, 0.024), Vector3(side * 0.018, -0.01, hz), iron_mat)
		MeshBuilder.add_box(hgroup, Vector3(0.022, 0.024, 0.19), Vector3(side * 0.032, -0.025, 0.0), brass_mat)

	# Ổ khóa mặt trước (-Z)
	var lock_grp := Node3D.new()
	lock_grp.position = Vector3(0.0, BASE_H - 0.075, -(D * 0.5 + 0.014))
	add_child(lock_grp)
	MeshBuilder.add_box(lock_grp, Vector3(0.15, 0.13, 0.016), Vector3.ZERO, brass_mat)
	MeshBuilder.add_box(lock_grp, Vector3(0.024, 0.045, 0.006), Vector3(0.0, -0.018, -0.01), keyhole_mat)

	# Nắp rương 2 tầng giật cấp (Pivot tại bản lề sau +Z)
	_lid_pivot = Node3D.new()
	_lid_pivot.position = Vector3(0.0, BASE_H, D * 0.5)
	add_child(_lid_pivot)

	MeshBuilder.add_box(_lid_pivot, Vector3(W + 0.04, 0.08, D + 0.04), Vector3(0.0, 0.04, -D * 0.5), wood_lid, true)
	MeshBuilder.add_box(_lid_pivot, Vector3(W - 0.06, 0.065, D - 0.06), Vector3(0.0, 0.11, -D * 0.5), wood_lid_cap, true)

	for sx in strap_xs:
		MeshBuilder.add_box(_lid_pivot, Vector3(0.078, 0.016, D - 0.04), Vector3(sx, 0.148, -D * 0.5), iron_mat)
		MeshBuilder.add_box(_lid_pivot, Vector3(0.078, 0.11, 0.014), Vector3(sx, 0.065, -(D + 0.024)), iron_mat)
		MeshBuilder.add_box(_lid_pivot, Vector3(0.078, 0.11, 0.014), Vector3(sx, 0.065, 0.024), iron_mat)

	# Chốt khóa trên nắp
	MeshBuilder.add_box(_lid_pivot, Vector3(0.068, 0.11, 0.016), Vector3(0.0, 0.012, -(D + 0.032)), brass_mat)


func _update_interact_meta() -> void:
	var is_active := state.active_modal == "chest" and state.active_chest_id == chest_id
	set_meta("interact_target", {
		"id": chest_id,
		"label": "Rương Tiếp Tế",
		"actionHint": "Nhấn [E] để đóng rương" if is_active else "Nhấn [E] để mở rương",
		"kind": "open_chest",
		"payload": {"chestId": chest_id},
	})


func _on_chests_changed(changed_id: String) -> void:
	if changed_id == chest_id:
		_update_interact_meta()


func _on_hovered_changed(target: Dictionary) -> void:
	var is_hov := str(target.get("id", "")) == chest_id
	for mat in _hover_mats:
		MeshBuilder.set_hover_emission(mat, is_hov, "#5c4626", 0.45)
