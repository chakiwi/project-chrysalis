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

	# 2. World Environment, Lights & 30x30m Concrete Arena
	var arena := ArenaAndLighting.new()
	arena.name = "ArenaAndLighting"
	add_child(arena)
	arena.setup(game_state)

	# 3. Player Controller (CharacterBody3D + Camera A/B + Flashlight + Raycast)
	var player := PlayerController.new()
	player.name = "PlayerController"
	add_child(player)
	player.setup(game_state, audio_sys, Vector3(0.0, 0.05, 5.2))

	# 4. 6 Cụm Prop Test Gym (Stylized Matte + Shape Layering)
	var chest := StorageChestProp.new()
	chest.name = "StorageChest"
	add_child(chest)
	chest.setup(game_state, "chest_test_gym_01", Vector3(2.5, 0.0, 3.0))

	var door_cab := DoorAndCabinetProp.new()
	door_cab.name = "DoorAndCabinet"
	add_child(door_cab)
	door_cab.setup(game_state)

	var shelf := ShelfAndStorablesProp.new()
	shelf.name = "ShelfAndStorables"
	add_child(shelf)
	shelf.setup(game_state)

	var clues := CluesAndDevicesProp.new()
	clues.name = "CluesAndDevices"
	add_child(clues)
	clues.setup(game_state)

	var dynamic_props := DynamicPropsGroup.new()
	dynamic_props.name = "DynamicPropsGroup"
	add_child(dynamic_props)
	dynamic_props.setup(game_state)

	# 5. Stress Test Spawner (MultiMesh 28 kệ + 224 đồ + 4 tường + 12 thùng vật lý)
	var stress := StressTestSpawner.new()
	stress.name = "StressTestSpawner"
	add_child(stress)
	stress.setup(game_state)

	# 6. UI / HUD / Modals + Pre-cache toàn bộ SVG icon & StyleBox UI
	UiTheme.prewarm_all(game_state)
	var hud := HudAndModals.new()
	hud.name = "HudAndModals"
	add_child(hud)
	hud.setup(game_state, audio_sys)

	# 7. Pre-warm Shader Vulkan trong 2 frame đầu để tránh khựng lần đầu bấm [E] nhặt đồ
	_prewarm_shaders()


func _prewarm_shaders() -> void:
	var prewarm_root := Node3D.new()
	prewarm_root.name = "ShaderPrewarm"
	# Đặt ngay trước mặt camera spawn (0, 1.56, 5.2 hướng -Z) với scale siêu nhỏ 0.001
	prewarm_root.position = Vector3(0.0, 1.56, 4.2)
	prewarm_root.scale = Vector3(0.001, 0.001, 0.001)
	add_child(prewarm_root)

	var mat_snap_idle: StandardMaterial3D = MeshBuilder.get_material("#7dd3fc", 0.85, 0.0, "", "#38bdf8", 0.25, 0.24)
	var mat_snap_hover: StandardMaterial3D = MeshBuilder.get_material("#fbbf24", 0.85, 0.0, "", "#fbbf24", 0.55, 0.48)
	var mat_hover_opaque: StandardMaterial3D = MeshBuilder.get_material("#b55239", 0.82, 0.0, "", "#66522e", 0.55, 1.0)
	var mat_metal_hover: StandardMaterial3D = MeshBuilder.get_material("#464d54", 0.56, 0.50, "metal", "#5c4626", 0.52, 1.0)

	MeshBuilder.add_box(prewarm_root, Vector3(0.18, 0.16, 0.18), Vector3(-0.3, 0.0, 0.0), mat_snap_idle, false)
	MeshBuilder.add_box(prewarm_root, Vector3(0.18, 0.16, 0.18), Vector3(0.0, 0.0, 0.0), mat_snap_hover, false)
	MeshBuilder.add_cylinder(prewarm_root, 0.074, 0.074, 0.168, Vector3(0.3, 0.0, 0.0), mat_hover_opaque, 14, false)
	MeshBuilder.add_box(prewarm_root, Vector3(0.1, 0.1, 0.1), Vector3(0.6, 0.0, 0.0), mat_metal_hover, false)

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
