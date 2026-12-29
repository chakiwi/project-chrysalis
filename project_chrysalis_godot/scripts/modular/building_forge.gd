class_name BuildingForge
extends RefCounted

# Cache StandardMaterial3D Stylized Matte phẳng mịn dùng chung cho kiến trúc & nội thất
static var _mat_cache: Dictionary = {}

var _tools: Dictionary = {} # mat_key -> SurfaceTool
var _mats: Dictionary = {} # mat_key -> StandardMaterial3D


static func get_matte_mat(
	color_hex: String,
	roughness: float = 0.96,
	metallic: float = 0.0,
	_surface_kind: String = "",
	alpha: float = 1.0,
	emission_hex: String = "",
	emission_energy: float = 0.0
) -> StandardMaterial3D:
	var is_non_metal: bool = (metallic <= 0.08)
	var final_rough: float = 0.96 if (is_non_metal and alpha >= 0.999) else roughness
	var final_metal: float = 0.0 if is_non_metal else metallic
	var key: String = "%s_%.2f_%.2f_%.2f_%s_%.2f" % [
		color_hex, final_rough, final_metal, alpha, emission_hex, emission_energy
	]
	if _mat_cache.has(key):
		return _mat_cache[key]

	var mat := StandardMaterial3D.new()
	var col := Color(color_hex)
	if alpha < 0.999:
		col.a = alpha
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = col
	mat.roughness = final_rough
	mat.metallic = final_metal
	mat.metallic_specular = 0.0
	if emission_hex != "" and emission_energy > 0.0:
		mat.emission_enabled = true
		mat.emission = Color(emission_hex)
		mat.emission_energy_multiplier = emission_energy
	_mat_cache[key] = mat
	return mat


static func get_mat_key(
	color_hex: String,
	roughness: float = 0.90,
	metallic: float = 0.0,
	surface_kind: String = "",
	alpha: float = 1.0,
	emission_hex: String = "",
	emission_energy: float = 0.0
) -> String:
	var clean_kind: String = "" if (surface_kind == "concrete" or surface_kind == "wood") else surface_kind
	return "%s_%.2f_%.2f_%s_%.2f_%s_%.2f" % [
		color_hex, roughness, metallic, clean_kind, alpha, emission_hex, emission_energy
	]


# Thứ tự đỉnh Clockwise (CW) chuẩn Godot 4 cho mọi mặt phẳng SurfaceTool
static func _add_quad_cw(st: SurfaceTool, tl: Vector3, tr: Vector3, br: Vector3, bl: Vector3, normal: Vector3) -> void:
	st.set_normal(normal)
	st.set_uv(Vector2(0.0, 0.0))
	st.add_vertex(tl)
	st.set_uv(Vector2(1.0, 0.0))
	st.add_vertex(tr)
	st.set_uv(Vector2(1.0, 1.0))
	st.add_vertex(br)

	st.set_uv(Vector2(0.0, 0.0))
	st.add_vertex(tl)
	st.set_uv(Vector2(1.0, 1.0))
	st.add_vertex(br)
	st.set_uv(Vector2(0.0, 1.0))
	st.add_vertex(bl)


static func add_box_minmax(st: SurfaceTool, min_v: Vector3, max_v: Vector3) -> void:
	var x0: float = minf(min_v.x, max_v.x)
	var x1: float = maxf(min_v.x, max_v.x)
	var y0: float = minf(min_v.y, max_v.y)
	var y1: float = maxf(min_v.y, max_v.y)
	var z0: float = minf(min_v.z, max_v.z)
	var z1: float = maxf(min_v.z, max_v.z)
	if (x1 - x0) <= 0.0001 or (y1 - y0) <= 0.0001 or (z1 - z0) <= 0.0001:
		return

	# +Z (Front)
	_add_quad_cw(st, Vector3(x0, y1, z1), Vector3(x1, y1, z1), Vector3(x1, y0, z1), Vector3(x0, y0, z1), Vector3(0.0, 0.0, 1.0))
	# -Z (Back)
	_add_quad_cw(st, Vector3(x1, y1, z0), Vector3(x0, y1, z0), Vector3(x0, y0, z0), Vector3(x1, y0, z0), Vector3(0.0, 0.0, -1.0))
	# +X (Right)
	_add_quad_cw(st, Vector3(x1, y1, z1), Vector3(x1, y1, z0), Vector3(x1, y0, z0), Vector3(x1, y0, z1), Vector3(1.0, 0.0, 0.0))
	# -X (Left)
	_add_quad_cw(st, Vector3(x0, y1, z0), Vector3(x0, y1, z1), Vector3(x0, y0, z1), Vector3(x0, y0, z0), Vector3(-1.0, 0.0, 0.0))
	# +Y (Top)
	_add_quad_cw(st, Vector3(x0, y1, z0), Vector3(x1, y1, z0), Vector3(x1, y1, z1), Vector3(x0, y1, z1), Vector3(0.0, 1.0, 0.0))
	# -Y (Bottom)
	_add_quad_cw(st, Vector3(x0, y0, z1), Vector3(x1, y0, z1), Vector3(x1, y0, z0), Vector3(x0, y0, z0), Vector3(0.0, -1.0, 0.0))


func get_surface_tool(mat_key: String, mat: StandardMaterial3D) -> SurfaceTool:
	return _get_tool(mat_key, mat)


func _get_tool(mat_key: String, mat: StandardMaterial3D) -> SurfaceTool:
	if _tools.has(mat_key):
		return _tools[mat_key]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_tools[mat_key] = st
	_mats[mat_key] = mat
	return st


func box_minmax(min_v: Vector3, max_v: Vector3, mat_key: String, mat: StandardMaterial3D, body: StaticBody3D = null) -> void:
	var st: SurfaceTool = _get_tool(mat_key, mat)
	BuildingForge.add_box_minmax(st, min_v, max_v)
	if body != null:
		var sz: Vector3 = (max_v - min_v).abs()
		var c: Vector3 = (min_v + max_v) * 0.5
		MeshBuilder.add_box_collider(body, sz, c)


func add_two_tone_wall_minmax(
	min_v: Vector3,
	max_v: Vector3,
	outer_mask: int, # bit 1:+Z, 2:-Z, 4:+X, 8:-X, 16:+Y, 32:-Y
	in_key: String,
	in_mat: StandardMaterial3D,
	out_key: String,
	out_mat: StandardMaterial3D,
	body: StaticBody3D = null
) -> void:
	var x0: float = minf(min_v.x, max_v.x)
	var x1: float = maxf(min_v.x, max_v.x)
	var y0: float = minf(min_v.y, max_v.y)
	var y1: float = maxf(min_v.y, max_v.y)
	var z0: float = minf(min_v.z, max_v.z)
	var z1: float = maxf(min_v.z, max_v.z)
	var sx: float = x1 - x0
	var sy: float = y1 - y0
	var sz: float = z1 - z0
	if sx <= 0.0001 or sy <= 0.0001 or sz <= 0.0001:
		return

	var st_in: SurfaceTool = _get_tool(in_key, in_mat)
	var st_out: SurfaceTool = _get_tool(out_key, out_mat)

	# +Z (Front)
	_add_quad_cw(st_out if (outer_mask & 1) != 0 else st_in, Vector3(x0, y1, z1), Vector3(x1, y1, z1), Vector3(x1, y0, z1), Vector3(x0, y0, z1), Vector3(0.0, 0.0, 1.0))
	# -Z (Back)
	_add_quad_cw(st_out if (outer_mask & 2) != 0 else st_in, Vector3(x1, y1, z0), Vector3(x0, y1, z0), Vector3(x0, y0, z0), Vector3(x1, y0, z0), Vector3(0.0, 0.0, -1.0))
	# +X (Right)
	_add_quad_cw(st_out if (outer_mask & 4) != 0 else st_in, Vector3(x1, y1, z1), Vector3(x1, y1, z0), Vector3(x1, y0, z0), Vector3(x1, y0, z1), Vector3(1.0, 0.0, 0.0))
	# -X (Left)
	_add_quad_cw(st_out if (outer_mask & 8) != 0 else st_in, Vector3(x0, y1, z0), Vector3(x0, y1, z1), Vector3(x0, y0, z1), Vector3(x0, y0, z0), Vector3(-1.0, 0.0, 0.0))
	# +Y (Top)
	_add_quad_cw(st_out if (outer_mask & 16) != 0 else st_in, Vector3(x0, y1, z0), Vector3(x1, y1, z0), Vector3(x1, y1, z1), Vector3(x0, y1, z1), Vector3(0.0, 1.0, 0.0))
	# -Y (Bottom)
	_add_quad_cw(st_out if (outer_mask & 32) != 0 else st_in, Vector3(x0, y0, z1), Vector3(x1, y0, z1), Vector3(x1, y0, z0), Vector3(x0, y0, z0), Vector3(0.0, -1.0, 0.0))

	if body != null:
		MeshBuilder.add_box_collider(body, Vector3(sx, sy, sz), Vector3((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5))


func add_box(center: Vector3, size: Vector3, mat_key: String, mat: StandardMaterial3D) -> void:
	if size.x <= 0.0001 or size.y <= 0.0001 or size.z <= 0.0001:
		return
	var st: SurfaceTool = _get_tool(mat_key, mat)
	var h: Vector3 = size * 0.5
	BuildingForge.add_box_minmax(st, center - h, center + h)


func add_rotated_box(center: Vector3, size: Vector3, euler_rot: Vector3, mat_key: String, mat: StandardMaterial3D) -> void:
	if size.x <= 0.0001 or size.y <= 0.0001 or size.z <= 0.0001:
		return
	var st: SurfaceTool = _get_tool(mat_key, mat)
	var b := Basis.from_euler(euler_rot)
	var hx := Vector3(size.x * 0.5, 0.0, 0.0)
	var hy := Vector3(0.0, size.y * 0.5, 0.0)
	var hz := Vector3(0.0, 0.0, size.z * 0.5)
	var p000: Vector3 = center + b * (-hx - hy - hz)
	var p100: Vector3 = center + b * (hx - hy - hz)
	var p010: Vector3 = center + b * (-hx + hy - hz)
	var p110: Vector3 = center + b * (hx + hy - hz)
	var p001: Vector3 = center + b * (-hx - hy + hz)
	var p101: Vector3 = center + b * (hx - hy + hz)
	var p011: Vector3 = center + b * (-hx + hy + hz)
	var p111: Vector3 = center + b * (hx + hy + hz)
	_add_quad_cw(st, p011, p111, p101, p001, (b * Vector3(0.0, 0.0, 1.0)).normalized())
	_add_quad_cw(st, p110, p010, p000, p100, (b * Vector3(0.0, 0.0, -1.0)).normalized())
	_add_quad_cw(st, p111, p110, p100, p101, (b * Vector3(1.0, 0.0, 0.0)).normalized())
	_add_quad_cw(st, p010, p011, p001, p000, (b * Vector3(-1.0, 0.0, 0.0)).normalized())
	_add_quad_cw(st, p010, p110, p111, p011, (b * Vector3(0.0, 1.0, 0.0)).normalized())
	_add_quad_cw(st, p001, p101, p100, p000, (b * Vector3(0.0, -1.0, 0.0)).normalized())


func add_box_with_collider(
	center: Vector3,
	size: Vector3,
	mat_key: String,
	mat: StandardMaterial3D,
	body: StaticBody3D
) -> void:
	add_box(center, size, mat_key, mat)
	if body != null:
		MeshBuilder.add_box_collider(body, size, center)


func add_solid_wall(
	center: Vector3,
	size: Vector3,
	wall_key: String,
	wall_mat: StandardMaterial3D,
	base_key: String,
	base_mat: StandardMaterial3D,
	body: StaticBody3D
) -> void:
	add_box_with_collider(center, size, wall_key, wall_mat, body)
	var base_y: float = center.y - size.y * 0.5 + 0.08
	add_box(Vector3(center.x, base_y, center.z), Vector3(size.x + 0.016, 0.16, size.z + 0.016), base_key, base_mat)


func commit_mesh() -> Dictionary:
	var arr_mesh := ArrayMesh.new()
	var surf_idx: int = 0
	for m_key: String in _tools.keys():
		var st: SurfaceTool = _tools[m_key]
		var mat: StandardMaterial3D = _mats[m_key]
		st.commit(arr_mesh)
		arr_mesh.surface_set_material(surf_idx, mat)
		surf_idx += 1
	return {"mesh": arr_mesh, "surface_count": surf_idx}
