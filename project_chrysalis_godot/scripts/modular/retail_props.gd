class_name RetailProps
extends RefCounted

# Cache ArrayMesh nội thất bán lẻ (gốc đáy (0,0,0)) tái sử dụng cho mọi cửa tiệm
static var _mesh_cache: Dictionary = {}


static func get_retail_shelf_mesh(double_sided: bool = false, accent_hex: String = "#3c6e58") -> ArrayMesh:
	var key: String = "retail_shelf_%s_%s" % ["dbl" if double_sided else "sgl", accent_hex]
	if _mesh_cache.has(key):
		return _mesh_cache[key]

	var f := BuildingForge.new()
	var w: float = 1.68
	var h: float = 1.78
	var d: float = 0.72 if double_sided else 0.52

	var post_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#535b61", 0.68, 0.36, "metal")
	var post_k: String = "post"
	var foot_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#23272c", 0.92, 0.02)
	var foot_k: String = "foot"
	var back_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#cfd2d4", 0.88, 0.04)
	var back_k: String = "back"
	var deck_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#dad7ce", 0.82, 0.08)
	var deck_k: String = "deck"
	var strip_mat: StandardMaterial3D = BuildingForge.get_matte_mat(accent_hex, 0.84, 0.06)
	var strip_k: String = "strip"
	var base_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#474f57", 0.78, 0.28, "metal")
	var base_k: String = "base"

	# 4 Trụ đứng & đế cao su
	for corner: Vector2 in [
		Vector2(-w * 0.5 + 0.04, -d * 0.5 + 0.04),
		Vector2(w * 0.5 - 0.04, -d * 0.5 + 0.04),
		Vector2(-w * 0.5 + 0.04, d * 0.5 - 0.04),
		Vector2(w * 0.5 - 0.04, d * 0.5 - 0.04),
	]:
		f.add_box(Vector3(corner.x, h * 0.5, corner.y), Vector3(0.052, h, 0.052), post_k, post_mat)
		f.add_box(Vector3(corner.x, 0.015, corner.y), Vector3(0.07, 0.03, 0.07), foot_k, foot_mat)

	# Tấm lưng, chân bệ kín & nẹp đỉnh
	var back_z: float = 0.0 if double_sided else (-d * 0.5 + 0.03)
	f.add_box(Vector3(0.0, h * 0.5, back_z), Vector3(w - 0.08, h - 0.12, 0.04), back_k, back_mat)
	f.add_box(Vector3(0.0, 0.15, 0.0), Vector3(w - 0.06, 0.30, d - 0.08), base_k, base_mat)
	f.add_box(Vector3(0.0, h - 0.015, back_z), Vector3(w, 0.042, 0.07), post_k, post_mat)

	# 4 Mâm tầng & dải màu giá
	var tiers: Array = [0.34, 0.86, 1.38, 1.75]
	for idx: int in range(tiers.size()):
		var ty: float = float(tiers[idx])
		f.add_box(Vector3(0.0, ty, 0.0), Vector3(w - 0.01, 0.032, d - 0.01), deck_k, deck_mat)
		f.add_box(Vector3(0.0, ty - 0.006, d * 0.5 - 0.004), Vector3(w, 0.036, 0.012), strip_k if idx < 3 else post_k, strip_mat if idx < 3 else post_mat)
		if double_sided:
			f.add_box(Vector3(0.0, ty - 0.006, -d * 0.5 + 0.004), Vector3(w, 0.036, 0.012), strip_k if idx < 3 else post_k, strip_mat if idx < 3 else post_mat)

	# Hàng hóa trưng bày trang trí nhẹ (gộp thẳng vào cùng ArrayMesh, 0 draw call thừa)
	var decor_colors: Array = ["#c44d3b", "#2c6aa6", "#d98c2b", "#4f7a5a"]
	var z_sides: Array = [0.16, -0.16] if double_sided else [0.05]
	for t_i: int in range(3):
		var y_base: float = float(tiers[t_i]) + 0.016
		for zs_var: Variant in z_sides:
			var zs: float = float(zs_var)
			for s_i: int in range(4):
				var bx: float = -0.56 + float(s_i) * 0.37
				var bh: float = 0.16 if ((t_i + s_i) % 2 == 0) else 0.21
				var c_hex: String = str(decor_colors[(t_i + s_i) % decor_colors.size()])
				var d_mat: StandardMaterial3D = BuildingForge.get_matte_mat(c_hex, 0.84, 0.02)
				f.add_box(Vector3(bx, y_base + bh * 0.5, zs), Vector3(0.20, bh, 0.16), "dec_" + c_hex, d_mat)

	var built: Dictionary = f.commit_mesh()
	var mesh: ArrayMesh = built["mesh"]
	_mesh_cache[key] = mesh
	return mesh


static func get_checkout_counter_mesh() -> ArrayMesh:
	var key: String = "checkout_counter_01"
	if _mesh_cache.has(key):
		return _mesh_cache[key]

	var f := BuildingForge.new()
	var wood_top: StandardMaterial3D = BuildingForge.get_matte_mat("#5a4536", 0.85, 0.02, "wood")
	var wood_body: StandardMaterial3D = BuildingForge.get_matte_mat("#6b5341", 0.88, 0.02, "wood")
	var wood_dark: StandardMaterial3D = BuildingForge.get_matte_mat("#47362a", 0.90, 0.02, "wood")
	var wood_pano: StandardMaterial3D = BuildingForge.get_matte_mat("#735a46", 0.86, 0.02, "wood")
	var metal_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#586068", 0.60, 0.42, "metal")
	var reg_body: StandardMaterial3D = BuildingForge.get_matte_mat("#c4bdb0", 0.84, 0.04)
	var reg_dark: StandardMaterial3D = BuildingForge.get_matte_mat("#2b3036", 0.80, 0.12)
	var led_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#9fd9b2", 0.78, 0.0, "", 1.0, "#4da872", 0.85)
	var brass_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#bfa67a", 0.56, 0.44, "metal")

	# Mặt quầy giật cấp 2 lớp + nẹp kim loại chống va
	f.add_box(Vector3(0.0, 0.945, 0.0), Vector3(1.86, 0.05, 0.80), "w_top", wood_top)
	f.add_box(Vector3(0.0, 0.908, 0.0), Vector3(1.81, 0.024, 0.76), "w_dark", wood_dark)
	f.add_box(Vector3(0.0, 0.945, 0.404), Vector3(1.86, 0.026, 0.01), "metal", metal_mat)

	# Yếm mặt tiền (+Z), 2 vách hông, chân đế & đợt đỡ bên trong
	f.add_box(Vector3(0.0, 0.46, 0.34), Vector3(1.78, 0.90, 0.07), "w_body", wood_body)
	f.add_box(Vector3(0.0, 0.055, 0.38), Vector3(1.80, 0.11, 0.018), "w_dark", wood_dark)
	f.add_box(Vector3(0.0, 0.865, 0.38), Vector3(1.80, 0.06, 0.018), "w_dark", wood_dark)
	for px: float in [-0.87, -0.29, 0.29, 0.87]:
		f.add_box(Vector3(px, 0.46, 0.38), Vector3(0.065, 0.86, 0.022), "w_dark", wood_dark)
	for ox: float in [-0.58, 0.0, 0.58]:
		f.add_box(Vector3(ox, 0.47, 0.382), Vector3(0.42, 0.56, 0.014), "w_pano", wood_pano)

	for sx: float in [-0.85, 0.85]:
		f.add_box(Vector3(sx, 0.46, 0.0), Vector3(0.08, 0.90, 0.74), "w_body", wood_body)
	f.add_box(Vector3(0.0, 0.08, -0.02), Vector3(1.72, 0.16, 0.68), "w_dark", wood_dark)
	f.add_box(Vector3(0.0, 0.63, -0.02), Vector3(1.66, 0.04, 0.66), "w_dark", wood_dark)
	# Mặt ngăn kéo thu ngân (-Z) + tay nắm đồng
	f.add_box(Vector3(0.38, 0.76, -0.33), Vector3(0.82, 0.22, 0.04), "w_pano", wood_pano)
	f.add_box(Vector3(0.38, 0.76, -0.365), Vector3(0.18, 0.024, 0.022), "brass", brass_mat)

	# Máy tính tiền cổ điển trên mặt quầy (y = 0.97)
	f.add_box(Vector3(-0.45, 1.015, 0.06), Vector3(0.40, 0.09, 0.36), "reg_b", reg_body)
	f.add_box(Vector3(-0.45, 1.125, 0.11), Vector3(0.37, 0.13, 0.22), "reg_b", reg_body)
	f.add_box(Vector3(-0.42, 1.105, -0.02), Vector3(0.26, 0.04, 0.15), "reg_d", reg_dark)
	f.add_box(Vector3(-0.40, 1.24, 0.15), Vector3(0.24, 0.095, 0.065), "reg_d", reg_dark)
	f.add_box(Vector3(-0.40, 1.24, 0.185), Vector3(0.19, 0.054, 0.006), "led", led_mat)
	f.add_box(Vector3(-0.40, 1.24, 0.115), Vector3(0.19, 0.054, 0.006), "led", led_mat)

	var built: Dictionary = f.commit_mesh()
	var mesh: ArrayMesh = built["mesh"]
	_mesh_cache[key] = mesh
	return mesh


static func get_beverage_cooler_mesh(header_hex: String = "#2f6682") -> ArrayMesh:
	var key: String = "beverage_cooler_%s" % header_hex
	if _mesh_cache.has(key):
		return _mesh_cache[key]

	var f := BuildingForge.new()
	var w: float = 1.32
	var h: float = 1.98
	var d: float = 0.68

	var body_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#3b434d", 0.72, 0.34, "metal")
	var dark_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#262c33", 0.78, 0.30, "metal")
	var inner_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#dce6ee", 0.84, 0.04)
	var shelf_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#b9c4cc", 0.65, 0.34)
	var hdr_mat: StandardMaterial3D = BuildingForge.get_matte_mat(header_hex, 0.68, 0.05, "", 1.0, header_hex, 0.72)
	var led_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#e6f7ff", 0.50, 0.0, "", 1.0, "#bfeaff", 1.0)
	var glass_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#a7d3e8", 0.25, 0.05, "", 0.28)
	var handle_mat: StandardMaterial3D = BuildingForge.get_matte_mat("#b8c1c9", 0.54, 0.45, "metal")

	# Lưng tủ sáng, 2 vách hông, bệ máy nén dưới & hộp đèn trên
	f.add_box(Vector3(0.0, h * 0.5, -d * 0.5 + 0.04), Vector3(w, h, 0.08), "inner", inner_mat)
	f.add_box(Vector3(-w * 0.5 + 0.04, h * 0.5, 0.0), Vector3(0.08, h, d), "body", body_mat)
	f.add_box(Vector3(w * 0.5 - 0.04, h * 0.5, 0.0), Vector3(0.08, h, d), "body", body_mat)
	f.add_box(Vector3(0.0, 0.20, 0.0), Vector3(w, 0.40, d), "dark", dark_mat)
	f.add_box(Vector3(0.0, h - 0.14, 0.0), Vector3(w + 0.016, 0.28, d + 0.024), "dark", dark_mat)
	f.add_box(Vector3(0.0, h - 0.14, d * 0.5 + 0.016), Vector3(w - 0.10, 0.20, 0.012), "hdr", hdr_mat)

	# 2 Dải LED đứng bên trong lòng tủ & 3 khay đựng nước
	for lx: float in [-w * 0.5 + 0.105, w * 0.5 - 0.105]:
		f.add_box(Vector3(lx, 1.05, -d * 0.5 + 0.09), Vector3(0.028, 1.22, 0.02), "led", led_mat)
	var drink_cols: Array = ["#76a5bd", "#b83b35", "#6aa18c"]
	for t_i: int in range(3):
		var ty: float = 0.48 + float(t_i) * 0.45
		f.add_box(Vector3(0.0, ty, 0.0), Vector3(w - 0.16, 0.022, d - 0.14), "shelf", shelf_mat)
		var d_mat: StandardMaterial3D = BuildingForge.get_matte_mat(str(drink_cols[t_i]), 0.78, 0.04)
		for b_i: int in range(4):
			var bx: float = -0.38 + float(b_i) * 0.25
			f.add_box(Vector3(bx, ty + 0.13, 0.02), Vector3(0.09, 0.24, 0.09), "drk_" + str(t_i), d_mat)

	# Khung cửa nhôm 4 cạnh, tay nắm inox & tấm kính bán trong suốt
	var door_cy: float = 1.05
	var door_h: float = 1.30
	f.add_box(Vector3(-w * 0.5 + 0.06, door_cy, d * 0.5), Vector3(0.056, door_h, 0.044), "body", body_mat)
	f.add_box(Vector3(w * 0.5 - 0.06, door_cy, d * 0.5), Vector3(0.056, door_h, 0.044), "body", body_mat)
	f.add_box(Vector3(0.0, door_cy + door_h * 0.5 - 0.028, d * 0.5), Vector3(w - 0.08, 0.056, 0.044), "body", body_mat)
	f.add_box(Vector3(0.0, door_cy - door_h * 0.5 + 0.028, d * 0.5), Vector3(w - 0.08, 0.056, 0.044), "body", body_mat)
	f.add_box(Vector3(-w * 0.5 + 0.08, door_cy, d * 0.5 + 0.05), Vector3(0.026, 0.44, 0.026), "handle", handle_mat)
	f.add_box(Vector3(0.0, door_cy, d * 0.5), Vector3(w - 0.18, door_h - 0.11, 0.02), "glass", glass_mat)

	var built: Dictionary = f.commit_mesh()
	var mesh: ArrayMesh = built["mesh"]
	_mesh_cache[key] = mesh
	return mesh


static func get_storage_crates_mesh() -> ArrayMesh:
	var key: String = "storage_crates_cluster"
	if _mesh_cache.has(key):
		return _mesh_cache[key]

	var f := BuildingForge.new()
	var c1: StandardMaterial3D = BuildingForge.get_matte_mat("#a47e56", 0.91, 0.0, "cardboard")
	var c2: StandardMaterial3D = BuildingForge.get_matte_mat("#8f6c48", 0.91, 0.0, "cardboard")
	var tape: StandardMaterial3D = BuildingForge.get_matte_mat("#5e442b", 0.78, 0.0)
	var lbl: StandardMaterial3D = BuildingForge.get_matte_mat("#e3dac9", 0.92, 0.0)

	var boxes: Array = [
		[Vector3(-0.30, 0.22, 0.0), Vector3(0.56, 0.44, 0.50), "c1", c1],
		[Vector3(0.32, 0.20, 0.05), Vector3(0.50, 0.40, 0.48), "c2", c2],
		[Vector3(-0.22, 0.64, -0.02), Vector3(0.48, 0.40, 0.44), "c2", c2],
		[Vector3(0.18, 0.56, -0.32), Vector3(0.44, 0.32, 0.40), "c1", c1],
	]
	for b_var: Variant in boxes:
		var b: Array = b_var
		var pos: Vector3 = b[0]
		var sz: Vector3 = b[1]
		f.add_box(pos, sz, str(b[2]), b[3])
		f.add_box(Vector3(pos.x, pos.y + sz.y * 0.5 + 0.003, pos.z), Vector3(sz.x + 0.004, 0.005, 0.06), "tape", tape)
		f.add_box(Vector3(pos.x + sz.x * 0.12, pos.y + 0.02, pos.z + sz.z * 0.5 + 0.003), Vector3(0.14, 0.10, 0.004), "lbl", lbl)

	var built: Dictionary = f.commit_mesh()
	var mesh: ArrayMesh = built["mesh"]
	_mesh_cache[key] = mesh
	return mesh


static func spawn_prop(
	parent: Node3D,
	mesh: ArrayMesh,
	pos: Vector3,
	rot_y: float,
	col_size: Vector3,
	col_offset: Vector3,
	cast_shadow: bool = false
) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.position = pos
	body.rotation.y = rot_y
	body.collision_layer = 1
	body.collision_mask = 0
	MeshBuilder.add_box_collider(body, col_size, col_offset)
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	body.add_child(mi)
	parent.add_child(body)
	return body


static func attach_loot_container(
	parent: Node3D,
	state: GameState,
	container_id: String,
	title: String,
	max_slots: int,
	items: Array,
	area_size: Vector3,
	area_pos: Vector3
) -> Area3D:
	state.register_container(container_id, title, max_slots, items)
	return MeshBuilder.add_interact_area(parent, area_size, area_pos, {
		"id": container_id,
		"label": title,
		"actionHint": "Nhấn [E] để mở %s" % title,
		"kind": "open_chest",
		"payload": {"chestId": container_id},
	})
