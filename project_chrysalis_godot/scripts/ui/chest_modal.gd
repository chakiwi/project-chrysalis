class_name ChestModal
extends Control

var state: GameState
var audio: ProceduralAudio

var _title_lbl: Label
var _count_lbl: Label
var _chest_sub_lbl: Label
var _bag_sub_lbl: Label
var _chest_grid: GridContainer
var _bag_grid: GridContainer
var _chest_empty_lbl: Label
var _bag_empty_lbl: Label


func setup(game_state: GameState, audio_sys: ProceduralAudio) -> void:
	state = game_state
	audio = audio_sys
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	visible = false

	_build_ui()

	state.modal_changed.connect(_on_modal_changed)
	state.chests_changed.connect(_on_chests_changed)
	state.hotbar_changed.connect(_refresh_if_open)


func _build_ui() -> void:
	# Nền phủ mờ tối toàn màn hình (click ngoài để đóng)
	var backdrop := Button.new()
	backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	backdrop.focus_mode = Control.FOCUS_NONE
	var bd_sb := StyleBoxFlat.new()
	bd_sb.bg_color = Color(0.0, 0.0, 0.0, 0.72)
	for st: String in ["normal", "hover", "pressed", "focus"]:
		backdrop.add_theme_stylebox_override(st, bd_sb)
	backdrop.pressed.connect(func():
		state.close_modal()
		audio.play("chest", -7.0)
	)
	add_child(backdrop)

	# Khung Modal bo góc 16px căn giữa
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(center)

	var modal := PanelContainer.new()
	modal.custom_minimum_size = Vector2(780, 440)
	modal.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.96, UiTheme.BORDER_DEFAULT, 0.90, 16, 0, 0, 1, 24))
	center.add_child(modal)

	var root_vb := VBoxContainer.new()
	root_vb.add_theme_constant_override("separation", 0)
	modal.add_child(root_vb)

	# Header
	var header_panel := PanelContainer.new()
	header_panel.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_CARD, 0.92, UiTheme.BORDER_DEFAULT, 0.4, 0, 18, 12, 0, 0))
	root_vb.add_child(header_panel)

	var hdr := HBoxContainer.new()
	hdr.add_theme_constant_override("separation", 10)
	header_panel.add_child(hdr)

	var ic_box := PanelContainer.new()
	ic_box.custom_minimum_size = Vector2(36, 36)
	ic_box.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.AMBER_500, 0.14, UiTheme.AMBER_500, 0.35, 8, 6, 6, 1, 0))
	hdr.add_child(ic_box)
	var ic := TextureRect.new()
	ic.texture = UiTheme.get_icon("package", "#fbbf24", 18)
	ic.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	ic_box.add_child(ic)

	var title_vb := VBoxContainer.new()
	title_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_vb.add_theme_constant_override("separation", 1)
	hdr.add_child(title_vb)
	_title_lbl = UiTheme.make_label("Rương Chứa Đồ Tiếp Tế", 15, UiTheme.TEXT_PRIMARY, true, false)
	title_vb.add_child(_title_lbl)
	_count_lbl = UiTheme.make_label("0/12 ô", 11, UiTheme.TEXT_SECONDARY, false, true)
	title_vb.add_child(_count_lbl)

	var close_btn := Button.new()
	close_btn.custom_minimum_size = Vector2(32, 32)
	close_btn.icon = UiTheme.get_icon("close", "#a1a1aa", 16)
	close_btn.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UiTheme.apply_button_style(close_btn, UiTheme.BG_CARD, 0.95, UiTheme.BORDER_DEFAULT, 0.65, 8, 6, 6, UiTheme.TEXT_SECONDARY)
	close_btn.pressed.connect(func():
		state.close_modal()
		audio.play("chest", -7.0)
	)
	hdr.add_child(close_btn)

	# 2 Cột song song
	var cols := HBoxContainer.new()
	cols.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cols.add_theme_constant_override("separation", 0)
	root_vb.add_child(cols)

	# Cột trái: Kho Rương (4 cột)
	var left_panel := PanelContainer.new()
	left_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_panel.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_CARD, 0.45, UiTheme.BORDER_DEFAULT, 0.35, 0, 16, 14, 0, 0))
	cols.add_child(left_panel)

	var left_vb := VBoxContainer.new()
	left_vb.add_theme_constant_override("separation", 10)
	left_panel.add_child(left_vb)

	var l_hdr := HBoxContainer.new()
	left_vb.add_child(l_hdr)
	var l_t := UiTheme.make_label("RƯƠNG CHỨA ĐỒ", 11, Color("#d4d4d8"), true, false)
	l_t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	l_hdr.add_child(l_t)
	_chest_sub_lbl = UiTheme.make_label("0/12", 11, UiTheme.TEXT_MUTED, false, true)
	l_hdr.add_child(_chest_sub_lbl)

	_chest_grid = GridContainer.new()
	_chest_grid.columns = 4
	_chest_grid.add_theme_constant_override("h_separation", 8)
	_chest_grid.add_theme_constant_override("v_separation", 8)
	left_vb.add_child(_chest_grid)

	_chest_empty_lbl = UiTheme.make_label("Rương đang trống", 12, UiTheme.TEXT_MUTED, false, false)
	_chest_empty_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_chest_empty_lbl.visible = false
	left_vb.add_child(_chest_empty_lbl)

	# Vách ngăn giữa 2 cột
	var vsep := ColorRect.new()
	vsep.custom_minimum_size = Vector2(1, 0)
	vsep.color = Color(0.247, 0.247, 0.275, 0.65)
	cols.add_child(vsep)

	# Cột phải: Hành trang (5 cột)
	var right_panel := PanelContainer.new()
	right_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_panel.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.35, UiTheme.BORDER_DEFAULT, 0.0, 0, 16, 14, 0, 0))
	cols.add_child(right_panel)

	var right_vb := VBoxContainer.new()
	right_vb.add_theme_constant_override("separation", 10)
	right_panel.add_child(right_vb)

	var r_hdr := HBoxContainer.new()
	right_vb.add_child(r_hdr)
	var r_t := UiTheme.make_label("HÀNH TRANG (HOTBAR)", 11, Color("#d4d4d8"), true, false)
	r_t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	r_hdr.add_child(r_t)
	_bag_sub_lbl = UiTheme.make_label("0/5", 11, UiTheme.TEXT_MUTED, false, true)
	r_hdr.add_child(_bag_sub_lbl)

	_bag_grid = GridContainer.new()
	_bag_grid.columns = 5
	_bag_grid.add_theme_constant_override("h_separation", 8)
	_bag_grid.add_theme_constant_override("v_separation", 8)
	right_vb.add_child(_bag_grid)

	_bag_empty_lbl = UiTheme.make_label("Túi đồ đang trống", 12, UiTheme.TEXT_MUTED, false, false)
	_bag_empty_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_bag_empty_lbl.visible = false
	right_vb.add_child(_bag_empty_lbl)

	# Footer hướng dẫn
	var foot_panel := PanelContainer.new()
	foot_panel.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_CARD, 0.72, UiTheme.BORDER_DEFAULT, 0.35, 0, 18, 9, 0, 0))
	root_vb.add_child(foot_panel)

	var foot := HBoxContainer.new()
	foot.add_theme_constant_override("separation", 6)
	foot_panel.add_child(foot)
	foot.add_child(UiTheme.make_kbd_badge("Click", UiTheme.AMBER_300))
	foot.add_child(UiTheme.make_label("chuyển đồ qua lại", 11, UiTheme.TEXT_SECONDARY, false, false))
	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(sp)
	foot.add_child(UiTheme.make_kbd_badge("Esc / E", UiTheme.TEXT_PRIMARY))
	foot.add_child(UiTheme.make_label("để đóng", 11, UiTheme.TEXT_SECONDARY, false, false))


func _make_slot_card(item: Variant, index: int, is_chest: bool, chest_id: String) -> Button:
	var btn := Button.new()
	btn.custom_minimum_size = Vector2(82 if is_chest else 68, 92)
	var is_sel_hotbar: bool = (not is_chest and index == state.selected_slot and item != null)

	if item == null:
		btn.disabled = true
		UiTheme.apply_button_style(btn, UiTheme.BG_CARD, 0.50, UiTheme.BORDER_DEFAULT, 0.35, 10, 4, 4, UiTheme.TEXT_MUTED)
		var emp := UiTheme.make_label("Trống", 10, UiTheme.TEXT_MUTED, false, false)
		emp.set_anchors_preset(Control.PRESET_CENTER)
		emp.offset_left = -24
		emp.offset_right = 24
		emp.offset_top = -8
		emp.offset_bottom = 8
		emp.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		emp.mouse_filter = Control.MOUSE_FILTER_IGNORE
		btn.add_child(emp)
		return btn

	var d: Dictionary = item
	if is_sel_hotbar:
		UiTheme.apply_button_style(btn, UiTheme.AMBER_500, 0.14, UiTheme.AMBER_400, 0.90, 10, 4, 4, UiTheme.AMBER_300)
	else:
		UiTheme.apply_button_style(btn, UiTheme.BG_ELEVATED, 0.72, UiTheme.BORDER_DEFAULT, 0.75, 10, 4, 4, UiTheme.TEXT_PRIMARY)

	var idx: int = index
	btn.pressed.connect(func():
		if is_chest:
			if state.transfer_chest_to_hotbar(chest_id, idx):
				audio.play("pickup", -7.0)
		else:
			if state.transfer_hotbar_to_chest(chest_id, idx):
				audio.play("drop", -7.0)
	)

	var vb := VBoxContainer.new()
	vb.set_anchors_preset(Control.PRESET_FULL_RECT)
	vb.offset_left = 4
	vb.offset_right = -4
	vb.offset_top = 6
	vb.offset_bottom = -4
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 4)
	vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	btn.add_child(vb)

	var swatch_panel := PanelContainer.new()
	swatch_panel.custom_minimum_size = Vector2(36, 36)
	swatch_panel.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	swatch_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var c_col := Color(str(d.get("color", "#b55239")))
	swatch_panel.add_theme_stylebox_override("panel", UiTheme.make_box(c_col, 0.25, Color.WHITE, 0.16, 8, 2, 2, 1, 0))
	vb.add_child(swatch_panel)

	var ic := TextureRect.new()
	ic.texture = UiTheme.get_item_svg_icon(str(d.get("defId", "")), str(d.get("color", "#b55239")), str(d.get("accentColor", "#dfd0b0")), 28)
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	swatch_panel.add_child(ic)

	var nm := UiTheme.make_label(str(d.get("name", "")), 10, UiTheme.AMBER_300 if is_sel_hotbar else UiTheme.TEXT_PRIMARY, false, false)
	nm.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	nm.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	nm.max_lines_visible = 2
	nm.clip_text = true
	nm.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vb.add_child(nm)

	return btn


func _populate() -> void:
	for c: Node in _chest_grid.get_children():
		c.queue_free()
	for c: Node in _bag_grid.get_children():
		c.queue_free()

	var cid: String = state.active_chest_id
	var chest: Dictionary = state.chests.get(cid, {})
	var items: Array = chest.get("items", [])
	var max_slots: int = int(chest.get("maxSlots", 12))

	_title_lbl.text = str(chest.get("title", "Rương Chứa Đồ Tiếp Tế"))
	_count_lbl.text = "%d/%d ô" % [items.size(), max_slots]
	_chest_sub_lbl.text = "%d/%d" % [items.size(), max_slots]

	for i: int in range(max_slots):
		var it: Variant = items[i] if i < items.size() else null
		_chest_grid.add_child(_make_slot_card(it, i, true, cid))
	_chest_empty_lbl.visible = items.is_empty()

	var bag_count: int = 0
	for i: int in range(state.hotbar.size()):
		var h_it: Variant = state.hotbar[i]
		if h_it != null:
			bag_count += 1
		_bag_grid.add_child(_make_slot_card(h_it, i, false, cid))
	_bag_sub_lbl.text = "%d/5" % bag_count
	_bag_empty_lbl.visible = (bag_count == 0)


func _on_modal_changed(modal_type: String) -> void:
	visible = (modal_type == "chest")
	if visible:
		_populate()


func _on_chests_changed(_chest_id: String) -> void:
	_refresh_if_open()


func _refresh_if_open() -> void:
	if visible:
		_populate()
