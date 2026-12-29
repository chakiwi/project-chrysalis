extends Node3D

var game_state: GameState
var audio_sys: ProceduralAudio


func _ready() -> void:
	# 1. Core State & Procedural Audio
	game_state = GameState.new()
	game_state.name = "GameState"
	add_child(game_state)
	game_state.load_database()

	audio_sys = ProceduralAudio.new()
	audio_sys.name = "ProceduralAudio"
	add_child(audio_sys)

	# 2. Quy hoạch Khu Đất Lớn 160x160m, Đường Nhựa 8m, Vỉa Hè 2.5m & 6 Ô Đất (0% Z-fighting)
	var district := DistrictGrid.new()
	district.name = "DistrictGrid"
	add_child(district)
	district.setup(game_state)

	# 3. LOT_A1: Công trình PHÒNG GYM (chứa toàn bộ prop tương tác Test Gym trên sàn y = 0.12)
	var gym := GymBuilding.new()
	gym.name = "GymBuilding"
	add_child(gym)
	district.place_building_on_lot("LOT_A1", gym, 12.0)
	var dyn_group: DynamicPropsGroup = gym.setup(game_state)

	# 4. LOT_A2: Tiệm Tạp Hóa Bạch Dương — Số 14 (Port 1:1 từ bản Web: ngoại thất, nội thất, cơ chế & 59 Slot 3D)
	var grocery := GroceryStoreBuilding.new()
	grocery.name = "GroceryStore"
	add_child(grocery)
	district.place_building_on_lot("LOT_A2", grocery, 12.0)
	grocery.setup(game_state, dyn_group)

	# 5. LOT_A3: Hiệu Thuốc Tây Bạch Dương — Số 22 (Chuẩn BuildingForge 0% chồng khối, 67 Slot 3D & 2 Rương kho)
	var pharmacy := PharmacyStoreBuilding.new()
	pharmacy.name = "PharmacyStore"
	add_child(pharmacy)
	district.place_building_on_lot("LOT_A3", pharmacy, 12.0)
	pharmacy.setup(game_state)

	# 6. LOT_B1: Tiệm VLXD & Kim Khí Minh Tâm — Số 18 (Đối diện qua đường, 64 Slot 3D, bảng công tắc 3 nút & 2 Rương kho)
	var hardware := HardwareStoreBuilding.new()
	hardware.name = "HardwareStore"
	add_child(hardware)
	district.place_building_on_lot("LOT_B1", hardware, 13.0)
	hardware.setup(game_state)

	# 7. LOT_B2: Trạm Xăng Dầu & Tiện Ích 24H Bạch Dương (Mái che + 4 Trụ bơm phía đường, Nhà điều hành phía sau)
	var gas_station := GasStationBuilding.new()
	gas_station.name = "GasStation"
	add_child(gas_station)
	district.place_building_on_lot("LOT_B2", gas_station, 13.6)
	gas_station.setup(game_state, dyn_group)

	# 5. Player Controller đặt trên vỉa hè phía trước giữa LOT_A1 và LOT_A2, nhìn thấy cả 2 công trình
	var spawn_pos: Vector3 = district.get_player_spawn()
	var player := PlayerController.new()
	player.name = "PlayerController"
	add_child(player)
	player.setup(game_state, audio_sys, spawn_pos)

	# 6. Stress Test Spawner (MultiMesh 28 kệ + 224 đồ trên các ô đất trống đối diện đường khi bật)
	var stress := StressTestSpawner.new()
	stress.name = "StressTestSpawner"
	add_child(stress)
	stress.setup(game_state)

	# 7. UI / HUD / Modals + Pre-cache toàn bộ SVG icon & StyleBox UI
	UiTheme.prewarm_all(game_state)
	var hud := HudAndModals.new()
	hud.name = "HudAndModals"
	add_child(hud)
	hud.setup(game_state, audio_sys)

	# 8. Pre-warm Shader Vulkan ngay trước camera spawn trong 2 frame đầu
	_prewarm_shaders(spawn_pos)


func _prewarm_shaders(spawn_pos: Vector3) -> void:
	var prewarm_root := Node3D.new()
	prewarm_root.name = "ShaderPrewarm"
	prewarm_root.position = spawn_pos + Vector3(0.0, 1.45, -1.0)
	prewarm_root.scale = Vector3(0.001, 0.001, 0.001)
	add_child(prewarm_root)

	var mat_snap_idle: StandardMaterial3D = MeshBuilder.get_material("#7dd3fc", 0.85, 0.0, "", "#38bdf8", 0.25, 0.24)
	var mat_snap_hover: StandardMaterial3D = MeshBuilder.get_material("#fbbf24", 0.85, 0.0, "", "#fbbf24", 0.55, 0.48)
	var mat_hover_opaque: StandardMaterial3D = MeshBuilder.get_material("#b55239", 0.82, 0.0, "", "#66522e", 0.55, 1.0)
	var mat_metal_hover: StandardMaterial3D = MeshBuilder.get_material("#464d54", 0.56, 0.50, "metal", "#5c4626", 0.52, 1.0)
	var mat_store_glass: StandardMaterial3D = BuildingForge.get_matte_mat("#9dc3d4", 0.22, 0.05, "", 0.26)

	MeshBuilder.add_box(prewarm_root, Vector3(0.18, 0.16, 0.18), Vector3(-0.3, 0.0, 0.0), mat_snap_idle, false)
	MeshBuilder.add_box(prewarm_root, Vector3(0.18, 0.16, 0.18), Vector3(0.0, 0.0, 0.0), mat_snap_hover, false)
	MeshBuilder.add_cylinder(prewarm_root, 0.074, 0.074, 0.168, Vector3(0.3, 0.0, 0.0), mat_hover_opaque, 14, false)
	MeshBuilder.add_box(prewarm_root, Vector3(0.1, 0.1, 0.1), Vector3(0.6, 0.0, 0.0), mat_metal_hover, false)
	MeshBuilder.add_box(prewarm_root, Vector3(0.1, 0.1, 0.05), Vector3(-0.6, 0.0, 0.0), mat_store_glass, false)

	await get_tree().process_frame
	await get_tree().process_frame
	if is_instance_valid(prewarm_root):
		prewarm_root.queue_free()


func _input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var key_ev := event as InputEventKey
		var is_f11: bool = (key_ev.physical_keycode == KEY_F11)
		var is_alt_enter: bool = (key_ev.alt_pressed and (key_ev.physical_keycode == KEY_ENTER or key_ev.physical_keycode == KEY_KP_ENTER))
		if is_f11 or is_alt_enter:
			if Engine.has_method("is_embedded_in_editor") and Engine.is_embedded_in_editor():
				if game_state != null:
					game_state.notify("Đang chạy Embed Game — tắt 'Embed Game' trong Godot Editor để dùng F11 Fullscreen!")
				get_viewport().set_input_as_handled()
				return
			var cur_mode: DisplayServer.WindowMode = DisplayServer.window_get_mode()
			if cur_mode == DisplayServer.WINDOW_MODE_FULLSCREEN or cur_mode == DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN:
				DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
			else:
				DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
			get_viewport().set_input_as_handled()
