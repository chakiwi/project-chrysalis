class_name ArenaAndLighting
extends Node3D

var state: GameState

var _world_env: WorldEnvironment
var _env: Environment
var _day_light: DirectionalLight3D
var _night_spot: SpotLight3D
var _tube_mat: StandardMaterial3D
var _floor_mat: StandardMaterial3D
var _flicker_time: float = 0.0


func setup(game_state: GameState) -> void:
	state = game_state
	_build_environment()
	_build_lights()
	_build_overhead_gantry()
	_build_arena_and_fence()

	state.lighting_mode_changed.connect(_on_lighting_or_quality_changed)
	state.graphics_quality_changed.connect(_on_lighting_or_quality_changed)
	_apply_lighting_and_quality()


func _process(delta: float) -> void:
	if state == null:
		return
	if state.lighting_mode == "night_neon" and _night_spot != null:
		_flicker_time += delta
		_night_spot.light_energy = 7.8 + sin(_flicker_time * 21.0) * 0.24


func _build_environment() -> void:
	_world_env = WorldEnvironment.new()
	_env = Environment.new()
	_env.background_mode = Environment.BG_COLOR
	_env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	_env.tonemap_mode = Environment.TONE_MAPPER_ACES
	_env.tonemap_exposure = 1.08
	_env.fog_enabled = true
	_env.fog_mode = Environment.FOG_MODE_DEPTH
	_env.ssao_radius = 0.65
	_env.ssao_intensity = 1.0
	_env.ssao_power = 1.4
	_env.ssil_enabled = false
	_env.sdfgi_enabled = false
	_env.volumetric_fog_enabled = false
	_env.glow_intensity = 0.32
	_env.glow_strength = 0.72
	_env.glow_bloom = 0.12
	_env.glow_hdr_threshold = 1.08
	_world_env.environment = _env
	add_child(_world_env)


func _build_lights() -> void:
	_day_light = DirectionalLight3D.new()
	_day_light.light_color = Color("#f2f6fa")
	_day_light.light_energy = 1.35
	_day_light.shadow_bias = 0.03
	_day_light.shadow_normal_bias = 1.5
	_day_light.directional_shadow_max_distance = 36.0
	_day_light.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	add_child(_day_light)
	_day_light.look_at_from_position(Vector3(10.0, 18.0, 8.0), Vector3.ZERO, Vector3.UP)

	_night_spot = SpotLight3D.new()
	_night_spot.light_color = Color("#ffc46b")
	_night_spot.light_energy = 7.8
	_night_spot.spot_range = 18.5
	_night_spot.spot_angle = 66.0
	_night_spot.spot_angle_attenuation = 1.4
	_night_spot.spot_attenuation = 1.35
	_night_spot.shadow_bias = 0.03
	_night_spot.shadow_normal_bias = 1.4
	add_child(_night_spot)
	_night_spot.look_at_from_position(Vector3(0.0, 3.38, -1.2), Vector3(0.0, 0.0, -1.2), Vector3.FORWARD)


func _build_overhead_gantry() -> void:
	var gantry := Node3D.new()
	gantry.position = Vector3(0.0, 0.0, -1.2)
	add_child(gantry)

	var post_mat := MeshBuilder.get_material("#3b4046", 0.78, 0.35, "metal")
	var beam_mat := MeshBuilder.get_material("#34393f", 0.78, 0.35, "metal")
	var hood_mat := MeshBuilder.get_material("#4c5259", 0.75, 0.30)

	MeshBuilder.add_cylinder(gantry, 0.045, 0.055, 3.6, Vector3(-2.6, 1.8, 0.0), post_mat, 8, false)
	MeshBuilder.add_cylinder(gantry, 0.045, 0.055, 3.6, Vector3(2.6, 1.8, 0.0), post_mat, 8, false)
	MeshBuilder.add_box(gantry, Vector3(5.35, 0.08, 0.14), Vector3(0.0, 3.55, 0.0), beam_mat, false)
	MeshBuilder.add_box(gantry, Vector3(1.65, 0.07, 0.22), Vector3(0.0, 3.46, 0.0), hood_mat, false)

	_tube_mat = MeshBuilder.make_unique_material("#fff0cc", 0.65, 0.0)
	MeshBuilder.add_cylinder(
		gantry, 0.028, 0.028, 1.52,
		Vector3(0.0, 3.41, 0.0), _tube_mat, 10, false,
		Vector3(0.0, 0.0, PI * 0.5)
	)


func _build_arena_and_fence() -> void:
	var arena_cfg: Dictionary = state.db.get("arena", {})
	var arena_size: float = float(arena_cfg.get("size", 30.0))
	var half: float = arena_size * 0.5
	var fence_h: float = float(arena_cfg.get("fenceHeight", 1.15))
	var tile_div: float = float(arena_cfg.get("tileDivisions", 15.0))

	var body := StaticBody3D.new()
	body.collision_layer = 1
	body.collision_mask = 0
	add_child(body)

	# Collider sàn & 4 vách hàng rào
	MeshBuilder.add_box_collider(body, Vector3(arena_size, 0.5, arena_size), Vector3(0.0, -0.25, 0.0))
	MeshBuilder.add_box_collider(body, Vector3(arena_size, fence_h, 0.3), Vector3(0.0, fence_h * 0.5, -half))
	MeshBuilder.add_box_collider(body, Vector3(arena_size, fence_h, 0.3), Vector3(0.0, fence_h * 0.5, half))
	MeshBuilder.add_box_collider(body, Vector3(0.3, fence_h, arena_size), Vector3(-half, fence_h * 0.5, 0.0))
	MeshBuilder.add_box_collider(body, Vector3(0.3, fence_h, arena_size), Vector3(half, fence_h * 0.5, 0.0))

	# Mặt sàn bê tông 30x30m
	_floor_mat = StandardMaterial3D.new()
	_floor_mat.albedo_texture = ProceduralTextures.get_surface_texture("concrete")
	_floor_mat.normal_enabled = true
	_floor_mat.normal_texture = ProceduralTextures.get_surface_texture("concrete_normal")
	_floor_mat.normal_scale = 0.55
	_floor_mat.roughness = 0.9
	_floor_mat.metallic = 0.04
	_floor_mat.uv1_scale = Vector3(tile_div, tile_div, 1.0)

	var floor_mesh := PlaneMesh.new()
	floor_mesh.size = Vector2(arena_size, arena_size)
	var floor_mi := MeshInstance3D.new()
	floor_mi.mesh = floor_mesh
	floor_mi.material_override = _floor_mat
	floor_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	body.add_child(floor_mi)

	# Cọc & thanh lan can quanh sân
	var post_mat := MeshBuilder.get_material("#474d54", 0.85, 0.25, "metal")
	var rail_low_mat := MeshBuilder.get_material("#3b4046", 0.84, 0.2)
	var rail_high_mat := MeshBuilder.get_material("#9c7c38", 0.84, 0.06)

	var step := 5.0
	var v := -half
	while v <= half + 0.01:
		MeshBuilder.add_box(body, Vector3(0.18, fence_h, 0.18), Vector3(v, fence_h * 0.5, -half), post_mat)
		MeshBuilder.add_box(body, Vector3(0.18, fence_h, 0.18), Vector3(v, fence_h * 0.5, half), post_mat)
		v += step

	v = -half + step
	while v <= half - step + 0.01:
		MeshBuilder.add_box(body, Vector3(0.18, fence_h, 0.18), Vector3(-half, fence_h * 0.5, v), post_mat)
		MeshBuilder.add_box(body, Vector3(0.18, fence_h, 0.18), Vector3(half, fence_h * 0.5, v), post_mat)
		v += step

	var rail_ys := [0.42, 0.96]
	for idx in range(rail_ys.size()):
		var ry: float = rail_ys[idx]
		var rmat := rail_high_mat if idx == 1 else rail_low_mat
		MeshBuilder.add_box(body, Vector3(arena_size, 0.08, 0.08), Vector3(0.0, ry, -half), rmat)
		MeshBuilder.add_box(body, Vector3(arena_size, 0.08, 0.08), Vector3(0.0, ry, half), rmat)
		MeshBuilder.add_box(body, Vector3(0.08, 0.08, arena_size), Vector3(-half, ry, 0.0), rmat)
		MeshBuilder.add_box(body, Vector3(0.08, 0.08, arena_size), Vector3(half, ry, 0.0), rmat)


func _on_lighting_or_quality_changed(_arg: Variant = null) -> void:
	_apply_lighting_and_quality()


func _apply_lighting_and_quality() -> void:
	var is_day: bool = (state.lighting_mode == "overcast_day")
	var q: String = state.graphics_quality

	if is_day:
		_env.background_color = Color("#949ea8")
		_env.ambient_light_color = Color("#dce4ed")
		_env.ambient_light_energy = 0.78
		_env.fog_light_color = Color("#949ea8")
		_env.fog_depth_begin = 18.0
		_env.fog_depth_end = 52.0
		_day_light.visible = true
		_day_light.shadow_enabled = true
		_day_light.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL if q == "low" else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
		_day_light.directional_shadow_max_distance = 22.0 if q == "low" else 34.0
		_night_spot.visible = false
		_night_spot.shadow_enabled = false
		_tube_mat.emission_enabled = true
		_tube_mat.emission = Color("#8c826b")
		_tube_mat.emission_energy_multiplier = 0.25
	else:
		_env.background_color = Color("#0b0e14")
		_env.ambient_light_color = Color("#2c3b52")
		_env.ambient_light_energy = 0.24
		_env.fog_light_color = Color("#0b0e14")
		_env.fog_depth_begin = 5.0
		_env.fog_depth_end = 25.0
		_day_light.visible = false
		_day_light.shadow_enabled = false
		_night_spot.visible = true
		_night_spot.shadow_enabled = (q != "low")
		_tube_mat.emission_enabled = true
		_tube_mat.emission = Color("#ffbf5e")
		_tube_mat.emission_energy_multiplier = 1.75

	_env.ssil_enabled = false
	_env.sdfgi_enabled = false
	_env.volumetric_fog_enabled = false
	_env.ssao_enabled = (q != "low")
	_env.ssao_intensity = 0.85 if q == "balanced" else 1.15
	_env.glow_enabled = (q == "high")
	if _floor_mat != null:
		_floor_mat.normal_enabled = (q != "low")

	if q == "balanced":
		RenderingServer.environment_set_ssao_quality(RenderingServer.ENV_SSAO_QUALITY_VERY_LOW, true, 0.5, 1, 50.0, 200.0)
	elif q == "high":
		RenderingServer.environment_set_ssao_quality(RenderingServer.ENV_SSAO_QUALITY_LOW, true, 0.5, 2, 50.0, 200.0)

	var vp: Viewport = get_viewport()
	if vp != null:
		vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR
		vp.msaa_3d = Viewport.MSAA_DISABLED
		match q:
			"low":
				vp.scaling_3d_scale = 0.65
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
			"balanced":
				vp.scaling_3d_scale = 0.75
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
			"high":
				vp.scaling_3d_scale = 0.92
				vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
