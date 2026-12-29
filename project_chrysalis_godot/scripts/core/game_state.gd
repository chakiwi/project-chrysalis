class_name GameState
extends Node

signal camera_mode_changed(mode: String)
signal lighting_mode_changed(mode: String)
signal flashlight_changed(is_on: bool)
signal desk_lamp_changed(is_on: bool)
signal door_changed(is_open: bool)
signal drawer_changed(is_open: bool)
signal radio_frequency_changed(freq: float)
signal graphics_quality_changed(quality: String)
signal stress_test_changed(enabled: bool)
signal hotbar_changed()
signal storables_changed()
signal chests_changed(chest_id: String)
signal hovered_target_changed(target: Dictionary)
signal modal_changed(modal_type: String)
signal held_dynamic_changed(prop_id: String)
signal toast_requested(message: String)

var db: Dictionary = {}

# Core modes & toggles
var camera_mode: String = "fps" # "fps" | "low_angle"
var lighting_mode: String = "overcast_day" # "overcast_day" | "night_neon"
var flashlight_on: bool = true
var desk_lamp_on: bool = true
var door_open: bool = false
var drawer_open: bool = false
var radio_frequency: float = 91.2
var graphics_quality: String = "balanced" # "low" | "balanced" | "high"
var stress_test_enabled: bool = false

# Inventory & containers
var hotbar: Array = [null, null, null, null, null]
var selected_slot: int = 0
var storable_instances: Array = []
var chests: Dictionary = {}

# Interaction & UI state
var hovered_target: Dictionary = {}
var active_modal: String = "" # "" | "chest" | "inspect" | "radio"
var active_chest_id: String = ""
var inspect_item: Dictionary = {}
var held_dynamic_id: String = ""
var pending_throw_action: String = "" # "" | "throw" | "drop"

# Live player kinematics shared across props
var player_position: Vector3 = Vector3(0.0, 0.5, 5.2)
var player_forward: Vector3 = Vector3(0.0, 0.0, -1.0)
var throw_direction: Vector3 = Vector3(0.0, 0.1, -1.0)
var hold_point: Vector3 = Vector3(0.0, 1.3, 3.8)
var player_is_moving: bool = false
var player_is_sprinting: bool = false


func load_database() -> void:
	var file := FileAccess.open("res://data/test_items.json", FileAccess.READ)
	if file == null:
		push_error("GameState: Không thể đọc res://data/test_items.json")
		return
	var text := file.get_as_text()
	file.close()
	var parsed: Variant = JSON.parse_string(text)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("GameState: Dữ liệu JSON không hợp lệ.")
		return
	db = parsed
	_init_runtime_data()


func _init_runtime_data() -> void:
	var radio_cfg: Dictionary = db.get("radioConfig", {})
	radio_frequency = float(radio_cfg.get("defaultFreq", 91.2))

	# Khởi tạo các vật phẩm storable từ test_items.json
	storable_instances.clear()
	var raw_storables: Array = db.get("storableItems", [])
	for item_def in raw_storables:
		var inst := {
			"instanceId": str(item_def.get("id", "")),
			"defId": str(item_def.get("id", "")),
			"name": str(item_def.get("name", "Đồ hộp")),
			"description": str(item_def.get("description", "")),
			"color": str(item_def.get("color", "#b55239")),
			"accentColor": str(item_def.get("accentColor", "#dfd0b0")),
			"iconLabel": str(item_def.get("iconLabel", "ĐỒ")),
			"slotId": str(item_def.get("initialSlotId", "")),
			"insideDrawer": bool(item_def.get("insideDrawer", false)),
			"hasWorldPos": false,
			"worldPosition": Vector3.ZERO,
		}
		storable_instances.append(inst)

	# Khởi tạo rương test mặc định với 4 vật phẩm mẫu giống bản Web
	var chest_id := "chest_test_gym_01"
	chests[chest_id] = {
		"chestId": chest_id,
		"maxSlots": 12,
		"isOpen": false,
		"items": [
			{
				"instanceId": "chest_item_noodle_01",
				"defId": "noodle_pack_beef",
				"name": "Mì Gói Bò Hầm Khẩn Cấp",
				"description": "Gói mì ăn liền khẩu phần dự trữ khẩn cấp.",
				"color": "#c94a38",
				"accentColor": "#f0c96b",
				"iconLabel": "MÌ",
			},
			{
				"instanceId": "chest_item_beans_01",
				"defId": "canned_beans",
				"name": "Đậu Hầm Đóng Hộp",
				"description": "Hộp thiếc 400g còn nguyên nắp giật.",
				"color": "#b55239",
				"accentColor": "#dfd0b0",
				"iconLabel": "ĐẬU",
			},
			{
				"instanceId": "chest_item_sardine_01",
				"defId": "canned_sardines",
				"name": "Cá Mòi Sốt Cà",
				"description": "Đồ hộp dự trữ dài hạn phát theo phiếu khu phố.",
				"color": "#3d6b7d",
				"accentColor": "#e3d3b1",
				"iconLabel": "CÁ",
			},
			{
				"instanceId": "chest_item_water_01",
				"defId": "water_bottle_pure",
				"name": "Nước Lọc Đóng Chai 500ml",
				"description": "Nước uống đóng chai tiêu chuẩn còn nguyên niêm phong.",
				"color": "#76a5bd",
				"accentColor": "#2b6e96",
				"iconLabel": "NƯỚC",
			},
		],
	}


func is_modal_open() -> bool:
	return active_modal != ""


func toggle_camera_mode() -> void:
	camera_mode = "low_angle" if camera_mode == "fps" else "fps"
	camera_mode_changed.emit(camera_mode)
	notify("Góc nhìn: %s" % ("3/4 Phối cảnh thấp" if camera_mode == "low_angle" else "FPS Thứ nhất"))


func toggle_lighting_mode() -> void:
	lighting_mode = "night_neon" if lighting_mode == "overcast_day" else "overcast_day"
	lighting_mode_changed.emit(lighting_mode)
	notify("Ánh sáng: %s" % ("Đêm + Đèn tuýp" if lighting_mode == "night_neon" else "Ban ngày u ám"))


func toggle_flashlight() -> void:
	flashlight_on = not flashlight_on
	flashlight_changed.emit(flashlight_on)


func toggle_desk_lamp() -> void:
	desk_lamp_on = not desk_lamp_on
	desk_lamp_changed.emit(desk_lamp_on)
	notify("Đèn bàn kiểm chứng: %s" % ("BẬT" if desk_lamp_on else "TẮT"))


func toggle_door() -> void:
	door_open = not door_open
	door_changed.emit(door_open)


func toggle_drawer() -> void:
	drawer_open = not drawer_open
	drawer_changed.emit(drawer_open)


func set_radio_frequency(freq: float) -> void:
	var radio_cfg: Dictionary = db.get("radioConfig", {})
	var min_f: float = float(radio_cfg.get("minFreq", 88.0))
	var max_f: float = float(radio_cfg.get("maxFreq", 108.0))
	var clamped: float = snappedf(clampf(freq, min_f, max_f), 0.1)
	if not is_equal_approx(clamped, radio_frequency):
		radio_frequency = clamped
		radio_frequency_changed.emit(radio_frequency)


func set_graphics_quality(quality: String) -> void:
	if quality != "low" and quality != "balanced" and quality != "high":
		return
	if graphics_quality == quality:
		return
	graphics_quality = quality
	graphics_quality_changed.emit(graphics_quality)
	var label_map := {"low": "Thấp", "balanced": "Cân bằng", "high": "Cao"}
	notify("Chất lượng đồ họa: %s" % label_map[quality])


func toggle_stress_test() -> void:
	stress_test_enabled = not stress_test_enabled
	stress_test_changed.emit(stress_test_enabled)
	notify("Stress Test iGPU: %s" % ("ĐÃ BẬT (+28 kệ, ~220 vật phẩm, 12 thùng)" if stress_test_enabled else "ĐÃ TẮT"))


func select_hotbar_slot(idx: int) -> void:
	if idx < 0 or idx >= hotbar.size():
		return
	if selected_slot != idx:
		selected_slot = idx
		hotbar_changed.emit()


func get_selected_hotbar_item() -> Variant:
	if selected_slot >= 0 and selected_slot < hotbar.size():
		return hotbar[selected_slot]
	return null


func set_hovered_target(target: Dictionary) -> void:
	var prev_id: String = str(hovered_target.get("id", ""))
	var prev_hint: String = str(hovered_target.get("actionHint", ""))
	var next_id: String = str(target.get("id", ""))
	var next_hint: String = str(target.get("actionHint", ""))
	if prev_id == next_id and prev_hint == next_hint:
		return
	hovered_target = target
	hovered_target_changed.emit(hovered_target)


func set_held_dynamic(prop_id: String) -> void:
	held_dynamic_id = prop_id
	pending_throw_action = ""
	held_dynamic_changed.emit(held_dynamic_id)


func request_throw_held(action: String) -> void:
	if held_dynamic_id == "":
		return
	pending_throw_action = action


func clear_held_action() -> void:
	pending_throw_action = ""


func open_chest_modal(chest_id: String) -> void:
	if not chests.has(chest_id):
		return
	if active_modal == "chest" and active_chest_id == chest_id:
		close_modal()
		return
	close_modal_silent()
	chests[chest_id]["isOpen"] = true
	active_chest_id = chest_id
	active_modal = "chest"
	chests_changed.emit(chest_id)
	modal_changed.emit(active_modal)


func open_radio_modal() -> void:
	close_modal_silent()
	active_modal = "radio"
	modal_changed.emit(active_modal)


func open_inspect_modal(item_dict: Dictionary) -> void:
	if item_dict.is_empty():
		return
	close_modal_silent()
	inspect_item = item_dict
	active_modal = "inspect"
	modal_changed.emit(active_modal)


func close_modal_silent() -> void:
	if active_modal == "chest" and active_chest_id != "" and chests.has(active_chest_id):
		chests[active_chest_id]["isOpen"] = false
		chests_changed.emit(active_chest_id)
	active_chest_id = ""
	inspect_item = {}
	active_modal = ""


func close_modal() -> void:
	if active_modal == "":
		return
	close_modal_silent()
	modal_changed.emit("")


func pickup_storable_to_hotbar(instance_id: String) -> bool:
	var free_idx := _find_free_hotbar_slot()
	if free_idx == -1:
		notify("Hành trang đã đầy (5/5 ô)!")
		return false

	for i in range(storable_instances.size()):
		var inst: Dictionary = storable_instances[i]
		if str(inst.get("instanceId", "")) == instance_id:
			hotbar[free_idx] = {
				"instanceId": inst["instanceId"],
				"defId": inst["defId"],
				"name": inst["name"],
				"description": inst.get("description", ""),
				"color": inst["color"],
				"accentColor": inst["accentColor"],
				"iconLabel": inst["iconLabel"],
			}
			storable_instances.remove_at(i)
			selected_slot = free_idx
			hotbar_changed.emit()
			storables_changed.emit()
			notify("Đã cất '%s' vào ô [%d]" % [hotbar[free_idx]["name"], free_idx + 1])
			return true
	return false


func place_selected_hotbar_on_slot(slot_id: String) -> bool:
	var item: Variant = get_selected_hotbar_item()
	if item == null:
		return false
	for inst in storable_instances:
		if str(inst.get("slotId", "")) == slot_id:
			return false
	var item_dict: Dictionary = item
	storable_instances.append({
		"instanceId": item_dict["instanceId"],
		"defId": item_dict["defId"],
		"name": item_dict["name"],
		"description": item_dict.get("description", ""),
		"color": item_dict["color"],
		"accentColor": item_dict["accentColor"],
		"iconLabel": item_dict["iconLabel"],
		"slotId": slot_id,
		"insideDrawer": false,
		"hasWorldPos": false,
		"worldPosition": Vector3.ZERO,
	})
	hotbar[selected_slot] = null
	hotbar_changed.emit()
	storables_changed.emit()
	notify("Đã đặt '%s' lên kệ" % item_dict["name"])
	return true


func place_selected_hotbar_in_drawer() -> bool:
	var item: Variant = get_selected_hotbar_item()
	if item == null:
		return false
	for inst: Variant in storable_instances:
		var inst_dict: Dictionary = inst
		if bool(inst_dict.get("insideDrawer", false)):
			notify("Ngăn kéo tủ đã có vật phẩm!")
			return false
	var item_dict: Dictionary = item
	storable_instances.append({
		"instanceId": item_dict["instanceId"],
		"defId": item_dict["defId"],
		"name": item_dict["name"],
		"description": item_dict.get("description", ""),
		"color": item_dict["color"],
		"accentColor": item_dict["accentColor"],
		"iconLabel": item_dict["iconLabel"],
		"slotId": "",
		"insideDrawer": true,
		"hasWorldPos": false,
		"worldPosition": Vector3.ZERO,
	})
	hotbar[selected_slot] = null
	hotbar_changed.emit()
	storables_changed.emit()
	notify("Đã cất '%s' vào ngăn kéo tủ" % str(item_dict["name"]))
	return true


func drop_selected_hotbar_to_floor() -> bool:
	var item: Variant = get_selected_hotbar_item()
	if item == null:
		return false
	var item_dict: Dictionary = item
	var drop_pos := Vector3(
		player_position.x + player_forward.x * 0.95,
		0.1,
		player_position.z + player_forward.z * 0.95
	)
	storable_instances.append({
		"instanceId": item_dict["instanceId"],
		"defId": item_dict["defId"],
		"name": item_dict["name"],
		"description": item_dict.get("description", ""),
		"color": item_dict["color"],
		"accentColor": item_dict["accentColor"],
		"iconLabel": item_dict["iconLabel"],
		"slotId": "",
		"insideDrawer": false,
		"hasWorldPos": true,
		"worldPosition": drop_pos,
	})
	hotbar[selected_slot] = null
	hotbar_changed.emit()
	storables_changed.emit()
	notify("Đã thả '%s' xuống sàn" % item_dict["name"])
	return true


func transfer_chest_to_hotbar(chest_id: String, item_index: int) -> bool:
	if not chests.has(chest_id):
		return false
	var chest: Dictionary = chests[chest_id]
	var items: Array = chest["items"]
	if item_index < 0 or item_index >= items.size():
		return false
	var free_idx := _find_free_hotbar_slot()
	if free_idx == -1:
		notify("Hotbar đã đầy 5/5 ô!")
		return false
	var item_dict: Dictionary = items[item_index]
	items.remove_at(item_index)
	hotbar[free_idx] = item_dict
	hotbar_changed.emit()
	chests_changed.emit(chest_id)
	return true


func transfer_hotbar_to_chest(chest_id: String, hotbar_idx: int) -> bool:
	if not chests.has(chest_id):
		return false
	if hotbar_idx < 0 or hotbar_idx >= hotbar.size():
		return false
	var item: Variant = hotbar[hotbar_idx]
	if item == null:
		return false
	var chest: Dictionary = chests[chest_id]
	var items: Array = chest["items"]
	if items.size() >= int(chest.get("maxSlots", 12)):
		notify("Rương đã đầy!")
		return false
	items.append(item)
	hotbar[hotbar_idx] = null
	hotbar_changed.emit()
	chests_changed.emit(chest_id)
	return true


func find_clue_or_item_for_inspect(target_id: String) -> Dictionary:
	# Tìm trong cluesAndDevices
	var clues: Array = db.get("cluesAndDevices", [])
	for entry in clues:
		if str(entry.get("id", "")) == target_id:
			return entry
	# Tìm trong dynamicProps
	var dyns: Array = db.get("dynamicProps", [])
	for entry in dyns:
		if str(entry.get("id", "")) == target_id:
			return entry
	# Tìm trong storable_instances
	for inst in storable_instances:
		if str(inst.get("instanceId", "")) == target_id:
			return inst
	return {}


func notify(message: String) -> void:
	toast_requested.emit(message)


func _find_free_hotbar_slot() -> int:
	if hotbar[selected_slot] == null:
		return selected_slot
	for i in range(hotbar.size()):
		if hotbar[i] == null:
			return i
	return -1
