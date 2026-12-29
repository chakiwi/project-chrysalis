class_name GroundFoliage
extends Node3D

# Cảnh quan mặt đất tối ưu iGPU bằng đúng 3 MultiMeshInstance3D (<= 3 draw calls, tắt bóng, 0% lọt vào đường/vỉa hè/ô đất)
const SAFETY_MARGIN: float = 0.36
const GRASS_COUNT: int = 1200
const WEED_COUNT: int = 320
const PEBBLE_COUNT: int = 180


func setup(exclusion_rects: Array) -> void:
	var padded_rects: Array = []
	for r_var: Variant in exclusion_rects:
		var r: Rect2 = r_var
		padded_rects.append(r.grow(SAFETY_MARGIN))

	var edge_rects: Array = []
	for r_var: Variant in exclusion_rects:
		var r: Rect2 = r_var
		edge_rects.append(r.grow(2.60))

	var foliage_mat := StandardMaterial3D.new()
	foliage_mat.vertex_color_use_as_albedo = true
	foliage_mat.roughness = 0.95
	foliage_mat.metallic = 0.0
	foliage_mat.metallic_specular = 0.0
	foliage_mat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var pebble_mat := StandardMaterial3D.new()
	pebble_mat.vertex_color_use_as_albedo = true
	pebble_mat.roughness = 0.95
	pebble_mat.metallic = 0.0
	pebble_mat.metallic_specular = 0.0
	pebble_mat.cull_mode = BaseMaterial3D.CULL_BACK

	var grass_mesh: ArrayMesh = _build_curved_tuft_mesh(9, 0.18, 0.38, 0.030, 0.11, 101)
	var weed_mesh: ArrayMesh = _build_curved_tuft_mesh(11, 0.35, 0.55, 0.044, 0.19, 202)
	var pebble_mesh: ArrayMesh = _build_pebble_patch_mesh(303)

	var rng := RandomNumberGenerator.new()
	rng.seed = 2026048
	var noise := FastNoiseLite.new()
	noise.seed = 4812
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.frequency = 0.055

	var grass_palette: Array = [Color("#6E7F56"), Color("#5E704A"), Color("#7D8A5E"), Color("#687A52")]
	var weed_palette: Array = [Color("#5E704A"), Color("#6E7F56"), Color("#768358")]
	var pebble_palette: Array = [Color("#7C7A72"), Color("#6E6C65"), Color("#8A867C")]

	var grass_pts: Array = _sample_grass_points(rng, noise, padded_rects, edge_rects, GRASS_COUNT)
	var weed_pts: Array = _sample_edge_and_alley_points(rng, noise, padded_rects, edge_rects, WEED_COUNT, 0.80)
	var pebble_pts: Array = _sample_edge_and_alley_points(rng, noise, padded_rects, edge_rects, PEBBLE_COUNT, 0.92)

	_spawn_multimesh("GrassTuftsMMI", grass_mesh, foliage_mat, grass_pts, grass_palette, rng, 0.75, 1.35, 6.0)
	_spawn_multimesh("WeedClumpsMMI", weed_mesh, foliage_mat, weed_pts, weed_palette, rng, 0.80, 1.32, 6.0)
	_spawn_multimesh("PebblePatchesMMI", pebble_mesh, pebble_mat, pebble_pts, pebble_palette, rng, 0.75, 1.30, 3.0)


func _spawn_multimesh(
	node_name: String, mesh: ArrayMesh, mat: StandardMaterial3D,
	points: Array, palette: Array, rng: RandomNumberGenerator,
	s_min: float, s_max: float, max_tilt_deg: float
) -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = mesh
	mm.instance_count = points.size()

	var max_tilt: float = deg_to_rad(max_tilt_deg)
	for i: int in range(points.size()):
		var pt: Vector2 = points[i]
		var yaw: float = rng.randf_range(0.0, TAU)
		var tilt_x: float = rng.randf_range(-max_tilt, max_tilt)
		var tilt_z: float = rng.randf_range(-max_tilt, max_tilt)
		var sc_xz: float = rng.randf_range(s_min, s_max)
		var sc_y: float = sc_xz * rng.randf_range(0.90, 1.12)
		var basis: Basis = Basis.from_euler(Vector3(tilt_x, yaw, tilt_z)).scaled(Vector3(sc_xz, sc_y, sc_xz))
		mm.set_instance_transform(i, Transform3D(basis, Vector3(pt.x, -0.004, pt.y)))
		var base_c: Color = palette[rng.randi_range(0, palette.size() - 1)]
		var shade: float = rng.randf_range(0.93, 1.07)
		mm.set_instance_color(i, Color(base_c.r * shade, base_c.g * shade, base_c.b * shade, 1.0))

	var mmi := MultiMeshInstance3D.new()
	mmi.name = node_name
	mmi.multimesh = mm
	mmi.material_override = mat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)


func _is_excluded(pt: Vector2, padded_rects: Array) -> bool:
	for r_var: Variant in padded_rects:
		var r: Rect2 = r_var
		if r.has_point(pt):
			return true
	return false


func _is_near_edge(pt: Vector2, edge_rects: Array) -> bool:
	for r_var: Variant in edge_rects:
		var r: Rect2 = r_var
		if r.has_point(pt):
			return true
	return false


func _sample_grass_points(
	rng: RandomNumberGenerator, noise: FastNoiseLite,
	padded_rects: Array, edge_rects: Array, target_count: int
) -> Array:
	var out: Array = []
	var attempts: int = 0
	var max_attempts: int = target_count * 30
	while out.size() < target_count and attempts < max_attempts:
		attempts += 1
		var near_zone: bool = (rng.randf() < 0.72)
		var rx: float = rng.randf_range(-52.0, 52.0) if near_zone else rng.randf_range(-74.0, 74.0)
		var rz: float = rng.randf_range(-42.0, 42.0) if near_zone else rng.randf_range(-70.0, 70.0)
		var pt := Vector2(rx, rz)
		if _is_excluded(pt, padded_rects):
			continue
		var n_val: float = noise.get_noise_2d(rx, rz)
		var threshold: float = -0.30 if _is_near_edge(pt, edge_rects) else (-0.08 if near_zone else 0.12)
		if n_val >= threshold:
			out.append(pt)
	return out


func _sample_edge_and_alley_points(
	rng: RandomNumberGenerator, noise: FastNoiseLite,
	padded_rects: Array, edge_rects: Array, target_count: int, edge_ratio: float
) -> Array:
	var out: Array = []
	var attempts: int = 0
	var max_attempts: int = target_count * 45
	while out.size() < target_count and attempts < max_attempts:
		attempts += 1
		var want_edge: bool = (rng.randf() < edge_ratio)
		var rx: float = rng.randf_range(-50.0, 50.0) if want_edge else rng.randf_range(-68.0, 68.0)
		var rz: float = rng.randf_range(-32.0, 32.0) if want_edge else rng.randf_range(-62.0, 62.0)
		var pt := Vector2(rx, rz)
		if _is_excluded(pt, padded_rects):
			continue
		if want_edge and not _is_near_edge(pt, edge_rects):
			continue
		if noise.get_noise_2d(rx * 1.3, rz * 1.3) >= -0.28:
			out.append(pt)
	return out


# Đúc cụm lá cỏ uốn cong 3 đốt tỏa nhiều hướng từ gốc (0, 0, 0) kèm chuyển sắc gốc -> ngọn
func _build_curved_tuft_mesh(
	blade_count: int, h_min: float, h_max: float, base_w: float, radius: float, seed_val: int
) -> ArrayMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_val
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	for i: int in range(blade_count):
		var az: float = float(i) * 2.39996 + rng.randf_range(-0.28, 0.28)
		var r_off: float = rng.randf_range(0.015, radius)
		var dir := Vector3(cos(az), 0.0, sin(az))
		var side := Vector3(-dir.z, 0.0, dir.x)
		var root := dir * r_off

		var h: float = rng.randf_range(h_min, h_max)
		var bend: float = h * rng.randf_range(0.32, 0.58)
		var w0: float = base_w * rng.randf_range(0.88, 1.16) * 0.5
		var w1: float = w0 * 0.74
		var w2: float = w0 * 0.42

		var p0: Vector3 = root
		var p1: Vector3 = root + dir * (bend * 0.24) + Vector3(0.0, h * 0.36, 0.0)
		var p2: Vector3 = root + dir * (bend * 0.64) + Vector3(0.0, h * 0.72, 0.0)
		var p3: Vector3 = root + dir * bend + Vector3(0.0, h, 0.0)

		var c0 := Color(0.76, 0.78, 0.74, 1.0)
		var c1 := Color(0.92, 0.94, 0.88, 1.0)
		var c2 := Color(1.04, 1.06, 0.98, 1.0)
		var c3 := Color(1.14, 1.15, 1.04, 1.0)
		var nrm: Vector3 = (Vector3.UP * 0.75 - dir * 0.35).normalized()

		_emit_blade_quad(st, p1 - side * w1, p1 + side * w1, p0 + side * w0, p0 - side * w0, c1, c0, nrm)
		_emit_blade_quad(st, p2 - side * w2, p2 + side * w2, p1 + side * w1, p1 - side * w1, c2, c1, nrm)
		# Đốt nhọn đỉnh lá cỏ
		st.set_normal(nrm)
		st.set_color(c3); st.add_vertex(p3)
		st.set_color(c2); st.add_vertex(p2 + side * w2)
		st.set_color(c2); st.add_vertex(p2 - side * w2)

	return st.commit()


func _emit_blade_quad(
	st: SurfaceTool, tl: Vector3, tr: Vector3, br: Vector3, bl: Vector3,
	c_top: Color, c_bot: Color, nrm: Vector3
) -> void:
	st.set_normal(nrm)
	st.set_color(c_top); st.add_vertex(tl)
	st.set_color(c_top); st.add_vertex(tr)
	st.set_color(c_bot); st.add_vertex(br)
	st.set_color(c_top); st.add_vertex(tl)
	st.set_color(c_bot); st.add_vertex(br)
	st.set_color(c_bot); st.add_vertex(bl)


# Đúc cụm 4 viên đá cuội/sỏi vát đa diện low-poly chuẩn CW gốc đáy y = 0.00
func _build_pebble_patch_mesh(seed_val: int) -> ArrayMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_val
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var offsets: Array = [Vector2(-0.11, -0.06), Vector2(0.10, -0.04), Vector2(-0.02, 0.11), Vector2(0.14, 0.10)]
	for idx: int in range(offsets.size()):
		var off: Vector2 = offsets[idx]
		var rx: float = rng.randf_range(0.036, 0.075)
		var rz: float = rng.randf_range(0.032, 0.068)
		var h: float = rng.randf_range(0.024, 0.056)
		var sides: int = 6
		var bot_ring: Array = []
		var top_ring: Array = []
		for s: int in range(sides):
			var ang: float = float(s) * TAU / float(sides) + float(idx) * 0.5
			var jitter: float = rng.randf_range(0.84, 1.16)
			var vx: float = off.x + cos(ang) * rx * jitter
			var vz: float = off.y + sin(ang) * rz * jitter
			bot_ring.append(Vector3(vx, 0.0, vz))
			top_ring.append(Vector3(off.x + (vx - off.x) * 0.62, h * 0.68, off.y + (vz - off.y) * 0.62))
		var apex := Vector3(off.x, h, off.y)
		var shade_top := Color(1.06, 1.05, 1.03, 1.0)
		var shade_side := Color(0.88, 0.87, 0.85, 1.0)

		for s: int in range(sides):
			var nxt: int = (s + 1) % sides
			var b0: Vector3 = bot_ring[s]
			var b1: Vector3 = bot_ring[nxt]
			var t0: Vector3 = top_ring[s]
			var t1: Vector3 = top_ring[nxt]
			var out_n: Vector3 = Vector3((b0.x + b1.x) * 0.5 - off.x, h * 0.35, (b0.z + b1.z) * 0.5 - off.y).normalized()
			_emit_blade_quad(st, t1, t0, b0, b1, shade_top, shade_side, out_n)
			var top_n: Vector3 = Vector3((t0.x + t1.x) * 0.5 - off.x, h * 1.4, (t0.z + t1.z) * 0.5 - off.y).normalized()
			st.set_normal(top_n)
			st.set_color(shade_top)
			st.add_vertex(apex)
			st.add_vertex(t0)
			st.add_vertex(t1)

	return st.commit()
