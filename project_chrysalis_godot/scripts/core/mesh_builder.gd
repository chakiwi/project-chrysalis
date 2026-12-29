class_name MeshBuilder
extends RefCounted

static var _mat_cache: Dictionary = {}
static var _box_cache: Dictionary = {}
static var _cyl_cache: Dictionary = {}


static func get_material(
	color_hex: String,
	roughness: float = 0.86,
	metallic: float = 0.0,
	surface_kind: String = "",
	emission_hex: String = "",
	emission_energy: float = 0.0,
	alpha: float = 1.0
) -> StandardMaterial3D:
	var key := "%s_%.2f_%.2f_%s_%s_%.2f_%.2f" % [
		color_hex, roughness, metallic, surface_kind, emission_hex, emission_energy, alpha
	]
	if _mat_cache.has(key):
		return _mat_cache[key]

	var mat := StandardMaterial3D.new()
	var c := Color(color_hex)
	if alpha < 0.999:
		c.a = alpha
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = c
	mat.roughness = roughness
	mat.metallic = metallic
	if surface_kind != "":
		mat.albedo_texture = ProceduralTextures.get_surface_texture(surface_kind)
	if emission_hex != "" and emission_energy > 0.0:
		mat.emission_enabled = true
		mat.emission = Color(emission_hex)
		mat.emission_energy_multiplier = emission_energy
	_mat_cache[key] = mat
	return mat


static func make_unique_material(
	color_hex: String,
	roughness: float = 0.86,
	metallic: float = 0.0,
	surface_kind: String = ""
) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(color_hex)
	mat.roughness = roughness
	mat.metallic = metallic
	if surface_kind != "":
		mat.albedo_texture = ProceduralTextures.get_surface_texture(surface_kind)
	return mat


static func set_hover_emission(mat: StandardMaterial3D, is_hovered: bool, hex: String = "#66522e", energy: float = 0.55) -> void:
	mat.emission_enabled = is_hovered
	if is_hovered:
		mat.emission = Color(hex)
		mat.emission_energy_multiplier = energy
	else:
		mat.emission_energy_multiplier = 0.0


static func add_box(
	parent: Node3D,
	size: Vector3,
	pos: Vector3,
	mat: Material,
	cast_shadow: bool = false,
	rot_rad: Vector3 = Vector3.ZERO
) -> MeshInstance3D:
	var key := "%.4f_%.4f_%.4f" % [size.x, size.y, size.z]
	var mesh: BoxMesh
	if _box_cache.has(key):
		mesh = _box_cache[key]
	else:
		mesh = BoxMesh.new()
		mesh.size = size
		_box_cache[key] = mesh

	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.rotation = rot_rad
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi


static func add_cylinder(
	parent: Node3D,
	top_r: float,
	bottom_r: float,
	height: float,
	pos: Vector3,
	mat: Material,
	segments: int = 12,
	cast_shadow: bool = false,
	rot_rad: Vector3 = Vector3.ZERO
) -> MeshInstance3D:
	var key := "%.4f_%.4f_%.4f_%d" % [top_r, bottom_r, height, segments]
	var mesh: CylinderMesh
	if _cyl_cache.has(key):
		mesh = _cyl_cache[key]
	else:
		mesh = CylinderMesh.new()
		mesh.top_radius = top_r
		mesh.bottom_radius = bottom_r
		mesh.height = height
		mesh.radial_segments = segments
		mesh.rings = 1
		_cyl_cache[key] = mesh

	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.rotation = rot_rad
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi


static func add_sphere(
	parent: Node3D,
	radius: float,
	pos: Vector3,
	mat: Material,
	cast_shadow: bool = false
) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	mesh.radial_segments = 12
	mesh.rings = 8
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi


static func add_capsule(
	parent: Node3D,
	radius: float,
	total_height: float,
	pos: Vector3,
	mat: Material,
	cast_shadow: bool = false
) -> MeshInstance3D:
	var mesh := CapsuleMesh.new()
	mesh.radius = radius
	mesh.height = total_height
	mesh.radial_segments = 14
	mesh.rings = 6
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi


static func add_box_collider(parent: CollisionObject3D, size: Vector3, pos: Vector3 = Vector3.ZERO) -> CollisionShape3D:
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	col.shape = shape
	col.position = pos
	parent.add_child(col)
	return col


static func add_interact_area(parent: Node3D, size: Vector3, pos: Vector3, interact_meta: Dictionary) -> Area3D:
	var area := Area3D.new()
	area.collision_layer = 2
	area.collision_mask = 0
	area.monitoring = false
	area.monitorable = true
	area.set_meta("interact_target", interact_meta)
	add_box_collider(area, size, pos)
	parent.add_child(area)
	return area


static func build_tin_can_visual(
	parent: Node3D,
	color_hex: String,
	accent_hex: String,
	cast_shadow: bool = false
) -> Dictionary:
	var body_mat := make_unique_material(color_hex, 0.82, 0.0)
	var label_mat := make_unique_material(accent_hex, 0.90, 0.0)
	var rim_top_mat := get_material("#9aa1a8", 0.52, 0.55, "metal")
	var rim_bot_mat := get_material("#848b92", 0.54, 0.52, "metal")
	var bead_mat := get_material("#8c949c", 0.56, 0.50, "metal")
	var lid_mat := get_material("#767e85", 0.58, 0.48, "metal")
	var tab_mat := get_material("#adb5bd", 0.50, 0.56, "metal")

	add_cylinder(parent, 0.074, 0.074, 0.168, Vector3.ZERO, body_mat, 14, cast_shadow)
	add_cylinder(parent, 0.0758, 0.0758, 0.095, Vector3.ZERO, label_mat, 14, false)
	add_cylinder(parent, 0.0762, 0.0762, 0.008, Vector3(0.0, -0.06, 0.0), bead_mat, 14, false)
	add_cylinder(parent, 0.0762, 0.0762, 0.008, Vector3(0.0, 0.06, 0.0), bead_mat, 14, false)
	add_cylinder(parent, 0.077, 0.077, 0.011, Vector3(0.0, 0.085, 0.0), rim_top_mat, 14, false)
	add_cylinder(parent, 0.077, 0.077, 0.011, Vector3(0.0, -0.085, 0.0), rim_bot_mat, 14, false)
	add_cylinder(parent, 0.068, 0.068, 0.005, Vector3(0.0, 0.086, 0.0), lid_mat, 14, false)
	add_box(parent, Vector3(0.032, 0.005, 0.02), Vector3(0.022, 0.091, 0.0), tab_mat, false)

	return {"body_mat": body_mat, "label_mat": label_mat}
