class_name SlotItemVisuals
extends RefCounted


# Dựng model 3D nhẹ cho cả 11 hình khối vật phẩm trong items.json (gốc đáy tại (0, 0, 0), tắt cast_shadow cho vật nhỏ)
static func build_item_visual(parent: Node3D, item: Dictionary) -> Array[StandardMaterial3D]:
	var shape: String = str(item.get("visualShape", "tin_can"))
	var col_hex: String = str(item.get("color", "#b55239"))
	var acc_hex: String = str(item.get("accentColor", "#dfd0b0"))
	var dims: Array = item.get("dimensions", [0.14, 0.16, 0.14])
	var w: float = float(dims[0])
	var h: float = float(dims[1])
	var d: float = float(dims[2])
	var hover_mats: Array[StandardMaterial3D] = []

	match shape:
		"bottle":
			var b_mat: StandardMaterial3D = MeshBuilder.make_unique_material(col_hex, 0.75, 0.0, "plastic_matte")
			var cap_mat: StandardMaterial3D = MeshBuilder.get_material(acc_hex, 0.74, 0.0)
			var tag_mat: StandardMaterial3D = MeshBuilder.get_material("#efe8d8", 0.88, 0.0)
			hover_mats.append(b_mat)
			MeshBuilder.add_cylinder(parent, w * 0.45, w * 0.47, h * 0.72, Vector3(0.0, h * 0.36, 0.0), b_mat, 10, false)
			MeshBuilder.add_cylinder(parent, w * 0.475, w * 0.48, h * 0.32, Vector3(0.0, h * 0.38, 0.0), tag_mat, 10, false)
			MeshBuilder.add_cylinder(parent, w * 0.482, w * 0.482, h * 0.06, Vector3(0.0, h * 0.48, 0.0), cap_mat, 10, false)
			MeshBuilder.add_cylinder(parent, w * 0.22, w * 0.44, h * 0.14, Vector3(0.0, h * 0.79, 0.0), b_mat, 10, false)
			MeshBuilder.add_cylinder(parent, w * 0.23, w * 0.23, h * 0.12, Vector3(0.0, h * 0.92, 0.0), cap_mat, 10, false)

		"tin_can", "tin_can_low", "soda_can":
			var is_soda: bool = (shape == "soda_can")
			var c_mat: StandardMaterial3D = MeshBuilder.make_unique_material(col_hex, 0.58 if is_soda else 0.80, 0.34 if is_soda else 0.10)
			var lbl_mat: StandardMaterial3D = MeshBuilder.make_unique_material(acc_hex, 0.88, 0.0)
			var rim_mat: StandardMaterial3D = MeshBuilder.get_material("#9aa1a8", 0.54, 0.52, "metal")
			hover_mats.append(c_mat)
			hover_mats.append(lbl_mat)
			MeshBuilder.add_cylinder(parent, w * 0.46, w * 0.46, h * 0.92, Vector3(0.0, h * 0.5, 0.0), c_mat, 12, false)
			MeshBuilder.add_cylinder(parent, w * 0.475, w * 0.475, h * 0.50, Vector3(0.0, h * 0.5, 0.0), lbl_mat, 12, false)
			MeshBuilder.add_cylinder(parent, w * 0.478, w * 0.478, 0.01, Vector3(0.0, h * 0.96, 0.0), rim_mat, 12, false)
			MeshBuilder.add_cylinder(parent, w * 0.478, w * 0.478, 0.01, Vector3(0.0, h * 0.04, 0.0), rim_mat, 12, false)

		"tape_roll":
			var r_mat: StandardMaterial3D = MeshBuilder.make_unique_material(col_hex, 0.76, 0.0, "plastic_matte")
			var core_mat: StandardMaterial3D = MeshBuilder.get_material(acc_hex, 0.90, 0.0, "cardboard")
			var hole_mat: StandardMaterial3D = MeshBuilder.get_material("#23262b", 0.94, 0.0)
			hover_mats.append(r_mat)
			MeshBuilder.add_cylinder(parent, w * 0.48, w * 0.48, h, Vector3(0.0, h * 0.5, 0.0), r_mat, 12, false)
			MeshBuilder.add_cylinder(parent, w * 0.28, w * 0.28, h + 0.004, Vector3(0.0, h * 0.5, 0.0), core_mat, 10, false)
			MeshBuilder.add_cylinder(parent, w * 0.20, w * 0.20, h + 0.008, Vector3(0.0, h * 0.5, 0.0), hole_mat, 10, false)

		"plank", "tool_bar", "flashlight_prop":
			var is_plank: bool = (shape == "plank")
			var m_mat: StandardMaterial3D = MeshBuilder.make_unique_material(col_hex, 0.88 if is_plank else 0.64, 0.04 if is_plank else 0.42, "wood" if is_plank else "metal")
			var head_mat: StandardMaterial3D = MeshBuilder.get_material(acc_hex, 0.56, 0.48, "metal")
			var grip_mat: StandardMaterial3D = MeshBuilder.get_material("#272b30", 0.90, 0.0)
			hover_mats.append(m_mat)
			MeshBuilder.add_box(parent, Vector3(w, h, d * 0.68), Vector3(0.0, h * 0.5, 0.0), m_mat, false)
			if not is_plank:
				MeshBuilder.add_box(parent, Vector3(w * 0.26, h * 1.15, d), Vector3(w * 0.35, h * 0.55, 0.0), head_mat, false)
				MeshBuilder.add_box(parent, Vector3(w * 0.32, h * 1.06, d * 0.74), Vector3(-w * 0.22, h * 0.52, 0.0), grip_mat, false)

		"note_sheet":
			var p_mat: StandardMaterial3D = MeshBuilder.make_unique_material(col_hex, 0.94, 0.0)
			var stripe_mat: StandardMaterial3D = MeshBuilder.get_material(acc_hex, 0.88, 0.0)
			var clip_mat: StandardMaterial3D = MeshBuilder.get_material("#586068", 0.58, 0.46, "metal")
			hover_mats.append(p_mat)
			MeshBuilder.add_box(parent, Vector3(w, 0.018, d), Vector3(0.0, 0.009, 0.0), p_mat, false)
			MeshBuilder.add_box(parent, Vector3(w * 0.76, 0.004, d * 0.18), Vector3(0.0, 0.019, -d * 0.18), stripe_mat, false)
			MeshBuilder.add_box(parent, Vector3(w * 0.34, 0.008, 0.02), Vector3(0.0, 0.021, -d * 0.42), clip_mat, false)

		_: # "flat_pack", "box_tall" và mặc định
			var bx_mat: StandardMaterial3D = MeshBuilder.make_unique_material(col_hex, 0.86, 0.0, "cardboard")
			var band_mat: StandardMaterial3D = MeshBuilder.get_material(acc_hex, 0.84, 0.0)
			hover_mats.append(bx_mat)
			MeshBuilder.add_box(parent, Vector3(w, h, d), Vector3(0.0, h * 0.5, 0.0), bx_mat, false)
			MeshBuilder.add_box(parent, Vector3(w * 0.86, h * 0.36, 0.006), Vector3(0.0, h * 0.52, d * 0.5 + 0.002), band_mat, false)
			MeshBuilder.add_box(parent, Vector3(w * 0.96, 0.005, d * 0.96), Vector3(0.0, h + 0.002, 0.0), band_mat, false)

	return hover_mats


# Quản lý 1 cụm Slot 3D trực tiếp (trên kệ, tủ mát, gầm quầy hoặc gắn con trượt theo ngăn kéo)
class DirectSlotGroup extends Node3D:
	static var _shared_guide_mesh: BoxMesh
	var state: GameState
	var accessible: bool = true
	var _slots: Array = [] # Array of {slot_id, label, local_pos}
	var _item_hover_mats: Dictionary = {} # instanceId -> Array[StandardMaterial3D]
	var _guide_meshes: Dictionary = {} # snap_id -> MeshInstance3D
	var _guide_idle: StandardMaterial3D
	var _guide_hover: StandardMaterial3D
	var _last_sel_id: String = "__init__"

	func setup(game_state: GameState, slots_spec: Array, is_accessible: bool = true) -> void:
		state = game_state
		_slots = slots_spec
		accessible = is_accessible
		if _shared_guide_mesh == null:
			_shared_guide_mesh = BoxMesh.new()
			_shared_guide_mesh.size = Vector3(0.16, 0.13, 0.16)
		_guide_idle = MeshBuilder.get_material("#7dd3fc", 0.85, 0.0, "", "#38bdf8", 0.25, 0.24)
		_guide_hover = MeshBuilder.get_material("#fbbf24", 0.85, 0.0, "", "#fbbf24", 0.55, 0.48)

		state.storables_changed.connect(rebuild)
		state.hotbar_changed.connect(_on_hotbar_changed)
		state.hovered_target_changed.connect(_on_hovered_changed)
		rebuild()

	func set_accessible(is_open: bool) -> void:
		if accessible == is_open:
			return
		accessible = is_open
		rebuild()

	func _on_hotbar_changed() -> void:
		var sel: Variant = state.get_selected_hotbar_item()
		var sid: String = "" if sel == null else str((sel as Dictionary).get("instanceId", ""))
		if sid == _last_sel_id:
			return
		_last_sel_id = sid
		if accessible:
			rebuild()

	func rebuild() -> void:
		for c: Node in get_children():
			c.queue_free()
		_item_hover_mats.clear()
		_guide_meshes.clear()

		var sel: Variant = state.get_selected_hotbar_item()
		_last_sel_id = "" if sel == null else str((sel as Dictionary).get("instanceId", ""))

		for s_var: Variant in _slots:
			var s_def: Dictionary = s_var
			var slot_id: String = str(s_def["slot_id"])
			var slot_lbl: String = str(s_def["label"])
			var lpos: Vector3 = s_def["local_pos"]
			var occ: Variant = state.get_slot_occupant(slot_id)

			if occ != null:
				var inst: Dictionary = occ
				var inst_id: String = str(inst["instanceId"])
				var inode := Node3D.new()
				inode.position = lpos
				add_child(inode)
				_item_hover_mats[inst_id] = SlotItemVisuals.build_item_visual(inode, inst)
				# Chỉ bật Area3D tương tác khi ngăn kéo/cửa tủ mát đang mở (accessible == true)
				if accessible:
					MeshBuilder.add_interact_area(inode, Vector3(0.22, 0.24, 0.22), Vector3(0.0, 0.11, 0.0), {
						"id": inst_id,
						"label": str(inst["name"]),
						"actionHint": "Nhấn [E] nhặt \"%s\" vào túi" % str(inst["name"]),
						"kind": "pickup_hotbar",
					})
			elif accessible and sel != null:
				var sel_dict: Dictionary = sel
				var snap_id: String = "snap_" + slot_id
				var gnode := Node3D.new()
				gnode.position = lpos
				add_child(gnode)
				var gmi := MeshInstance3D.new()
				gmi.mesh = _shared_guide_mesh
				gmi.position = Vector3(0.0, 0.07, 0.0)
				gmi.material_override = _guide_idle
				gmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				gnode.add_child(gmi)
				_guide_meshes[snap_id] = gmi
				MeshBuilder.add_interact_area(gnode, Vector3(0.24, 0.20, 0.24), Vector3(0.0, 0.08, 0.0), {
					"id": snap_id,
					"label": slot_lbl,
					"actionHint": "Nhấn [E] đặt \"%s\" vào %s" % [str(sel_dict["name"]), slot_lbl],
					"kind": "shelf_slot",
					"payload": {"slotId": slot_id},
				})

	func _on_hovered_changed(target: Dictionary) -> void:
		var hov_id: String = str(target.get("id", ""))
		for inst_id: String in _item_hover_mats.keys():
			var is_h: bool = (hov_id == inst_id)
			var mats: Array = _item_hover_mats[inst_id]
			for m_idx: int in range(mats.size()):
				var mat: StandardMaterial3D = mats[m_idx]
				MeshBuilder.set_hover_emission(mat, is_h, "#66522e", 0.55 if m_idx == 0 else 0.28)
		for snap_id: String in _guide_meshes.keys():
			var gmi: MeshInstance3D = _guide_meshes[snap_id]
			if is_instance_valid(gmi):
				gmi.material_override = _guide_hover if (hov_id == snap_id) else _guide_idle
