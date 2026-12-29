class_name PlayerRig
extends RefCounted

var camera: Camera3D
var flashlight: SpotLight3D
var fps_left_hand: Node3D
var fps_right_hand: Node3D
var fps_right_item_holder: Node3D
var fps_flash_lens_mat: StandardMaterial3D

var avatar: Node3D
var avatar_night_rim: OmniLight3D
var avatar_flash_lens_mat: StandardMaterial3D
var avatar_right_idle_arm: MeshInstance3D
var avatar_right_hold_group: Node3D
var avatar_right_item_holder: Node3D


func build(owner_body: Node3D) -> void:
	camera = Camera3D.new()
	camera.fov = 68.0
	camera.near = 0.06
	camera.far = 140.0
	camera.current = true
	camera.top_level = true
	owner_body.add_child(camera)

	flashlight = SpotLight3D.new()
	flashlight.light_color = Color("#fff1d0")
	flashlight.spot_range = 17.0
	flashlight.spot_angle = 32.0
	flashlight.spot_angle_attenuation = 1.4
	flashlight.spot_attenuation = 1.5
	flashlight.shadow_bias = 0.03
	flashlight.shadow_normal_bias = 1.4
	flashlight.top_level = true
	owner_body.add_child(flashlight)

	fps_left_hand = Node3D.new()
	camera.add_child(fps_left_hand)
	fps_left_hand.position = Vector3(-0.27, -0.24, -0.44)

	var sleeve_mat: StandardMaterial3D = MeshBuilder.get_material("#3b424c", 0.88, 0.0)
	var flash_body_mat: StandardMaterial3D = MeshBuilder.get_material("#25282c", 0.60, 0.45, "metal")
	fps_flash_lens_mat = MeshBuilder.make_unique_material("#fff3d1", 0.55, 0.0)

	MeshBuilder.add_box(fps_left_hand, Vector3(0.075, 0.075, 0.25), Vector3(0.0, -0.04, 0.09), sleeve_mat, false, Vector3(0.15, -0.08, 0.0))
	MeshBuilder.add_cylinder(fps_left_hand, 0.032, 0.028, 0.18, Vector3(0.01, -0.015, -0.06), flash_body_mat, 12, false, Vector3(PI * 0.5, 0.0, 0.0))
	MeshBuilder.add_cylinder(fps_left_hand, 0.03, 0.03, 0.01, Vector3(0.01, -0.015, -0.152), fps_flash_lens_mat, 12, false, Vector3(PI * 0.5, 0.0, 0.0))

	fps_right_hand = Node3D.new()
	camera.add_child(fps_right_hand)
	fps_right_hand.position = Vector3(0.27, -0.24, -0.43)

	var skin_mat: StandardMaterial3D = MeshBuilder.get_material("#d8bea8", 0.85, 0.0)
	MeshBuilder.add_box(fps_right_hand, Vector3(0.075, 0.075, 0.24), Vector3(0.02, -0.06, 0.1), sleeve_mat, false, Vector3(0.2, 0.1, 0.0))
	MeshBuilder.add_sphere(fps_right_hand, 0.042, Vector3(0.0, -0.035, -0.02), skin_mat, false)

	fps_right_item_holder = Node3D.new()
	fps_right_item_holder.position = Vector3(-0.01, -0.02, -0.06)
	fps_right_item_holder.rotation = Vector3(0.12, -0.35, 0.08)
	fps_right_item_holder.scale = Vector3(0.82, 0.82, 0.82)
	fps_right_hand.add_child(fps_right_item_holder)

	avatar = Node3D.new()
	owner_body.add_child(avatar)

	avatar_night_rim = OmniLight3D.new()
	avatar_night_rim.position = Vector3(0.0, 1.5, 0.0)
	avatar_night_rim.light_color = Color("#9bb0c9")
	avatar_night_rim.light_energy = 0.65
	avatar_night_rim.omni_range = 3.8
	avatar_night_rim.shadow_enabled = false
	avatar.add_child(avatar_night_rim)

	var jacket_mat: StandardMaterial3D = MeshBuilder.get_material("#3d4c59", 0.88, 0.0)
	var arm_mat: StandardMaterial3D = MeshBuilder.get_material("#35424d", 0.88, 0.0)
	var visor_mat: StandardMaterial3D = MeshBuilder.get_material("#23272e", 0.70, 0.1)
	var pack_mat: StandardMaterial3D = MeshBuilder.get_material("#594636", 0.90, 0.0)

	MeshBuilder.add_capsule(avatar, 0.27, 1.2, Vector3(0.0, 0.78, 0.0), jacket_mat, true)
	MeshBuilder.add_sphere(avatar, 0.2, Vector3(0.0, 1.44, 0.0), skin_mat, true)
	MeshBuilder.add_box(avatar, Vector3(0.22, 0.06, 0.06), Vector3(0.0, 1.46, 0.17), visor_mat, false)
	MeshBuilder.add_box(avatar, Vector3(0.36, 0.44, 0.18), Vector3(0.0, 0.95, -0.22), pack_mat, true)

	var left_arm := Node3D.new()
	left_arm.position = Vector3(0.31, 1.02, 0.16)
	avatar.add_child(left_arm)
	MeshBuilder.add_box(left_arm, Vector3(0.1, 0.1, 0.26), Vector3(0.0, 0.02, -0.08), arm_mat, true, Vector3(0.25, 0.0, 0.0))
	MeshBuilder.add_cylinder(left_arm, 0.034, 0.03, 0.21, Vector3(0.0, 0.0, 0.1), flash_body_mat, 10, false, Vector3(PI * 0.5, 0.0, 0.0))
	avatar_flash_lens_mat = MeshBuilder.make_unique_material("#fff3d1", 0.55, 0.0)
	MeshBuilder.add_cylinder(left_arm, 0.032, 0.032, 0.012, Vector3(0.0, 0.0, 0.21), avatar_flash_lens_mat, 10, false, Vector3(PI * 0.5, 0.0, 0.0))

	avatar_right_idle_arm = MeshBuilder.add_box(avatar, Vector3(0.1, 0.32, 0.11), Vector3(-0.32, 0.88, 0.02), arm_mat, true, Vector3(0.1, 0.0, 0.08))

	avatar_right_hold_group = Node3D.new()
	avatar_right_hold_group.position = Vector3(-0.32, 0.98, 0.18)
	avatar.add_child(avatar_right_hold_group)
	MeshBuilder.add_box(avatar_right_hold_group, Vector3(0.1, 0.1, 0.26), Vector3(0.0, 0.03, -0.09), arm_mat, true, Vector3(0.3, 0.0, 0.0))
	MeshBuilder.add_sphere(avatar_right_hold_group, 0.05, Vector3(0.0, 0.01, 0.05), skin_mat, false)

	avatar_right_item_holder = Node3D.new()
	avatar_right_item_holder.position = Vector3(0.0, 0.01, 0.1)
	avatar_right_item_holder.scale = Vector3(0.92, 0.92, 0.92)
	avatar_right_hold_group.add_child(avatar_right_item_holder)


func apply_visual_modes(state: GameState) -> void:
	var is_fps: bool = (state.camera_mode == "fps")
	var is_night: bool = (state.lighting_mode == "night_neon")

	fps_left_hand.visible = is_fps
	avatar.visible = not is_fps
	avatar_night_rim.visible = (not is_fps and is_night)

	flashlight.visible = state.flashlight_on
	flashlight.light_energy = 9.5 if is_night else 3.2
	flashlight.shadow_enabled = state.flashlight_on and is_night and (state.graphics_quality == "high")

	for lens_mat: StandardMaterial3D in [fps_flash_lens_mat, avatar_flash_lens_mat]:
		lens_mat.emission_enabled = state.flashlight_on
		lens_mat.emission = Color("#ffd98e")
		lens_mat.emission_energy_multiplier = 1.7 if state.flashlight_on else 0.0

	if not state.is_modal_open():
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if is_fps else Input.MOUSE_MODE_VISIBLE

	rebuild_equipped_item_visuals(state)


func rebuild_equipped_item_visuals(state: GameState) -> void:
	for holder: Node3D in [fps_right_item_holder, avatar_right_item_holder]:
		for c: Node in holder.get_children():
			c.queue_free()

	var sel: Variant = state.get_selected_hotbar_item()
	var has_item: bool = (sel != null and state.held_dynamic_id == "")
	fps_right_hand.visible = (state.camera_mode == "fps" and has_item)
	avatar_right_idle_arm.visible = not has_item
	avatar_right_hold_group.visible = has_item
	if not has_item:
		return

	var item_dict: Dictionary = sel
	var fp_offset := Node3D.new()
	fp_offset.position = Vector3(0.0, -0.07, 0.0)
	fps_right_item_holder.add_child(fp_offset)
	SlotItemVisuals.build_item_visual(fp_offset, item_dict)

	var av_offset := Node3D.new()
	av_offset.position = Vector3(0.0, -0.07, 0.0)
	avatar_right_item_holder.add_child(av_offset)
	SlotItemVisuals.build_item_visual(av_offset, item_dict)
