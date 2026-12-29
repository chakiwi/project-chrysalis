class_name HudOverlay
extends Control

class CrosshairPainter extends Control:
	var is_hovered: bool = false
	func _draw() -> void:
		var c: Vector2 = size * 0.5
		if is_hovered:
			draw_circle(c, 8.5, Color(0.984, 0.749, 0.141, 0.22))
			draw_arc(c, 7.0, 0.0, TAU, 28, UiTheme.AMBER_400, 1.8, true)
			draw_circle(c, 2.5, UiTheme.AMBER_300)
		else:
			draw_circle(c, 3.0, Color(0.96, 0.96, 0.98, 0.35))
			draw_arc(c, 3.6, 0.0, TAU, 20, Color(0.9, 0.9, 0.92, 0.8), 1.2, true)


var state: GameState
var audio: ProceduralAudio
var _fps_badge: PanelContainer
var _fps_label: Label
var _cam_val_lbl: Label
var _light_icon: TextureRect
var _light_val_lbl: Label
var _flash_val_lbl: Label
var _perf_lbl: Label
var _q_buttons: Dictionary = {}
var _stress_btn: Button
var _stress_val_lbl: Label
var _orbit_tip_lbl: Label
var _crosshair_box: Control
var _crosshair_draw: CrosshairPainter
var _lock_pill: PanelContainer
var _toast_panel: PanelContainer
var _toast_label: Label
var _toast_timer: float = 0.0
var _hint_panel: PanelContainer
var _hint_title_lbl: Label
var _hint_sub_lbl: Label
var _slot_btns: Array[Button] = []
var _slot_icons: Array[TextureRect] = []
var _slot_names: Array[Label] = []
var _slot_nums: Array[Label] = []
var _stats_clock: float = 0.0
var _last_fps_good: int = -1
var _last_lock_pill_vis: int = -1
var _last_crosshair_hov: int = -1


func setup(game_state: GameState, audio_sys: ProceduralAudio) -> void:
	state = game_state
	audio = audio_sys
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE

	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin.add_theme_constant_override("margin_left", 16)
	margin.add_theme_constant_override("margin_right", 16)
	margin.add_theme_constant_override("margin_top", 16)
	margin.add_theme_constant_override("margin_bottom", 16)
	add_child(margin)

	_build_top_left_hud(margin)
	_build_crosshair(margin)
	_build_bottom_bar(margin)
	state.camera_mode_changed.connect(_refresh_hud)
	state.lighting_mode_changed.connect(_refresh_hud)
	state.flashlight_changed.connect(_refresh_hud)
	state.graphics_quality_changed.connect(_refresh_hud)
	state.stress_test_changed.connect(_refresh_hud)
	state.hotbar_changed.connect(_refresh_hotbar)
	state.hovered_target_changed.connect(_refresh_hints)
	state.held_dynamic_changed.connect(_refresh_hints)
	state.modal_changed.connect(_refresh_hints)
	state.toast_requested.connect(_show_toast)
	_refresh_hud()
	_refresh_hotbar()
	_refresh_hints()


func _process(delta: float) -> void:
	_stats_clock += delta
	if _stats_clock >= 0.25:
		_stats_clock = 0.0
		_update_perf_stats()
	if state != null and _lock_pill != null:
		var want_lock: int = 1 if (state.camera_mode == "fps" and not state.is_modal_open() and Input.mouse_mode != Input.MOUSE_MODE_CAPTURED) else 0
		if want_lock != _last_lock_pill_vis:
			_last_lock_pill_vis = want_lock
			_lock_pill.visible = (want_lock == 1)
	if _toast_timer > 0.0:
		_toast_timer -= delta
		if _toast_timer <= 0.0:
			_toast_panel.visible = false
		elif _toast_timer < 0.35:
			_toast_panel.modulate.a = _toast_timer / 0.35


func _update_perf_stats() -> void:
	var fps: int = Engine.get_frames_per_second()
	var calls: int = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
	var prims: int = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
	_fps_label.text = "%d FPS" % fps
	_perf_lbl.text = "%d calls • %.1fk tris" % [calls, float(prims) / 1000.0]
	var good_flag: int = 1 if fps >= 50 else 0
	if good_flag != _last_fps_good:
		_last_fps_good = good_flag
		var good: bool = (good_flag == 1)
		var b_col: Color = UiTheme.EMERALD_400 if good else UiTheme.AMBER_400
		_fps_badge.add_theme_stylebox_override("panel", UiTheme.make_box(b_col, 0.16, b_col, 0.38, 6, 8, 3, 1, 0))
		_fps_label.add_theme_color_override("font_color", UiTheme.EMERALD_400 if good else UiTheme.AMBER_300)


func _add_divider(parent: Control) -> void:
	var div := ColorRect.new()
	div.custom_minimum_size = Vector2(0, 1)
	div.color = Color(0.247, 0.247, 0.275, 0.6)
	parent.add_child(div)


func _build_top_left_hud(margin_root: MarginContainer) -> void:
	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(320, 0)
	panel.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	panel.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	panel.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.84, UiTheme.BORDER_DEFAULT, 0.75, 12, 14, 12, 1, 0))
	margin_root.add_child(panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 7)
	panel.add_child(vbox)

	# Header: Brand + Title + FPS Badge
	var header := HBoxContainer.new()
	vbox.add_child(header)
	var title_box := VBoxContainer.new()
	title_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_box.add_theme_constant_override("separation", 1)
	header.add_child(title_box)
	title_box.add_child(UiTheme.make_label("PROJECT CHRYSALIS • GODOT 4.8", 10, UiTheme.AMBER_400, true, false))
	title_box.add_child(UiTheme.make_label("Khu Phố Kín — Test Gym", 14, UiTheme.TEXT_PRIMARY, true, false))

	_fps_badge = PanelContainer.new()
	_fps_badge.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	header.add_child(_fps_badge)
	_fps_label = UiTheme.make_label("-- FPS", 11, UiTheme.EMERALD_400, true, true)
	_fps_badge.add_child(_fps_label)
	_add_divider(vbox)

	# 3 nút dòng full-width: Camera [V], Ánh sáng [L], Đèn pin [F]
	var cam_row: Dictionary = _make_toggle_row("camera", "#fbbf24", "Góc nhìn", "[V]", func(): state.toggle_camera_mode(); audio.play("click", -8.0))
	_cam_val_lbl = cam_row["val"]
	vbox.add_child(cam_row["btn"])

	var light_row: Dictionary = _make_toggle_row("sun", "#7dd3fc", "Ánh sáng", "[L]", func(): state.toggle_lighting_mode(); audio.play("click", -8.0))
	_light_icon = light_row["icon"]
	_light_val_lbl = light_row["val"]
	vbox.add_child(light_row["btn"])

	var flash_row: Dictionary = _make_toggle_row("flashlight", "#fcd34d", "Đèn pin", "[F]", func(): state.toggle_flashlight(); audio.play("click", -7.0))
	_flash_val_lbl = flash_row["val"]
	vbox.add_child(flash_row["btn"])

	# Khối Đồ họa iGPU (3 mức + calls/tris)
	var gfx_card := PanelContainer.new()
	gfx_card.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_CARD, 0.90, UiTheme.BORDER_DEFAULT, 0.55, 8, 10, 8, 1, 0))
	vbox.add_child(gfx_card)
	var gfx_vb := VBoxContainer.new()
	gfx_vb.add_theme_constant_override("separation", 6)
	gfx_card.add_child(gfx_vb)

	var gfx_hdr := HBoxContainer.new()
	gfx_hdr.add_theme_constant_override("separation", 6)
	gfx_vb.add_child(gfx_hdr)
	var g_ic := TextureRect.new()
	g_ic.texture = UiTheme.get_icon("gauge", "#34d399", 14)
	g_ic.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	gfx_hdr.add_child(g_ic)
	var g_lbl := UiTheme.make_label("Đồ họa (iGPU)", 11, UiTheme.TEXT_PRIMARY, true, false)
	g_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	gfx_hdr.add_child(g_lbl)
	_perf_lbl = UiTheme.make_label("-- calls • --k tris", 10, UiTheme.TEXT_SECONDARY, false, true)
	gfx_hdr.add_child(_perf_lbl)

	var q_row := HBoxContainer.new()
	q_row.add_theme_constant_override("separation", 5)
	gfx_vb.add_child(q_row)
	for p: Array in [["low", "Thấp"], ["balanced", "Cân bằng"], ["high", "Cao"]]:
		var q_key: String = str(p[0])
		var qbtn := Button.new()
		qbtn.text = str(p[1])
		qbtn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		qbtn.add_theme_font_size_override("font_size", 11)
		qbtn.pressed.connect(func(): state.set_graphics_quality(q_key); audio.play("click", -8.0))
		q_row.add_child(qbtn)
		_q_buttons[q_key] = qbtn

	# Nút Stress Test iGPU
	var stress_row: Dictionary = _make_toggle_row("zap", "#34d399", "Stress Test iGPU", "+28 kệ", func(): state.toggle_stress_test(); audio.play("click", -7.0))
	_stress_btn = stress_row["btn"]
	_stress_val_lbl = stress_row["val"]
	vbox.add_child(_stress_btn)
	_add_divider(vbox)

	# Bảng tóm tắt phím tắt 2 cột
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 3)
	vbox.add_child(grid)
	for t: String in ["WASD / Shift : Đi / Chạy", "E / I : Nhặt / Soi đồ", "Q / LMB : Ném vật thể", "R : Đặt nhẹ / Thả đồ", "1 – 5 : Chọn Hotbar", "Esc : Giải phóng chuột"]:
		grid.add_child(UiTheme.make_label(t, 10, UiTheme.TEXT_SECONDARY, false, false))

	_orbit_tip_lbl = UiTheme.make_label("Giữ Chuột phải: Xoay góc 3/4 quanh nhân vật", 10, UiTheme.AMBER_300, true, false)
	_orbit_tip_lbl.visible = false
	vbox.add_child(_orbit_tip_lbl)


func _make_toggle_row(icon_name: String, icon_hex: String, label_text: String, kbd_text: String, cb: Callable) -> Dictionary:
	var btn := Button.new()
	btn.custom_minimum_size = Vector2(0, 32)
	btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UiTheme.apply_button_style(btn, UiTheme.BG_CARD, 0.90, UiTheme.BORDER_DEFAULT, 0.55, 8, 10, 5, UiTheme.TEXT_PRIMARY)
	btn.pressed.connect(cb)

	var hb := HBoxContainer.new()
	hb.set_anchors_preset(Control.PRESET_FULL_RECT)
	hb.offset_left = 10
	hb.offset_right = -10
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.add_theme_constant_override("separation", 7)
	hb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	btn.add_child(hb)

	var ic := TextureRect.new()
	ic.texture = UiTheme.get_icon(icon_name, icon_hex, 14)
	ic.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	ic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hb.add_child(ic)

	var lbl := UiTheme.make_label(label_text, 12, Color("#d4d4d8"), false, false)
	lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hb.add_child(lbl)

	var kbd := UiTheme.make_kbd_badge(kbd_text, UiTheme.AMBER_300)
	kbd.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	hb.add_child(kbd)

	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	spacer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hb.add_child(spacer)

	var val := UiTheme.make_label("", 11, UiTheme.TEXT_PRIMARY, true, false)
	val.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hb.add_child(val)
	return {"btn": btn, "icon": ic, "val": val}


func _build_crosshair(margin_root: MarginContainer) -> void:
	_crosshair_box = CenterContainer.new()
	_crosshair_box.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_crosshair_box.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_crosshair_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin_root.add_child(_crosshair_box)
	_crosshair_draw = CrosshairPainter.new()
	_crosshair_draw.custom_minimum_size = Vector2(24, 24)
	_crosshair_draw.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_crosshair_box.add_child(_crosshair_draw)

	_lock_pill = PanelContainer.new()
	_lock_pill.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_lock_pill.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	_lock_pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_lock_pill.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.88, UiTheme.BORDER_DEFAULT, 0.8, 16, 14, 6, 1, 0))
	margin_root.add_child(_lock_pill)
	var l_txt := UiTheme.make_label("Click chuột trái vào màn hình để khóa chuột FPS (hoặc [V] sang góc 3/4)", 11, UiTheme.TEXT_PRIMARY, false, false)
	l_txt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l_txt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_lock_pill.add_child(l_txt)


func _build_bottom_bar(margin_root: MarginContainer) -> void:
	var bottom := VBoxContainer.new()
	bottom.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	bottom.size_flags_vertical = Control.SIZE_SHRINK_END
	bottom.alignment = BoxContainer.ALIGNMENT_CENTER
	bottom.add_theme_constant_override("separation", 8)
	bottom.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin_root.add_child(bottom)

	_toast_panel = PanelContainer.new()
	_toast_panel.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_toast_panel.visible = false
	_toast_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_toast_panel.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_CARD, 0.94, UiTheme.AMBER_500, 0.55, 10, 14, 6, 1, 0))
	bottom.add_child(_toast_panel)
	_toast_label = UiTheme.make_label("", 12, UiTheme.AMBER_300, true, false)
	_toast_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_toast_panel.add_child(_toast_label)

	_hint_panel = PanelContainer.new()
	_hint_panel.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_hint_panel.visible = false
	_hint_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hint_panel.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.90, UiTheme.BORDER_DEFAULT, 0.80, 12, 16, 8, 1, 0))
	bottom.add_child(_hint_panel)
	var h_vb := VBoxContainer.new()
	h_vb.add_theme_constant_override("separation", 1)
	h_vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hint_panel.add_child(h_vb)
	_hint_title_lbl = UiTheme.make_label("", 12, UiTheme.TEXT_PRIMARY, true, false)
	_hint_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint_title_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h_vb.add_child(_hint_title_lbl)
	_hint_sub_lbl = UiTheme.make_label("", 11, UiTheme.AMBER_300, false, false)
	_hint_sub_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint_sub_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h_vb.add_child(_hint_sub_lbl)

	# Hotbar 5 ô (72x78 bo góc, chống tràn chữ)
	var hb_panel := PanelContainer.new()
	hb_panel.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	hb_panel.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.86, UiTheme.BORDER_DEFAULT, 0.80, 16, 8, 8, 1, 0))
	bottom.add_child(hb_panel)
	var hbox := HBoxContainer.new()
	hbox.add_theme_constant_override("separation", 8)
	hb_panel.add_child(hbox)

	for i: int in range(5):
		var idx: int = i
		var sbtn := Button.new()
		sbtn.custom_minimum_size = Vector2(72, 78)
		sbtn.pressed.connect(func(): state.select_hotbar_slot(idx); audio.play("click", -10.0))
		hbox.add_child(sbtn)

		var num := UiTheme.make_label(str(i + 1), 10, UiTheme.TEXT_MUTED, false, true)
		num.position = Vector2(7, 4)
		num.mouse_filter = Control.MOUSE_FILTER_IGNORE
		sbtn.add_child(num)

		var center_vb := VBoxContainer.new()
		center_vb.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		center_vb.offset_top = 14
		center_vb.offset_bottom = -5
		center_vb.offset_left = 4
		center_vb.offset_right = -4
		center_vb.alignment = BoxContainer.ALIGNMENT_CENTER
		center_vb.add_theme_constant_override("separation", 3)
		center_vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
		sbtn.add_child(center_vb)

		var ic := TextureRect.new()
		ic.custom_minimum_size = Vector2(30, 30)
		ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		ic.mouse_filter = Control.MOUSE_FILTER_IGNORE
		center_vb.add_child(ic)

		var nm := UiTheme.make_label("", 10, UiTheme.TEXT_SECONDARY, true, false)
		nm.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		nm.clip_text = true
		nm.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		nm.mouse_filter = Control.MOUSE_FILTER_IGNORE
		center_vb.add_child(nm)

		_slot_btns.append(sbtn)
		_slot_icons.append(ic)
		_slot_names.append(nm)
		_slot_nums.append(num)


func _refresh_hud(_arg: Variant = null) -> void:
	var is_fps: bool = (state.camera_mode == "fps")
	_cam_val_lbl.text = "Thứ nhất (FPS)" if is_fps else "3/4 Thấp (~40°)"
	_orbit_tip_lbl.visible = not is_fps
	var is_day: bool = (state.lighting_mode == "overcast_day")
	_light_icon.texture = UiTheme.get_icon("sun" if is_day else "moon", "#7dd3fc" if is_day else "#fbbf24", 14)
	_light_val_lbl.text = "Ban ngày u ám" if is_day else "Đêm + Đèn tuýp"
	_flash_val_lbl.text = "ĐANG BẬT" if state.flashlight_on else "TẮT"
	_flash_val_lbl.add_theme_color_override("font_color", UiTheme.EMERALD_400 if state.flashlight_on else UiTheme.TEXT_MUTED)

	for q_key: String in _q_buttons.keys():
		var btn: Button = _q_buttons[q_key]
		if state.graphics_quality == q_key:
			UiTheme.apply_button_style(btn, UiTheme.EMERALD_400, 0.20, UiTheme.EMERALD_400, 0.80, 6, 6, 4, UiTheme.EMERALD_300)
		else:
			UiTheme.apply_button_style(btn, UiTheme.BG_PANEL, 0.72, UiTheme.BORDER_DEFAULT, 0.55, 6, 6, 4, UiTheme.TEXT_SECONDARY)

	if state.stress_test_enabled:
		UiTheme.apply_button_style(_stress_btn, UiTheme.RED_500, 0.18, UiTheme.RED_400, 0.75, 8, 10, 5, UiTheme.RED_400)
		_stress_val_lbl.text = "ĐANG BẬT"
		_stress_val_lbl.add_theme_color_override("font_color", UiTheme.RED_400)
	else:
		UiTheme.apply_button_style(_stress_btn, UiTheme.BG_CARD, 0.90, UiTheme.BORDER_DEFAULT, 0.55, 8, 10, 5, UiTheme.TEXT_PRIMARY)
		_stress_val_lbl.text = "TẮT"
		_stress_val_lbl.add_theme_color_override("font_color", UiTheme.TEXT_MUTED)
	_refresh_hints()


func _refresh_hotbar() -> void:
	for i: int in range(5):
		var item: Variant = state.hotbar[i]
		var active: bool = (i == state.selected_slot)
		if active:
			UiTheme.apply_button_style(_slot_btns[i], UiTheme.AMBER_500, 0.16, UiTheme.AMBER_400, 0.95, 10, 4, 4, UiTheme.AMBER_300)
			_slot_nums[i].add_theme_color_override("font_color", UiTheme.AMBER_300)
		else:
			UiTheme.apply_button_style(_slot_btns[i], UiTheme.BG_CARD, 0.80, UiTheme.BORDER_DEFAULT, 0.50, 10, 4, 4, UiTheme.TEXT_PRIMARY)
			_slot_nums[i].add_theme_color_override("font_color", UiTheme.TEXT_MUTED)
		if item == null:
			_slot_icons[i].texture = UiTheme.get_icon("package", "#3f3f46", 18)
			_slot_names[i].text = ""
		else:
			var d: Dictionary = item
			_slot_icons[i].texture = UiTheme.get_item_svg_icon(str(d.get("defId", "")), str(d.get("color", "#b55239")), str(d.get("accentColor", "#dfd0b0")), 32)
			_slot_names[i].text = str(d.get("iconLabel", d.get("name", "")))
			_slot_names[i].add_theme_color_override("font_color", UiTheme.AMBER_300 if active else UiTheme.TEXT_PRIMARY)
	_refresh_hints()


func _refresh_hints(_arg: Variant = null) -> void:
	var modal_open: bool = state.is_modal_open()
	var has_held: bool = (state.held_dynamic_id != "")
	var hov: Dictionary = state.hovered_target
	var has_hov: bool = (not hov.is_empty()) and (not modal_open) and (not has_held)
	_crosshair_box.visible = (state.camera_mode == "fps" and not modal_open)
	var hov_flag: int = 1 if has_hov else 0
	if hov_flag != _last_crosshair_hov:
		_last_crosshair_hov = hov_flag
		_crosshair_draw.is_hovered = has_hov
		_crosshair_draw.queue_redraw()
	if modal_open:
		_hint_panel.visible = false
		return
	if has_held:
		_hint_panel.visible = true
		_hint_title_lbl.text = "Đang cầm vật thể vật lý"
		_hint_sub_lbl.text = "[Q / Chuột trái] Ném  •  [R / E] Đặt nhẹ xuống"
	elif has_hov:
		_hint_panel.visible = true
		_hint_title_lbl.text = str(hov.get("label", ""))
		_hint_sub_lbl.text = str(hov.get("actionHint", "")) + "  •  [I] Soi chi tiết"
	else:
		var sel: Variant = state.get_selected_hotbar_item()
		if sel != null:
			var d: Dictionary = sel
			_hint_panel.visible = true
			_hint_title_lbl.text = "Đang chọn: %s" % str(d.get("name", ""))
			_hint_sub_lbl.text = "Ngắm vào Kệ sắt nhấn [E] để đặt lên kệ  •  [R] Thả ra sàn  •  [I] Soi"
		else:
			_hint_panel.visible = false


func _show_toast(message: String) -> void:
	_toast_label.text = message
	_toast_panel.modulate.a = 1.0
	_toast_panel.visible = true
	_toast_timer = 2.4
