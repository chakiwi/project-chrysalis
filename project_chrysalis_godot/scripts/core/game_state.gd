class_name GameState
extends Node

signal camera_mode_changed(mode: String)
signal lighting_mode_changed(mode: String)
signal flashlight_changed(is_on: bool)
signal desk_lamp_changed(is_on: bool)
signal door_changed(is_open: bool)
signal drawer_changed(is_open: bool)
signal fixture_changed(fixture_id: String, is_open: bool)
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
var catalog: Dictionary = {} # item_id -> Dictionary from items.json

var camera_mode: String = "fps"
var lighting_mode: String = "overcast_day"
var flashlight_on: bool = true
var desk_lamp_on: bool = true
var door_open: bool = false
var drawer_open: bool = false
var radio_frequency: float = 91.2
var graphics_quality: String = "balanced"
var stress_test_enabled: bool = false

var fixtures: Dictionary = {
	"roller_shutter": true, "front_glass_door": false, "backroom_door": false,
	"fridge_door": false, "cashier_drawer": false, "store_lights": true, "backroom_lamp": true,
	"ph_roller_shutter": true, "ph_roller_shutter_window": true, "ph_front_door": false, "ph_back_door": false,
	"ph_counter_drawer": false, "ph_vaccine_fridge": false, "ph_store_lights": true, "ph_desk_lamp": true,
	"hw_roller_shutter": true, "hw_back_door": false, "hw_cashier_drawer": false, "hw_store_lights": true, "hw_work_lamp": true,
	"gs_shutter_window": true, "gs_shutter_door": true, "gs_front_door": false, "gs_back_door": false,
	"gs_cashier_drawer": false, "gs_fridge_a": false, "gs_fridge_b": false, "gs_vending_01": false,
	"gs_canopy_lights": true, "gs_store_lights": true, "gs_office_lamp": true,
}

var hotbar: Array = [null, null, null, null, null]
var selected_slot: int = 0
var storable_instances: Array = []
var chests: Dictionary = {}

var hovered_target: Dictionary = {}
var active_modal: String = ""
var active_chest_id: String = ""
var inspect_item: Dictionary = {}
var held_dynamic_id: String = ""
var pending_throw_action: String = ""

var player_position: Vector3 = Vector3(-9.0, 0.12, -4.2)
var player_forward: Vector3 = Vector3(0.0, 0.0, -1.0)
var throw_direction: Vector3 = Vector3(0.0, 0.1, -1.0)
var hold_point: Vector3 = Vector3(-9.0, 1.3, -5.6)
var player_is_moving: bool = false
var player_is_sprinting: bool = false

func load_database() -> void:
	db = _read_json_dict("res://data/test_items.json")
	var items_doc: Dictionary = _read_json_dict("res://data/items.json")
	catalog.clear()
	var raw_cat: Array = items_doc.get("items", [])
	for entry_var: Variant in raw_cat:
		var entry: Dictionary = entry_var
		var cid: String = str(entry.get("id", ""))
		if cid != "":
			catalog[cid] = entry
	_init_runtime_data()

func _read_json_dict(res_path: String) -> Dictionary:
	var file := FileAccess.open(res_path, FileAccess.READ)
	if file == null:
		push_error("GameState: Không thể đọc " + res_path)
		return {}
	var text: String = file.get_as_text()
	file.close()
	var parsed: Variant = JSON.parse_string(text)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("GameState: JSON không hợp lệ tại " + res_path)
		return {}
	return parsed

func _init_runtime_data() -> void:
	var radio_cfg: Dictionary = db.get("radioConfig", {})
	radio_frequency = float(radio_cfg.get("defaultFreq", 91.2))
	storable_instances.clear()
	var raw_storables: Array = db.get("storableItems", [])
	for item_var: Variant in raw_storables:
		var item_def: Dictionary = item_var
		storable_instances.append({
			"instanceId": str(item_def.get("id", "")),
			"defId": str(item_def.get("id", "")),
			"name": str(item_def.get("name", "Đồ hộp")),
			"description": str(item_def.get("description", "")),
			"color": str(item_def.get("color", "#b55239")),
			"accentColor": str(item_def.get("accentColor", "#dfd0b0")),
			"iconLabel": str(item_def.get("iconLabel", "ĐỒ")),
			"visualShape": "tin_can",
			"dimensions": [0.15, 0.17, 0.15],
			"slotId": str(item_def.get("initialSlotId", "")),
			"insideDrawer": bool(item_def.get("insideDrawer", false)),
			"hasWorldPos": false,
			"worldPosition": Vector3.ZERO,
		})
	register_container("chest_test_gym_01", "Rương Tiếp Tế Phòng Gym", 12, [
		make_catalog_instance("chest_item_noodle_01", "noodle_pack_beef"),
		make_catalog_instance("chest_item_beans_01", "canned_beans"),
		make_catalog_instance("chest_item_sardine_01", "canned_sardines"),
		make_catalog_instance("chest_item_water_01", "water_bottle_pure"),
	])

func make_catalog_instance(instance_id: String, def_id: String, slot_id: String = "") -> Dictionary:
	var def: Dictionary = catalog.get(def_id, {})
	var inst: Dictionary = {
		"instanceId": instance_id,
		"defId": def_id,
		"name": str(def.get("name", def_id)),
		"description": str(def.get("description", "")),
		"color": str(def.get("color", "#b55239")),
		"accentColor": str(def.get("accentColor", "#dfd0b0")),
		"iconLabel": str(def.get("iconLabel", "ĐỒ")),
		"visualShape": str(def.get("visualShape", "tin_can")),
		"dimensions": def.get("dimensions", [0.14, 0.16, 0.14]),
		"slotId": slot_id,
		"insideDrawer": false,
		"hasWorldPos": false,
		"worldPosition": Vector3.ZERO,
	}
	if def.has("clue"):
		inst["clue"] = def["clue"]
	return inst

func seed_slot_item(instance_id: String, def_id: String, slot_id: String) -> void:
	storable_instances.append(make_catalog_instance(instance_id, def_id, slot_id))

func get_slot_occupant(slot_id: String) -> Variant:
	for inst_var: Variant in storable_instances:
		var inst: Dictionary = inst_var
		if str(inst.get("slotId", "")) == slot_id:
			return inst
	return null

func is_fixture_open(fixture_id: String) -> bool:
	return bool(fixtures.get(fixture_id, false))

func toggle_fixture(fixture_id: String) -> bool:
	var next_val: bool = not bool(fixtures.get(fixture_id, false))
	fixtures[fixture_id] = next_val
	fixture_changed.emit(fixture_id, next_val)
	return next_val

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
	var clamped: float = snappedf(clampf(freq, float(radio_cfg.get("minFreq", 88.0)), float(radio_cfg.get("maxFreq", 108.0))), 0.1)
	if not is_equal_approx(clamped, radio_frequency):
		radio_frequency = clamped
		radio_frequency_changed.emit(radio_frequency)

func set_graphics_quality(quality: String) -> void:
	if (quality != "low" and quality != "balanced" and quality != "high") or graphics_quality == quality:
		return
	graphics_quality = quality
	graphics_quality_changed.emit(graphics_quality)
	var label_map: Dictionary = {"low": "Thấp", "balanced": "Cân bằng", "high": "Cao"}
	notify("Chất lượng đồ họa: %s" % str(label_map[quality]))

func toggle_stress_test() -> void:
	stress_test_enabled = not stress_test_enabled
	stress_test_changed.emit(stress_test_enabled)
	notify("Stress Test iGPU: %s" % ("ĐÃ BẬT (+28 kệ, 224 vật phẩm, 12 thùng)" if stress_test_enabled else "ĐÃ TẮT"))

func select_hotbar_slot(idx: int) -> void:
	if idx >= 0 and idx < hotbar.size() and selected_slot != idx:
		selected_slot = idx
		hotbar_changed.emit()

func get_selected_hotbar_item() -> Variant:
	if selected_slot >= 0 and selected_slot < hotbar.size():
		return hotbar[selected_slot]
	return null

func set_hovered_target(target: Dictionary) -> void:
	if str(hovered_target.get("id", "")) == str(target.get("id", "")) and str(hovered_target.get("actionHint", "")) == str(target.get("actionHint", "")):
		return
	hovered_target = target
	hovered_target_changed.emit(hovered_target)

func set_held_dynamic(prop_id: String) -> void:
	held_dynamic_id = prop_id
	pending_throw_action = ""
	held_dynamic_changed.emit(held_dynamic_id)

func request_throw_held(action: String) -> void:
	if held_dynamic_id != "":
		pending_throw_action = action

func clear_held_action() -> void:
	pending_throw_action = ""

func register_container(container_id: String, title: String, max_slots: int, items: Array) -> void:
	if not chests.has(container_id):
		chests[container_id] = {
			"chestId": container_id,
			"title": title,
			"maxSlots": max_slots,
			"isOpen": false,
			"items": items.duplicate(true),
		}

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
	if not item_dict.is_empty():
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
	if active_modal != "":
		close_modal_silent()
		modal_changed.emit("")

func pickup_storable_to_hotbar(instance_id: String) -> bool:
	var free_idx: int = _find_free_hotbar_slot()
	if free_idx == -1:
		notify("Hành trang đã đầy (5/5 ô)!")
		return false
	for i: int in range(storable_instances.size()):
		var inst: Dictionary = storable_instances[i]
		if str(inst.get("instanceId", "")) == instance_id:
			var item_copy: Dictionary = inst.duplicate(true)
			item_copy["slotId"] = ""
			item_copy["insideDrawer"] = false
			item_copy["hasWorldPos"] = false
			hotbar[free_idx] = item_copy
			storable_instances.remove_at(i)
			selected_slot = free_idx
			hotbar_changed.emit()
			storables_changed.emit()
			notify("Đã cất '%s' vào ô [%d]" % [str(item_copy["name"]), free_idx + 1])
			return true
	return false

func place_selected_hotbar_on_slot(slot_id: String) -> bool:
	var item: Variant = get_selected_hotbar_item()
	if item == null or get_slot_occupant(slot_id) != null:
		return false
	var item_dict: Dictionary = (item as Dictionary).duplicate(true)
	item_dict["slotId"] = slot_id
	item_dict["insideDrawer"] = false
	item_dict["hasWorldPos"] = false
	storable_instances.append(item_dict)
	hotbar[selected_slot] = null
	hotbar_changed.emit()
	storables_changed.emit()
	notify("Đã xếp '%s' vào vị trí" % str(item_dict["name"]))
	return true

func place_selected_hotbar_in_drawer() -> bool:
	var item: Variant = get_selected_hotbar_item()
	if item == null:
		return false
	for inst_var: Variant in storable_instances:
		if bool((inst_var as Dictionary).get("insideDrawer", false)):
			notify("Ngăn kéo tủ đã có vật phẩm!")
			return false
	var item_dict: Dictionary = (item as Dictionary).duplicate(true)
	item_dict["slotId"] = ""
	item_dict["insideDrawer"] = true
	item_dict["hasWorldPos"] = false
	storable_instances.append(item_dict)
	hotbar[selected_slot] = null
	hotbar_changed.emit()
	storables_changed.emit()
	notify("Đã cất '%s' vào ngăn kéo tủ" % str(item_dict["name"]))
	return true

func drop_selected_hotbar_to_floor() -> bool:
	var item: Variant = get_selected_hotbar_item()
	if item == null:
		return false
	var item_dict: Dictionary = (item as Dictionary).duplicate(true)
	item_dict["slotId"] = ""
	item_dict["insideDrawer"] = false
	item_dict["hasWorldPos"] = true
	item_dict["worldPosition"] = Vector3(player_position.x + player_forward.x * 0.95, player_position.y + 0.01, player_position.z + player_forward.z * 0.95)
	storable_instances.append(item_dict)
	hotbar[selected_slot] = null
	hotbar_changed.emit()
	storables_changed.emit()
	notify("Đã thả '%s' xuống sàn" % str(item_dict["name"]))
	return true

func transfer_chest_to_hotbar(chest_id: String, item_index: int) -> bool:
	if not chests.has(chest_id):
		return false
	var items: Array = chests[chest_id]["items"]
	if item_index < 0 or item_index >= items.size():
		return false
	var free_idx: int = _find_free_hotbar_slot()
	if free_idx == -1:
		notify("Hành trang đã đầy (5/5 ô)!")
		return false
	hotbar[free_idx] = items[item_index]
	items.remove_at(item_index)
	hotbar_changed.emit()
	chests_changed.emit(chest_id)
	return true

func transfer_hotbar_to_chest(chest_id: String, hotbar_idx: int) -> bool:
	if not chests.has(chest_id) or hotbar_idx < 0 or hotbar_idx >= hotbar.size() or hotbar[hotbar_idx] == null:
		return false
	var chest: Dictionary = chests[chest_id]
	var items: Array = chest["items"]
	if items.size() >= int(chest.get("maxSlots", 12)):
		notify("Rương đã đầy!")
		return false
	items.append(hotbar[hotbar_idx])
	hotbar[hotbar_idx] = null
	hotbar_changed.emit()
	chests_changed.emit(chest_id)
	return true

func find_clue_or_item_for_inspect(target_id: String) -> Dictionary:
	for entry_var: Variant in db.get("cluesAndDevices", []):
		var entry: Dictionary = entry_var
		if str(entry.get("id", "")) == target_id:
			return entry
	for entry_var: Variant in db.get("dynamicProps", []):
		var entry: Dictionary = entry_var
		if str(entry.get("id", "")) == target_id:
			return entry
	for inst_var: Variant in storable_instances:
		var inst: Dictionary = inst_var
		if str(inst.get("instanceId", "")) == target_id:
			var def_id: String = str(inst.get("defId", ""))
			return catalog[def_id] if catalog.has(def_id) else inst
	return catalog[target_id] if catalog.has(target_id) else {}

func notify(message: String) -> void:
	toast_requested.emit(message)

func _find_free_hotbar_slot() -> int:
	if hotbar[selected_slot] == null:
		return selected_slot
	for i: int in range(hotbar.size()):
		if hotbar[i] == null:
			return i
	return -1
