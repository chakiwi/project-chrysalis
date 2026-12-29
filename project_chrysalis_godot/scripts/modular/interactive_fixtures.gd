class_name InteractiveFixtures
extends RefCounted


# Cửa bản lề 1:1 từ ModularShell.tsx (Cửa kính khung nhôm / Cửa gỗ pano / Cửa sắt khóa chốt, tự đẩy mở 2 chiều ra xa người chơi)
class HingedDoorFixture extends Node3D:
	var state: GameState
	var fixture_id: String = ""
	var door_label: String = ""
	var width: float = 1.08
	var height: float = 2.18
	var is_glass: bool = false
	var locked_message: String = ""
	var outer_blocker_id: String = ""

	var _leaf_body: AnimatableBody3D
	var _hover_mats: Array[StandardMaterial3D] = []
	var _cur_angle: float = 0.0
	var _swing_sign: float = 1.0
	var _prev_open: bool = false

	func setup(
		game_state: GameState,
		p_id: String,
		p_label: String,
		local_pos: Vector3,
		rot_y: float = 0.0,
		p_width: float = 1.08,
		p_height: float = 2.18,
		color_hex: String = "#6e523d",
		p_glass: bool = false,
		p_outer_blocker: String = "",
		p_locked_msg: String = ""
	) -> void:
		state = game_state
		fixture_id = p_id
		door_label = p_label
		position = local_pos
		rotation.y = rot_y
		width = p_width
		height = p_height
		is_glass = p_glass
		outer_blocker_id = p_outer_blocker
		locked_message = p_locked_msg

		_build_frame()
		_build_leaf(color_hex)

		state.fixture_changed.connect(_on_fixture_changed)
		state.hovered_target_changed.connect(_on_hovered_changed)
		_update_meta()

	func _physics_process(delta: float) -> void:
		if state == null or _leaf_body == null:
			return
		var dt: float = minf(delta, 0.05)
		var is_open: bool = (locked_message == "" and state.is_fixture_open(fixture_id))
		var outer_clear: bool = true if outer_blocker_id == "" else state.is_fixture_open(outer_blocker_id)

		if is_open and not _prev_open:
			var to_player: Vector3 = state.player_position - global_position
			var world_normal_z: Vector3 = global_transform.basis.z.normalized()
			var side_dot: float = to_player.dot(world_normal_z)
			_swing_sign = (1.0 if side_dot >= 0.0 else -1.0) if absf(side_dot) > 0.04 else 1.0
			if _swing_sign < 0.0 and not outer_clear:
				_swing_sign = 1.0
		_prev_open = is_open

		if is_open and _swing_sign < 0.0 and not outer_clear:
			_swing_sign = 1.0

		var target_a: float = (_swing_sign * PI * 0.56) if is_open else 0.0
		_cur_angle = lerpf(_cur_angle, target_a, 1.0 - exp(-8.5 * dt))
		_leaf_body.rotation.y = _cur_angle

	func _build_frame() -> void:
		var f := BuildingForge.new()
		var is_metal_jamb: bool = (is_glass or locked_message != "")
		var jamb_col: String = "#383f47" if is_metal_jamb else "#3d332b"
		var trim_col: String = "#2c3239" if is_metal_jamb else "#332922"
		var jamb_mat: StandardMaterial3D = BuildingForge.get_matte_mat(jamb_col, 0.72 if is_metal_jamb else 0.88, 0.36 if is_metal_jamb else 0.03, "metal" if is_metal_jamb else "wood")
		var trim_mat: StandardMaterial3D = BuildingForge.get_matte_mat(trim_col, 0.74 if is_metal_jamb else 0.90, 0.34 if is_metal_jamb else 0.03, "metal" if is_metal_jamb else "wood")
		var thresh_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#586068", 0.62, 0.44, "metal")

		for side: float in [-1.0, 1.0]:
			var jx: float = side * (width * 0.5 + 0.04)
			f.add_box(Vector3(jx, height * 0.5, 0.0), Vector3(0.08, height + 0.08, 0.22), "jamb", jamb_mat)
			for mz: float in [-0.118, 0.118]:
				f.add_box(Vector3(jx + side * 0.014, height * 0.5, mz), Vector3(0.095, height + 0.10, 0.018), "trim", trim_mat)

		f.add_box(Vector3(0.0, height + 0.04, 0.0), Vector3(width + 0.16, 0.08, 0.22), "jamb", jamb_mat)
		for mz: float in [-0.118, 0.118]:
			f.add_box(Vector3(0.0, height + 0.048, mz), Vector3(width + 0.22, 0.095, 0.018), "trim", trim_mat)
		f.add_box(Vector3(0.0, 0.007, 0.0), Vector3(width + 0.02, 0.014, 0.20), "thresh", thresh_mat)
		for hy: float in [height * 0.16, height * 0.5, height * 0.84]:
			f.add_box(Vector3(-width * 0.5 - 0.002, hy, 0.0), Vector3(0.026, 0.09, 0.026), "thresh", thresh_mat)

		var built: Dictionary = f.commit_mesh()
		var mi := MeshInstance3D.new()
		mi.mesh = built["mesh"]
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)

	func _build_leaf(color_hex: String) -> void:
		_leaf_body = AnimatableBody3D.new()
		_leaf_body.sync_to_physics = true
		_leaf_body.position = Vector3(-width * 0.5, 0.0, 0.0)
		_leaf_body.collision_layer = 1
		_leaf_body.collision_mask = 0
		add_child(_leaf_body)

		MeshBuilder.add_box_collider(_leaf_body, Vector3(width, height, 0.08), Vector3(width * 0.5, height * 0.5, 0.0))

		var leaf := Node3D.new()
		leaf.position = Vector3(width * 0.5, height * 0.5, 0.0)
		_leaf_body.add_child(leaf)

		var metal_mat: StandardMaterial3D = MeshBuilder.get_material("#464d54", 0.58, 0.48, "metal")
		var brass_mat: StandardMaterial3D = MeshBuilder.get_material("#bfa67a", 0.52, 0.54, "metal")

		if is_glass:
			var frame_mat: StandardMaterial3D = MeshBuilder.make_unique_material("#3f464d", 0.68, 0.42, "metal")
			var glass_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#9cc2d1", 0.24, 0.05, "", 0.30)
			_hover_mats = [frame_mat]
			MeshBuilder.add_box(leaf, Vector3(width - 0.10, height - 0.14, 0.03), Vector3.ZERO, glass_mat, false)
			for sx: float in [-width * 0.5 + 0.032, width * 0.5 - 0.032]:
				MeshBuilder.add_box(leaf, Vector3(0.064, height, 0.068), Vector3(sx, 0.0, 0.0), frame_mat, false)
			MeshBuilder.add_box(leaf, Vector3(width, 0.07, 0.068), Vector3(0.0, height * 0.5 - 0.035, 0.0), frame_mat, false)
			MeshBuilder.add_box(leaf, Vector3(width - 0.08, 0.07, 0.064), Vector3(0.0, -0.02, 0.0), frame_mat, false)
			MeshBuilder.add_box(leaf, Vector3(width, height * 0.24, 0.072), Vector3(0.0, -height * 0.38, 0.0), frame_mat, false)
		else:
			var is_locked_metal: bool = (locked_message != "")
			var core_mat: StandardMaterial3D = MeshBuilder.make_unique_material(color_hex, 0.72 if is_locked_metal else 0.86, 0.38 if is_locked_metal else 0.04, "metal" if is_locked_metal else "wood")
			var stile_mat: StandardMaterial3D = MeshBuilder.make_unique_material("#3e454d" if is_locked_metal else "#574131", 0.70 if is_locked_metal else 0.87, 0.40 if is_locked_metal else 0.04, "metal" if is_locked_metal else "wood")
			_hover_mats = [core_mat, stile_mat]
			MeshBuilder.add_box(leaf, Vector3(width, height, 0.076), Vector3.ZERO, core_mat, true)
			for sx: float in [-width * 0.41, width * 0.41]:
				MeshBuilder.add_box(leaf, Vector3(width * 0.16, height - 0.02, 0.092), Vector3(sx, 0.0, 0.0), stile_mat, false)
			for rail: Array in [[height * 0.44, height * 0.11], [-0.02, height * 0.10], [-height * 0.42, height * 0.14]]:
				MeshBuilder.add_box(leaf, Vector3(width * 0.72, float(rail[1]), 0.092), Vector3(0.0, float(rail[0]), 0.0), stile_mat, false)
			MeshBuilder.add_box(leaf, Vector3(width - 0.03, 0.14, 0.096), Vector3(0.0, -height * 0.5 + 0.085, 0.0), metal_mat, false)

		# Ổ khóa & tay gạt 2 mặt
		var h_grp := Node3D.new()
		h_grp.position = Vector3(width * 0.37, -0.04, 0.0)
		leaf.add_child(h_grp)
		MeshBuilder.add_box(h_grp, Vector3(0.052, 0.21, 0.098), Vector3.ZERO, metal_mat, false)
		for side: float in [-1.0, 1.0]:
			MeshBuilder.add_box(h_grp, Vector3(0.13, 0.022, 0.018), Vector3(-0.052, 0.032, side * 0.076), brass_mat, false)

	func _update_meta() -> void:
		if _leaf_body == null:
			return
		var is_open: bool = state.is_fixture_open(fixture_id)
		var hint: String = ("Nhấn [E] kiểm tra %s (Đang khóa)" % door_label) if locked_message != "" else ("Nhấn [E] để %s %s" % ["đóng" if is_open else "đẩy mở", door_label])
		var payload: Dictionary = {"fixtureId": fixture_id}
		if locked_message != "":
			payload["lockedMessage"] = locked_message
		_leaf_body.set_meta("interact_target", {
			"id": fixture_id,
			"label": door_label,
			"actionHint": hint,
			"kind": "toggle_fixture",
			"payload": payload,
		})

	func _on_fixture_changed(fid: String, _is_open: bool) -> void:
		if fid == fixture_id:
			_update_meta()

	func _on_hovered_changed(target: Dictionary) -> void:
		var is_h: bool = (str(target.get("id", "")) == fixture_id)
		for mat: StandardMaterial3D in _hover_mats:
			MeshBuilder.set_hover_emission(mat, is_h, "#5c4626", 0.50)


# Cửa cuốn sắt mặt tiền 15 nan cuộn vào hộp lô + hộp công tắc bấm tường 2 mặt có đèn LED xanh/đỏ (1:1 RollerShutter.tsx)
class RollerShutterFixture extends Node3D:
	const SLAT_COUNT: int = 15

	var state: GameState
	var fixture_id: String = "roller_shutter"
	var label_text: String = "Cửa Cuốn Sắt Mặt Tiền"
	var width: float = 3.8
	var height: float = 2.55

	var _slats: Array[MeshInstance3D] = []
	var _bottom_bar: MeshInstance3D
	var _coil_drum: MeshInstance3D
	var _blocker_body: AnimatableBody3D
	var _blocker_col: CollisionShape3D
	var _switch_area: Area3D
	var _led_mat: StandardMaterial3D
	var _hover_mats: Array[StandardMaterial3D] = []
	var _open_ratio: float = 1.0

	func setup(
		game_state: GameState,
		p_id: String,
		local_pos: Vector3,
		p_w: float = 3.8,
		p_h: float = 2.55,
		p_label: String = "Cửa Cuốn Sắt Mặt Tiền",
		p_switch_side: float = 1.0
	) -> void:
		state = game_state
		fixture_id = p_id
		label_text = p_label
		position = local_pos
		width = p_w
		height = p_h
		_open_ratio = 1.0 if state.is_fixture_open(fixture_id) else 0.0

		_build_visuals_and_switch(p_switch_side)
		state.fixture_changed.connect(_on_fixture_changed)
		state.hovered_target_changed.connect(_on_hovered_changed)
		_apply_ratio(_open_ratio)
		_update_meta()

	func _physics_process(delta: float) -> void:
		if state == null:
			return
		var target_r: float = 1.0 if state.is_fixture_open(fixture_id) else 0.0
		if is_equal_approx(_open_ratio, target_r):
			return
		var dt: float = minf(delta, 0.05)
		_open_ratio = lerpf(_open_ratio, target_r, 1.0 - exp(-5.2 * dt))
		if absf(_open_ratio - target_r) < 0.002:
			_open_ratio = target_r
		_apply_ratio(_open_ratio)

	func _build_visuals_and_switch(switch_side: float = 1.0) -> void:
		var rail_mat: StandardMaterial3D = MeshBuilder.get_material("#353a40", 0.75, 0.40, "metal")
		var box_mat: StandardMaterial3D = MeshBuilder.get_material("#3e454d", 0.74, 0.40, "metal")
		var drum_mat: StandardMaterial3D = MeshBuilder.get_material("#586069", 0.68, 0.45, "metal")
		var slat_a: StandardMaterial3D = MeshBuilder.make_unique_material("#636b73", 0.72, 0.42, "metal")
		var slat_b: StandardMaterial3D = MeshBuilder.make_unique_material("#586068", 0.72, 0.42, "metal")
		var bar_mat: StandardMaterial3D = MeshBuilder.make_unique_material("#b38b39", 0.78, 0.12)
		var sw_mat: StandardMaterial3D = MeshBuilder.make_unique_material("#dfd9cb", 0.82, 0.0)
		_hover_mats = [slat_a, slat_b, bar_mat, sw_mat]

		# 2 Thanh ray chữ U & hộp lô cuốn kỹ thuật
		for sx: float in [-width * 0.5 - 0.05, width * 0.5 + 0.05]:
			MeshBuilder.add_box(self, Vector3(0.10, height + 0.12, 0.14), Vector3(sx, height * 0.5, 0.0), rail_mat, false)
		MeshBuilder.add_box(self, Vector3(width + 0.24, 0.36, 0.36), Vector3(0.0, height + 0.17, 0.03), box_mat, false)
		_coil_drum = MeshBuilder.add_cylinder(self, 0.13, 0.13, width - 0.06, Vector3(0.0, height + 0.14, 0.02), drum_mat, 12, false, Vector3(0.0, 0.0, PI * 0.5))

		var slat_step: float = (height - 0.08) / float(SLAT_COUNT)
		for i: int in range(SLAT_COUNT):
			var smi: MeshInstance3D = MeshBuilder.add_box(self, Vector3(width - 0.02, slat_step - 0.01, 0.05), Vector3(0.0, 0.10 + float(i) * slat_step, 0.0), slat_a if (i % 2 == 0) else slat_b, false)
			_slats.append(smi)

		_bottom_bar = MeshBuilder.add_box(self, Vector3(width, 0.085, 0.08), Vector3(0.0, 0.04, 0.0), bar_mat, false)

		# Hộp công tắc bấm tường bên cạnh cửa cuốn (trái hoặc phải tùy trụ tường đặc)
		var sw_pos := Vector3(switch_side * (width * 0.5 + 0.22), 1.22, -0.14)
		MeshBuilder.add_box(self, Vector3(0.16, 0.26, 0.44), sw_pos, sw_mat, false)
		_led_mat = MeshBuilder.make_unique_material("#34d399", 0.50, 0.0)
		for zp: float in [-0.225, 0.225]:
			MeshBuilder.add_box(self, Vector3(0.06, 0.06, 0.015), sw_pos + Vector3(0.0, 0.04, zp), _led_mat, false)
		_switch_area = MeshBuilder.add_interact_area(self, Vector3(0.46, 0.58, 0.62), sw_pos, {})

		# Collider chặn cửa cuốn khi đóng (tự thu gọn lên hộp lô khi mở)
		_blocker_body = AnimatableBody3D.new()
		_blocker_body.sync_to_physics = true
		_blocker_body.collision_layer = 1
		_blocker_body.collision_mask = 0
		add_child(_blocker_body)
		_blocker_col = MeshBuilder.add_box_collider(_blocker_body, Vector3(width, height, 0.09), Vector3(0.0, height * 0.5, 0.0))

	func _apply_ratio(p: float) -> void:
		var max_lift: float = height - 0.21
		var bottom_y: float = p * max_lift
		var slat_step: float = (height - 0.08) / float(SLAT_COUNT)
		_bottom_bar.position.y = bottom_y + 0.04
		for i: int in range(_slats.size()):
			var yp: float = bottom_y + 0.10 + float(i) * slat_step
			_slats[i].position.y = yp
			_slats[i].visible = (yp < height - 0.04)
		_coil_drum.rotation.x = p * PI * 4.0
		var r_scale: float = 0.72 + p * 0.42
		_coil_drum.scale = Vector3(1.0, r_scale, r_scale)
		_blocker_body.position.y = bottom_y
		_blocker_col.disabled = (p > 0.88)

	func _update_meta() -> void:
		var is_open: bool = state.is_fixture_open(fixture_id)
		var col_c: Color = Color("#34d399") if is_open else Color("#ef4444")
		_led_mat.albedo_color = col_c
		_led_mat.emission_enabled = true
		_led_mat.emission = col_c
		_led_mat.emission_energy_multiplier = 1.6

		var hint: String = "Nhấn [E] để %s %s" % ["hạ đóng" if is_open else "cuộn mở", label_text]
		var meta: Dictionary = {
			"id": fixture_id,
			"label": label_text,
			"actionHint": hint,
			"kind": "toggle_fixture",
			"payload": {"fixtureId": fixture_id, "sfx": "drawer"},
		}
		_blocker_body.set_meta("interact_target", meta)
		_switch_area.set_meta("interact_target", {
			"id": fixture_id + "_switch",
			"label": "Công Tắc " + label_text,
			"actionHint": hint,
			"kind": "toggle_fixture",
			"payload": {"fixtureId": fixture_id, "sfx": "drawer"},
		})

	func _on_fixture_changed(fid: String, _is_open: bool) -> void:
		if fid == fixture_id:
			_update_meta()

	func _on_hovered_changed(target: Dictionary) -> void:
		var hid: String = str(target.get("id", ""))
		var is_h: bool = (hid == fixture_id or hid == fixture_id + "_switch")
		for mat: StandardMaterial3D in _hover_mats:
			MeshBuilder.set_hover_emission(mat, is_h, "#5c4626", 0.48)
