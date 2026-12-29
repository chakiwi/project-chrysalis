class_name PlayerController
extends CharacterBody3D

const WALK_SPEED := 4.3
const SPRINT_SPEED := 6.8
const JUMP_VELOCITY := 5.4
const GRAVITY := 14.5
const EYE_HEIGHT := 1.56

var state: GameState
var audio: ProceduralAudio
var _rig: PlayerRig

var _yaw: float = 0.0
var _pitch: float = -0.05
var _orbit_azimuth: float = 0.0
var _body_yaw: float = 0.0
var _rmb_dragging: bool = false

var _head_bob_clock: float = 0.0
var _footstep_timer: float = 0.0
var _raycast_clock: float = 0.0
var _aim_plane := Plane(Vector3.UP, 0.95)


func setup(game_state: GameState, audio_sys: ProceduralAudio, spawn_pos: Vector3 = Vector3(-9.0, 0.12, -4.2)) -> void:
	state = game_state
	audio = audio_sys
	position = spawn_pos
	collision_layer = 4
	collision_mask = 1

	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.34
	cap.height = 1.68
	col.shape = cap
	col.position = Vector3(0.0, 0.84, 0.0)
	add_child(col)

	_rig = PlayerRig.new()
	_rig.build(self)

	state.camera_mode_changed.connect(_on_camera_or_state_changed)
	state.lighting_mode_changed.connect(_on_camera_or_state_changed)
	state.flashlight_changed.connect(_on_camera_or_state_changed)
	state.graphics_quality_changed.connect(_on_camera_or_state_changed)
	state.hotbar_changed.connect(_on_hotbar_changed)
	state.held_dynamic_changed.connect(_on_held_dynamic_changed)
	state.modal_changed.connect(_on_modal_changed)

	_rig.apply_visual_modes(state)
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _unhandled_input(event: InputEvent) -> void:
	if state == null:
		return

	if event is InputEventKey and event.pressed and not event.echo:
		var key_ev := event as InputEventKey
		var k: Key = key_ev.physical_keycode
		if k == KEY_ESCAPE:
			if state.is_modal_open():
				state.close_modal()
				audio.play("click", -8.0)
			elif state.camera_mode == "fps":
				Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if Input.mouse_mode == Input.MOUSE_MODE_CAPTURED else Input.MOUSE_MODE_CAPTURED
			return

		if state.is_modal_open():
			if k == KEY_E and state.active_modal == "chest":
				state.close_modal()
				audio.play("chest", -7.0)
			return

		match k:
			KEY_V:
				state.toggle_camera_mode(); audio.play("click", -8.0)
			KEY_L:
				state.toggle_lighting_mode(); audio.play("click", -8.0)
			KEY_F:
				state.toggle_flashlight(); audio.play("click", -7.0)
			KEY_1:
				state.select_hotbar_slot(0); audio.play("click", -10.0)
			KEY_2:
				state.select_hotbar_slot(1); audio.play("click", -10.0)
			KEY_3:
				state.select_hotbar_slot(2); audio.play("click", -10.0)
			KEY_4:
				state.select_hotbar_slot(3); audio.play("click", -10.0)
			KEY_5:
				state.select_hotbar_slot(4); audio.play("click", -10.0)
			KEY_E:
				_handle_interact_key()
			KEY_I:
				_handle_inspect_key()
			KEY_Q:
				if state.held_dynamic_id != "":
					state.request_throw_held("throw")
					audio.play("throw", -6.0)
			KEY_R:
				if state.held_dynamic_id != "":
					state.request_throw_held("drop")
					audio.play("drop", -7.0)
				elif state.drop_selected_hotbar_to_floor():
					audio.play("drop", -7.0)
		return

	if state.is_modal_open():
		return

	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed:
			if state.camera_mode == "fps" and Input.mouse_mode != Input.MOUSE_MODE_CAPTURED:
				Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
				return
			if state.held_dynamic_id != "":
				state.request_throw_held("throw")
				audio.play("throw", -6.0)
		elif mb.button_index == MOUSE_BUTTON_RIGHT:
			_rmb_dragging = mb.pressed
		return

	if event is InputEventMouseMotion:
		var mm := event as InputEventMouseMotion
		if state.camera_mode == "fps" and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
			_yaw -= mm.relative.x * 0.0022
			_pitch = clampf(_pitch - mm.relative.y * 0.0022, -1.35, 1.35)
		elif state.camera_mode == "low_angle" and _rmb_dragging:
			_orbit_azimuth -= mm.relative.x * 0.0055


func _physics_process(delta: float) -> void:
	if state == null:
		return
	var dt: float = minf(delta, 0.05)

	var input_z: float = 0.0
	var input_x: float = 0.0
	var sprint: bool = false
	var jump_pressed: bool = false

	if not state.is_modal_open():
		if Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP):
			input_z -= 1.0
		if Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN):
			input_z += 1.0
		if Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT):
			input_x -= 1.0
		if Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT):
			input_x += 1.0
		sprint = Input.is_physical_key_pressed(KEY_SHIFT)
		jump_pressed = Input.is_physical_key_pressed(KEY_SPACE)

	var has_move: bool = (input_x != 0.0 or input_z != 0.0)
	var ref_yaw: float = _yaw if state.camera_mode == "fps" else _orbit_azimuth
	var speed: float = SPRINT_SPEED if sprint else WALK_SPEED

	var move_dir := Vector3(input_x, 0.0, input_z)
	if has_move:
		move_dir = move_dir.normalized().rotated(Vector3.UP, ref_yaw)
		velocity.x = move_dir.x * speed
		velocity.z = move_dir.z * speed
	else:
		velocity.x = move_toward(velocity.x, 0.0, 26.0 * dt)
		velocity.z = move_toward(velocity.z, 0.0, 26.0 * dt)

	if not is_on_floor():
		velocity.y -= GRAVITY * dt
	elif jump_pressed:
		velocity.y = JUMP_VELOCITY

	move_and_slide()

	var grounded_moving: bool = has_move and is_on_floor()
	state.player_position = global_position
	state.player_is_moving = grounded_moving
	state.player_is_sprinting = sprint and grounded_moving

	if grounded_moving:
		_footstep_timer -= dt
		if _footstep_timer <= 0.0:
			audio.play("footstep", -11.0 if not sprint else -8.0, 0.1)
			_footstep_timer = 0.31 if sprint else 0.44
	else:
		_footstep_timer = 0.08

	_update_camera_and_flashlight(dt)

	_raycast_clock += dt
	if _raycast_clock >= 0.05:
		_raycast_clock = 0.0
		_scan_interactables()


func _update_camera_and_flashlight(dt: float) -> void:
	var pos: Vector3 = global_position
	var cam: Camera3D = _rig.camera
	var flash: SpotLight3D = _rig.flashlight
	if state.camera_mode == "fps":
		if not is_equal_approx(cam.fov, 68.0):
			cam.fov = 68.0
		if state.player_is_moving:
			_head_bob_clock += dt * (13.5 if state.player_is_sprinting else 9.2)
		else:
			_head_bob_clock = lerpf(_head_bob_clock, 0.0, dt * 6.0)

		var bob_y: float = sin(_head_bob_clock) * 0.038 if state.player_is_moving else 0.0
		var bob_x: float = cos(_head_bob_clock * 0.5) * 0.022 if state.player_is_moving else 0.0
		var cam_basis := Basis.from_euler(Vector3(_pitch, _yaw, 0.0), EULER_ORDER_YXZ)
		cam.global_transform = Transform3D(cam_basis, Vector3(pos.x + bob_x, pos.y + EYE_HEIGHT + bob_y, pos.z))

		var look_dir: Vector3 = -cam_basis.z.normalized()
		var flat_dir := Vector3(look_dir.x, 0.0, look_dir.z)
		if flat_dir.length_squared() > 0.0001:
			state.player_forward = flat_dir.normalized()

		state.throw_direction = (look_dir + Vector3(0.0, 0.1, 0.0)).normalized()
		var hold_p: Vector3 = cam.global_position + look_dir * 1.45
		hold_p.y = maxf(pos.y + 0.35, hold_p.y - 0.12)
		state.hold_point = hold_p

		_rig.fps_left_hand.position = Vector3(-0.27 + bob_x * 0.4, -0.24 - absf(bob_y) * 0.4, -0.44)
		_rig.fps_right_hand.position = Vector3(0.27 - bob_x * 0.4, -0.24 - absf(bob_y) * 0.45, -0.43)

		var flash_pos: Vector3 = cam.global_position + cam_basis * Vector3(-0.2, -0.15, 0.0)
		flash.look_at_from_position(flash_pos, cam.global_position + look_dir * 8.0, Vector3.UP)
	else:
		if not is_equal_approx(cam.fov, 46.0):
			cam.fov = 46.0
		var desired_cam := Vector3(pos.x + sin(_orbit_azimuth) * 6.6, pos.y + 5.55, pos.z + cos(_orbit_azimuth) * 6.6)
		cam.global_position = cam.global_position.lerp(desired_cam, 1.0 - exp(-12.0 * dt))
		cam.look_at(Vector3(pos.x, pos.y + 0.85, pos.z), Vector3.UP)

		var vp: Viewport = get_viewport()
		if vp != null and not state.is_modal_open():
			var mpos: Vector2 = vp.get_mouse_position()
			_aim_plane = Plane(Vector3.UP, pos.y + 0.90)
			var hit: Variant = _aim_plane.intersects_ray(cam.project_ray_origin(mpos), cam.project_ray_normal(mpos))
			if hit != null:
				var hit_v: Vector3 = hit
				var dx: float = hit_v.x - pos.x
				var dz: float = hit_v.z - pos.z
				if dx * dx + dz * dz > 0.04:
					_body_yaw = atan2(dx, dz)
					state.player_forward = Vector3(sin(_body_yaw), 0.0, cos(_body_yaw)).normalized()

		_rig.avatar.rotation.y = _body_yaw
		state.throw_direction = (state.player_forward + Vector3(0.0, 0.22, 0.0)).normalized()
		state.hold_point = Vector3(pos.x, pos.y + 1.05, pos.z) + state.player_forward * 1.15

		var left_side := Vector3(state.player_forward.z, 0.0, -state.player_forward.x)
		var flash_pos: Vector3 = Vector3(pos.x, pos.y + 1.06, pos.z) + state.player_forward * 0.36 + left_side * 0.31
		var flash_target: Vector3 = Vector3(pos.x, pos.y + 0.72, pos.z) + state.player_forward * 7.5
		flash.look_at_from_position(flash_pos, flash_target, Vector3.UP)


func _scan_interactables() -> void:
	if state.is_modal_open() or state.held_dynamic_id != "":
		state.set_hovered_target({})
		return
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	if space == null:
		return

	var cam: Camera3D = _rig.camera
	var ray_orig: Vector3
	var ray_end: Vector3
	if state.camera_mode == "fps":
		ray_orig = cam.global_position
		ray_end = ray_orig - cam.global_transform.basis.z * 3.2
	else:
		var vp: Viewport = get_viewport()
		if vp == null:
			return
		var mpos: Vector2 = vp.get_mouse_position()
		ray_orig = cam.project_ray_origin(mpos)
		ray_end = ray_orig + cam.project_ray_normal(mpos) * 22.0

	var area_query := PhysicsRayQueryParameters3D.create(ray_orig, ray_end)
	area_query.collide_with_bodies = false
	area_query.collide_with_areas = true
	area_query.collision_mask = 2
	area_query.exclude = [get_rid()]
	var area_res: Dictionary = space.intersect_ray(area_query)

	var body_query := PhysicsRayQueryParameters3D.create(ray_orig, ray_end)
	body_query.collide_with_bodies = true
	body_query.collide_with_areas = false
	body_query.collision_mask = 1
	body_query.exclude = [get_rid()]
	var body_res: Dictionary = space.intersect_ray(body_query)

	var chosen: Dictionary = {}
	if not area_res.is_empty():
		var area_dist: float = ray_orig.distance_to(area_res["position"])
		var blocked_by_wall: bool = false
		if not body_res.is_empty():
			var body_dist: float = ray_orig.distance_to(body_res["position"])
			if body_dist + 0.65 < area_dist:
				blocked_by_wall = true
		if not blocked_by_wall:
			chosen = area_res

	if chosen.is_empty() and not body_res.is_empty():
		chosen = body_res
	if chosen.is_empty():
		state.set_hovered_target({})
		return

	var hit_pos: Vector3 = chosen["position"]
	if state.camera_mode == "low_angle" and hit_pos.distance_to(global_position + Vector3(0.0, 0.9, 0.0)) > 3.8:
		state.set_hovered_target({})
		return

	var collider: Object = chosen["collider"]
	state.set_hovered_target(_extract_interact_meta(collider))


func _extract_interact_meta(obj: Object) -> Dictionary:
	if obj is Node:
		var cur: Node = obj
		for _i: int in range(4):
			if cur == null:
				break
			if cur.has_meta("interact_target"):
				var meta: Variant = cur.get_meta("interact_target")
				if typeof(meta) == TYPE_DICTIONARY:
					return meta
			cur = cur.get_parent()
	return {}


func _handle_interact_key() -> void:
	if state.held_dynamic_id != "":
		state.request_throw_held("drop")
		audio.play("drop", -7.0)
		return
	var target: Dictionary = state.hovered_target
	if target.is_empty():
		return

	var kind: String = str(target.get("kind", ""))
	var target_id: String = str(target.get("id", ""))
	var payload: Dictionary = target.get("payload", {})
	match kind:
		"open_chest":
			state.open_chest_modal(str(payload.get("chestId", target_id)))
			audio.play("chest", -6.0)
		"toggle_door":
			state.toggle_door(); audio.play("door", -6.0)
		"toggle_drawer":
			state.toggle_drawer(); audio.play("drawer", -6.0)
		"toggle_lamp":
			state.toggle_desk_lamp(); audio.play("click", -6.0)
		"toggle_fixture":
			var locked_msg: String = str(payload.get("lockedMessage", ""))
			if locked_msg != "":
				state.notify(locked_msg)
				audio.play("click", -5.0)
			else:
				var fid: String = str(payload.get("fixtureId", target_id))
				if fid != "":
					state.toggle_fixture(fid)
					audio.play(str(payload.get("sfx", "door")), -6.0)
		"open_radio":
			state.open_radio_modal()
			audio.play("click", -7.0)
		"inspect_clue":
			var clue_def: Dictionary = state.find_clue_or_item_for_inspect(target_id)
			if not clue_def.is_empty():
				state.open_inspect_modal(clue_def)
				audio.play("click", -7.0)
		"pickup_hotbar":
			if state.pickup_storable_to_hotbar(target_id):
				audio.play("pickup", -6.0)
		"shelf_slot":
			var slot_id: String = str(payload.get("slotId", ""))
			if slot_id != "" and state.place_selected_hotbar_on_slot(slot_id):
				audio.play("drop", -7.0)
		"drawer_slot":
			if state.place_selected_hotbar_in_drawer():
				audio.play("drop", -7.0)
		"pickup_dynamic":
			state.set_held_dynamic(target_id)
			audio.play("pickup", -6.0)


func _handle_inspect_key() -> void:
	var target: Dictionary = state.hovered_target
	if not target.is_empty():
		var found: Dictionary = state.find_clue_or_item_for_inspect(str(target.get("id", "")))
		if not found.is_empty():
			state.open_inspect_modal(found)
			audio.play("click", -7.0)
			return
	var sel: Variant = state.get_selected_hotbar_item()
	if sel != null:
		state.open_inspect_modal(sel)
		audio.play("click", -7.0)


func _on_camera_or_state_changed(_arg: Variant = null) -> void:
	_rig.apply_visual_modes(state)

func _on_hotbar_changed() -> void:
	_rig.rebuild_equipped_item_visuals(state)

func _on_held_dynamic_changed(_prop_id: String) -> void:
	_rig.rebuild_equipped_item_visuals(state)

func _on_modal_changed(modal_type: String) -> void:
	if modal_type != "":
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif state.camera_mode == "fps":
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
