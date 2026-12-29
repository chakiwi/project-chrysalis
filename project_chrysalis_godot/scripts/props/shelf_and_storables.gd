class_name ShelfAndStorablesProp
extends Node3D

var state: GameState
var _shelf_def: Dictionary = {}
var _shelf_body: StaticBody3D
var _slots_root: Node3D
var _floor_items_root: Node3D

var _item_hover_mats: Dictionary = {} # instanceId -> Array[StandardMaterial3D]
var _slot_guide_meshes: Dictionary = {} # slotTargetId -> MeshInstance3D
var _slot_occupancy: Dictionary = {} # slot_id -> instanceId hoặc null
var _guide_mat_idle: StandardMaterial3D
var _guide_mat_hover: StandardMaterial3D
var _last_sel_item_id: String = "__init__"


func setup(game_state: GameState) -> void:
	state = game_state
	var fixtures: Dictionary = state.db.get("fixtures", {})
	_shelf_def = fixtures.get("shelf", {})

	_build_shelf_structure()

	_slots_root = Node3D.new()
	_shelf_body.add_child(_slots_root)

	_floor_items_root = Node3D.new()
	_floor_items_root.top_level = true
	add_child(_floor_items_root)

	_guide_mat_idle = MeshBuilder.get_material("#7dd3fc", 0.85, 0.0, "", "#38bdf8", 0.25, 0.24)
	_guide_mat_hover = MeshBuilder.get_material("#fbbf24", 0.85, 0.0, "", "#fbbf24", 0.55, 0.48)

	state.storables_changed.connect(_rebuild_items_and_guides)
	state.hotbar_changed.connect(_on_hotbar_changed)
	state.hovered_target_changed.connect(_on_hovered_changed)

	_rebuild_items_and_guides()


func _build_shelf_structure() -> void:
	var dims: Array = _shelf_def.get("dimensions", [1.8, 1.85, 0.6])
	var init_pos: Array = _shelf_def.get("initialPosition", [0.2, 0.0, -3.6])
	var sw: float = float(dims[0])
	var sh: float = float(dims[1])
	var sd: float = float(dims[2])

	_shelf_body = StaticBody3D.new()
	_shelf_body.position = Vector3(float(init_pos[0]), float(init_pos[1]), float(init_pos[2]))
	_shelf_body.collision_layer = 1
	_shelf_body.collision_mask = 0
	add_child(_shelf_body)

	MeshBuilder.add_box_collider(_shelf_body, Vector3(sw, sh, sd), Vector3(0.0, sh * 0.5, 0.0))

	var post_mat := MeshBuilder.get_material(str(_shelf_def.get("color", "#464d54")), 0.72, 0.40, "metal")
	var deck_mat := MeshBuilder.get_material(str(_shelf_def.get("accentColor", "#636c75")), 0.76, 0.34, "metal")
	var lip_mat := MeshBuilder.get_material("#4e565e", 0.68, 0.42, "metal")
	var side_lip_mat := MeshBuilder.get_material("#464d54", 0.70, 0.40, "metal")
	var brace_mat := MeshBuilder.get_material("#3f464d", 0.68, 0.44, "metal")
	var gusset_mat := MeshBuilder.get_material("#586068", 0.60, 0.48, "metal")
	var foot_mat := MeshBuilder.get_material("#23272c", 0.92, 0.0)
	var tag_mat := MeshBuilder.get_material("#dcd4c0", 0.92, 0.0)

	# 4 Trụ chữ L không chồng mặt + đế cao su
	var post_corners := [
		[-sw * 0.5 + 0.03, -sd * 0.5 + 0.03, 1.0, 1.0],
		[sw * 0.5 - 0.03, -sd * 0.5 + 0.03, -1.0, 1.0],
		[-sw * 0.5 + 0.03, sd * 0.5 - 0.03, 1.0, -1.0],
		[sw * 0.5 - 0.03, sd * 0.5 - 0.03, -1.0, -1.0],
	]
	for pc in post_corners:
		var px: float = pc[0]
		var pz: float = pc[1]
		var dx: float = pc[2]
		var dz: float = pc[3]
		var pgrp := Node3D.new()
		pgrp.position = Vector3(px, 0.0, pz)
		_shelf_body.add_child(pgrp)
		MeshBuilder.add_box(pgrp, Vector3(0.056, sh, 0.014), Vector3(dx * 0.004, sh * 0.5, -dz * 0.022), post_mat, true)
		MeshBuilder.add_box(pgrp, Vector3(0.014, sh, 0.042), Vector3(-dx * 0.017, sh * 0.5, dz * 0.006), post_mat, true)
		MeshBuilder.add_box(pgrp, Vector3(0.072, 0.03, 0.072), Vector3(0.0, 0.015, 0.0), foot_mat)

	# 4 Mâm tầng kệ có mép gập 4 phía & 3 thẻ nhãn vị trí
	var shelf_levels := [0.34, 0.88, 1.42, 1.82]
	for idx in range(shelf_levels.size()):
		var ly: float = shelf_levels[idx]
		var lgrp := Node3D.new()
		lgrp.position = Vector3(0.0, ly, 0.0)
		_shelf_body.add_child(lgrp)

		MeshBuilder.add_box(lgrp, Vector3(sw - 0.02, 0.024, sd - 0.02), Vector3(0.0, 0.008, 0.0), deck_mat, true)
		MeshBuilder.add_box(lgrp, Vector3(sw, 0.046, 0.018), Vector3(0.0, -0.004, sd * 0.5 - 0.01), lip_mat)
		MeshBuilder.add_box(lgrp, Vector3(sw, 0.046, 0.018), Vector3(0.0, -0.004, -sd * 0.5 + 0.01), lip_mat)
		MeshBuilder.add_box(lgrp, Vector3(0.018, 0.046, sd - 0.02), Vector3(-sw * 0.5 + 0.01, -0.004, 0.0), side_lip_mat)
		MeshBuilder.add_box(lgrp, Vector3(0.018, 0.046, sd - 0.02), Vector3(sw * 0.5 - 0.01, -0.004, 0.0), side_lip_mat)

		if idx < 3:
			for tx in [-sw * 0.28, 0.0, sw * 0.28]:
				MeshBuilder.add_box(lgrp, Vector3(0.13, 0.018, 0.004), Vector3(tx, -0.005, sd * 0.5 + 0.002), tag_mat)

	# Cặp thanh giằng chéo chữ X phía lưng kệ + bản mã nối giữa
	var brace_span_x := sw - 0.1
	var brace_span_y := 1.82 - 0.34
	var brace_len := sqrt(brace_span_x * brace_span_x + brace_span_y * brace_span_y)
	var brace_angle := atan2(brace_span_y, brace_span_x)
	var brace_cy := (0.34 + 1.82) * 0.5

	var bgrp := Node3D.new()
	bgrp.position = Vector3(0.0, brace_cy, -sd * 0.5 + 0.012)
	_shelf_body.add_child(bgrp)
	MeshBuilder.add_box(bgrp, Vector3(brace_len, 0.022, 0.008), Vector3.ZERO, brace_mat, false, Vector3(0.0, 0.0, brace_angle))
	MeshBuilder.add_box(bgrp, Vector3(brace_len, 0.022, 0.008), Vector3.ZERO, brace_mat, false, Vector3(0.0, 0.0, -brace_angle))
	MeshBuilder.add_box(bgrp, Vector3(0.056, 0.056, 0.012), Vector3(0.0, 0.0, 0.006), gusset_mat)


func _on_hotbar_changed() -> void:
	var sel_item: Variant = state.get_selected_hotbar_item()
	var sel_id: String = "" if sel_item == null else str((sel_item as Dictionary).get("instanceId", ""))
	if sel_id == _last_sel_item_id:
		return
	_last_sel_item_id = sel_id
	_rebuild_items_and_guides()


func _rebuild_items_and_guides() -> void:
	for c in _slots_root.get_children():
		c.queue_free()
	for c in _floor_items_root.get_children():
		c.queue_free()
	_item_hover_mats.clear()
	_slot_guide_meshes.clear()
	_slot_occupancy.clear()

	var sel_item: Variant = state.get_selected_hotbar_item()
	_last_sel_item_id = "" if sel_item == null else str((sel_item as Dictionary).get("instanceId", ""))
	var shelf_name: String = str(_shelf_def.get("name", "Kệ Sắt Kho 3 Tầng"))
	var slots: Array = _shelf_def.get("slots", [])

	for slot_var: Variant in slots:
		var slot_def: Dictionary = slot_var
		var slot_id: String = str(slot_def.get("id", ""))
		var slot_label: String = str(slot_def.get("label", slot_id))
		var off: Array = slot_def.get("localOffset", [0.0, 0.45, 0.04])
		var local_pos := Vector3(float(off[0]), float(off[1]), float(off[2]))

		var occupant: Variant = _find_occupant(slot_id)
		if occupant != null:
			var inst: Dictionary = occupant
			_slot_occupancy[slot_id] = str(inst.get("instanceId", ""))
			_spawn_tin_can(_slots_root, inst, local_pos)
		else:
			_slot_occupancy[slot_id] = null
			if sel_item != null:
				var sel_dict: Dictionary = sel_item
				var slot_target_id: String = "shelf_snap_" + slot_id
				var guide_node := Node3D.new()
				guide_node.position = local_pos
				_slots_root.add_child(guide_node)

				var guide_mi: MeshInstance3D = MeshBuilder.add_box(guide_node, Vector3(0.18, 0.16, 0.18), Vector3(0.0, -0.02, 0.0), _guide_mat_idle, false)
				guide_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				_slot_guide_meshes[slot_target_id] = guide_mi
				MeshBuilder.add_interact_area(guide_node, Vector3(0.28, 0.24, 0.28), Vector3(0.0, -0.02, 0.0), {
					"id": slot_target_id,
					"label": "%s (%s)" % [shelf_name, slot_label],
					"actionHint": "Nhấn [E] để đặt \"%s\" lên kệ (%s)" % [str(sel_dict["name"]), slot_label],
					"kind": "shelf_slot",
					"payload": {"slotId": slot_id},
				})

	# Các hộp đồ thả ra sàn bằng phím [R]
	for inst in state.storable_instances:
		if str(inst.get("slotId", "")) == "" and not bool(inst.get("insideDrawer", false)) and bool(inst.get("hasWorldPos", false)):
			var wp: Vector3 = inst.get("worldPosition", Vector3.ZERO)
			_spawn_tin_can(_floor_items_root, inst, wp)


func _spawn_tin_can(parent: Node3D, inst: Dictionary, pos: Vector3) -> void:
	var inst_id: String = str(inst["instanceId"])
	var item_node := Node3D.new()
	item_node.position = pos
	parent.add_child(item_node)
	var holder := Node3D.new()
	holder.position = Vector3(0.0, -0.08, 0.0) if parent == _slots_root else Vector3.ZERO
	item_node.add_child(holder)
	_item_hover_mats[inst_id] = SlotItemVisuals.build_item_visual(holder, inst)
	MeshBuilder.add_interact_area(item_node, Vector3(0.18, 0.22, 0.18), Vector3(0.0, 0.04, 0.0), {
		"id": inst_id,
		"label": str(inst["name"]),
		"actionHint": "Nhấn [E] để cất \"%s\" vào túi đồ (Hotbar)" % str(inst["name"]),
		"kind": "pickup_hotbar",
	})


func _find_occupant(slot_id: String) -> Variant:
	for inst in state.storable_instances:
		if str(inst.get("slotId", "")) == slot_id:
			return inst
	return null


func _on_hovered_changed(target: Dictionary) -> void:
	var hov_id: String = str(target.get("id", ""))
	for inst_id: String in _item_hover_mats.keys():
		var is_hov: bool = (hov_id == inst_id)
		var mats: Array = _item_hover_mats[inst_id]
		for m_i: int in range(mats.size()):
			var mat: StandardMaterial3D = mats[m_i]
			MeshBuilder.set_hover_emission(mat, is_hov, "#66522e", 0.55 if m_i == 0 else 0.28)

	for guide_id: String in _slot_guide_meshes.keys():
		var is_g: bool = (hov_id == guide_id)
		var gmi: MeshInstance3D = _slot_guide_meshes[guide_id]
		if is_instance_valid(gmi):
			gmi.material_override = _guide_mat_hover if is_g else _guide_mat_idle
