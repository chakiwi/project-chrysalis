class_name GasStationBuilding
extends Node3D

# Lắp ráp Trạm Xăng Dầu & Tiện Ích 24H Bạch Dương trên LOT_B2 (quay thẳng ra trục đường chính)
# Gồm 3 module tách gọn (<= 410 dòng/file): GasStationCanopy, GasStationShop, GasStationMechanics

var canopy: GasStationCanopy
var shop: GasStationShop
var mechanics: GasStationMechanics


# Cửa bản lề khung dày 0.28m (nhô đều ±0.02m so với tường 0.24m), hỗ trợ cửa kính/gỗ/cửa khóa chốt
class GasDoor extends Node3D:
	var state: GameState
	var fixture_id: String = ""
	var door_label: String = ""
	var outer_blocker_id: String = ""
	var locked_msg: String = ""
	var _leaf_body: AnimatableBody3D
	var _hover_mat: StandardMaterial3D
	var _cur_angle: float = 0.0
	var _swing_sign: float = 1.0
	var _prev_open: bool = false

	func setup(
		game_state: GameState, p_id: String, p_label: String, local_pos: Vector3,
		opening_w: float, opening_h: float, is_glass: bool, color_hex: String,
		p_blocker: String = "", p_locked: String = ""
	) -> void:
		state = game_state
		fixture_id = p_id
		door_label = p_label
		outer_blocker_id = p_blocker
		locked_msg = p_locked
		position = local_pos

		var fw: float = 0.06
		var hw: float = opening_w * 0.5
		var lw: float = opening_w - fw * 2.0
		var lh: float = opening_h - fw

		var ff := BuildingForge.new()
		var frame_m: StandardMaterial3D = BuildingForge.get_matte_mat("#3D454E", 0.92, 0.0)
		ff.box_minmax(Vector3(-hw, 0.0, -0.14), Vector3(-hw + fw, lh, 0.14), "fr", frame_m)
		ff.box_minmax(Vector3(hw - fw, 0.0, -0.14), Vector3(hw, lh, 0.14), "fr", frame_m)
		ff.box_minmax(Vector3(-hw, lh, -0.14), Vector3(hw, opening_h, 0.14), "fr", frame_m)
		var built_f: Dictionary = ff.commit_mesh()
		var fmi := MeshInstance3D.new()
		fmi.mesh = built_f["mesh"]
		fmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(fmi)

		_leaf_body = AnimatableBody3D.new()
		_leaf_body.sync_to_physics = true
		_leaf_body.position = Vector3(-lw * 0.5, 0.0, 0.0)
		_leaf_body.collision_layer = 1
		_leaf_body.collision_mask = 0
		add_child(_leaf_body)
		MeshBuilder.add_box_collider(_leaf_body, Vector3(lw, lh, 0.07), Vector3(lw * 0.5, lh * 0.5, 0.0))

		var leaf := Node3D.new()
		leaf.position = Vector3(lw * 0.5, lh * 0.5, 0.0)
		_leaf_body.add_child(leaf)

		_hover_mat = MeshBuilder.make_unique_material(color_hex, 0.94, 0.0)
		_hover_mat.metallic_specular = 0.0
		var hdl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#A8B2BA", 0.86, 0.0)

		if is_glass:
			var gl_m: StandardMaterial3D = BuildingForge.get_matte_mat("#B0D0DE", 0.30, 0.0, "", 0.28)
			MeshBuilder.add_box(leaf, Vector3(lw - 0.12, lh - 0.14, 0.026), Vector3.ZERO, gl_m, false)
			for sx: float in [-lw * 0.5 + 0.032, lw * 0.5 - 0.032]:
				MeshBuilder.add_box(leaf, Vector3(0.064, lh, 0.064), Vector3(sx, 0.0, 0.0), _hover_mat, false)
			MeshBuilder.add_box(leaf, Vector3(lw - 0.128, 0.068, 0.064), Vector3(0.0, lh * 0.5 - 0.034, 0.0), _hover_mat, false)
			MeshBuilder.add_box(leaf, Vector3(lw - 0.128, 0.22, 0.064), Vector3(0.0, -lh * 0.5 + 0.11, 0.0), _hover_mat, false)
		else:
			MeshBuilder.add_box(leaf, Vector3(lw, lh, 0.068), Vector3.ZERO, _hover_mat, true)
		for s: float in [-1.0, 1.0]:
			MeshBuilder.add_box(leaf, Vector3(0.12, 0.024, 0.022), Vector3(lw * 0.36, -0.03, s * 0.056), hdl_m, false)

		state.fixture_changed.connect(_on_fix_changed)
		state.hovered_target_changed.connect(_on_hov_changed)
		_update_meta()

	func _physics_process(delta: float) -> void:
		if state == null or _leaf_body == null or locked_msg != "":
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
		_cur_angle = lerpf(_cur_angle, (_swing_sign * PI * 0.55) if is_open else 0.0, 1.0 - exp(-8.5 * dt))
		_leaf_body.rotation.y = _cur_angle

	func _update_meta() -> void:
		var is_open: bool = state.is_fixture_open(fixture_id)
		var hint: String = ("Nhấn [E] kiểm tra %s (Đang khóa)" % door_label) if locked_msg != "" else ("Nhấn [E] để %s %s" % ["đóng" if is_open else "đẩy mở", door_label])
		var payload: Dictionary = {"fixtureId": fixture_id, "sfx": "door"}
		if locked_msg != "":
			payload["lockedMessage"] = locked_msg
		_leaf_body.set_meta("interact_target", {"id": fixture_id, "label": door_label, "actionHint": hint, "kind": "toggle_fixture", "payload": payload})

	func _on_fix_changed(fid: String, _open: bool) -> void:
		if fid == fixture_id:
			_update_meta()

	func _on_hov_changed(target: Dictionary) -> void:
		MeshBuilder.set_hover_emission(_hover_mat, str(target.get("id", "")) == fixture_id, "#5C4626", 0.45)


func setup(game_state: GameState, dyn_group: DynamicPropsGroup = null) -> void:
	canopy = GasStationCanopy.new()
	canopy.name = "GasStationCanopy"
	add_child(canopy)
	canopy.setup(game_state)

	shop = GasStationShop.new()
	shop.name = "GasStationShop"
	add_child(shop)
	shop.setup(game_state)

	mechanics = GasStationMechanics.new()
	mechanics.name = "GasStationMechanics"
	add_child(mechanics)
	mechanics.setup(
		game_state,
		shop.fridge_a_slots,
		shop.fridge_b_slots,
		shop.vending_slots,
		shop.drawer_slots_specs,
		dyn_group
	)
