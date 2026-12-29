class_name InspectAndRadioModal
extends Control

class RadioScalePainter extends Control:
	var min_freq: float = 88.0
	var max_freq: float = 108.0
	var current_freq: float = 91.2
	var target_freq: float = 94.5

	func _draw() -> void:
		var w: float = size.x
		var h: float = size.y
		var font: Font = UiTheme.font_mono()
		for t_val: float in [88.0, 92.0, 94.5, 98.0, 104.0, 108.0]:
			var ratio: float = clampf((t_val - min_freq) / (max_freq - min_freq), 0.0, 1.0)
			var tx: float = lerpf(16.0, w - 16.0, ratio)
			var is_tgt: bool = is_equal_approx(t_val, target_freq)
			var col: Color = UiTheme.AMBER_400 if is_tgt else UiTheme.TEXT_MUTED
			draw_line(Vector2(tx, 4.0), Vector2(tx, 12.0), col, 1.5 if is_tgt else 1.0)
			draw_string(font, Vector2(tx - 12.0, h - 8.0), "94.5" if is_tgt else str(int(t_val)), HORIZONTAL_ALIGNMENT_LEFT, -1, 10, col)
		var cur_ratio: float = clampf((current_freq - min_freq) / (max_freq - min_freq), 0.0, 1.0)
		var nx: float = lerpf(8.0, w - 8.0, cur_ratio)
		draw_rect(Rect2(nx - 3.0, 0.0, 6.0, h), Color(0.937, 0.267, 0.267, 0.28))
		draw_line(Vector2(nx, 0.0), Vector2(nx, h), UiTheme.RED_500, 2.2)


var state: GameState
var audio: ProceduralAudio
var _inspect_card: PanelContainer
var _insp_preview_icon: TextureRect
var _insp_preview_code: Label
var _insp_batch_badge: Label
var _insp_title: Label
var _insp_desc: Label
var _insp_meta_card: PanelContainer
var _insp_date_lbl: Label
var _insp_seal_lbl: Label
var _insp_notes_box: VBoxContainer
var _insp_warn_card: PanelContainer
var _insp_warn_lbl: Label
var _insp_compare_btn: Button
var _compare_target_id: String = ""

var _radio_card: PanelContainer
var _radio_freq_lbl: Label
var _radio_sig_badge: PanelContainer
var _radio_sig_lbl: Label
var _radio_scale: RadioScalePainter
var _radio_slider: HSlider
var _radio_tx_card: PanelContainer
var _radio_tx_title: Label
var _radio_tx_body: Label
var _radio_locked_prev: bool = false


func setup(game_state: GameState, audio_sys: ProceduralAudio) -> void:
	state = game_state
	audio = audio_sys
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	visible = false
	_build_backdrop()
	_build_inspect_modal()
	_build_radio_modal()
	state.modal_changed.connect(_on_modal_changed)
	state.radio_frequency_changed.connect(_on_radio_freq_changed)


func _make_close_x() -> Button:
	var btn := Button.new()
	btn.custom_minimum_size = Vector2(30, 30)
	btn.icon = UiTheme.get_icon("close", "#a1a1aa", 15)
	btn.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UiTheme.apply_button_style(btn, UiTheme.BG_CARD, 0.9, UiTheme.BORDER_DEFAULT, 0.6, 8, 4, 4, UiTheme.TEXT_SECONDARY)
	btn.pressed.connect(func(): state.close_modal(); audio.play("click", -8.0))
	return btn


func _build_backdrop() -> void:
	var bd := Button.new()
	bd.set_anchors_preset(Control.PRESET_FULL_RECT)
	bd.focus_mode = Control.FOCUS_NONE
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.0, 0.0, 0.0, 0.72)
	for st: String in ["normal", "hover", "pressed", "focus"]:
		bd.add_theme_stylebox_override(st, sb)
	bd.pressed.connect(func(): state.close_modal(); audio.play("click", -8.0))
	add_child(bd)


func _build_inspect_modal() -> void:
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(center)

	_inspect_card = PanelContainer.new()
	_inspect_card.custom_minimum_size = Vector2(720, 410)
	_inspect_card.visible = false
	_inspect_card.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.96, UiTheme.BORDER_DEFAULT, 0.90, 16, 0, 0, 1, 24))
	center.add_child(_inspect_card)

	var hbox := HBoxContainer.new()
	hbox.add_theme_constant_override("separation", 0)
	_inspect_card.add_child(hbox)

	# Cột trái: Khung soi vật phẩm
	var left_p := PanelContainer.new()
	left_p.custom_minimum_size = Vector2(226, 0)
	left_p.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_CARD, 0.92, UiTheme.BORDER_DEFAULT, 0.35, 0, 18, 18, 0, 0))
	hbox.add_child(left_p)
	var l_vb := VBoxContainer.new()
	l_vb.add_theme_constant_override("separation", 12)
	left_p.add_child(l_vb)

	var mode_row := HBoxContainer.new()
	mode_row.add_theme_constant_override("separation", 6)
	l_vb.add_child(mode_row)
	var eye_ic := TextureRect.new()
	eye_ic.texture = UiTheme.get_icon("eye", "#fcd34d", 14)
	eye_ic.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	mode_row.add_child(eye_ic)
	mode_row.add_child(UiTheme.make_label("SOI CẬN CẢNH", 11, UiTheme.AMBER_300, true, false))

	var pf := PanelContainer.new()
	pf.size_flags_vertical = Control.SIZE_EXPAND_FILL
	pf.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.80, UiTheme.BORDER_DEFAULT, 0.50, 12, 12, 12, 1, 0))
	l_vb.add_child(pf)
	var pf_vb := VBoxContainer.new()
	pf_vb.alignment = BoxContainer.ALIGNMENT_CENTER
	pf_vb.add_theme_constant_override("separation", 10)
	pf.add_child(pf_vb)
	_insp_preview_icon = TextureRect.new()
	_insp_preview_icon.custom_minimum_size = Vector2(96, 96)
	_insp_preview_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	pf_vb.add_child(_insp_preview_icon)
	_insp_preview_code = UiTheme.make_label("", 12, UiTheme.AMBER_300, true, true)
	_insp_preview_code.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	pf_vb.add_child(_insp_preview_code)

	var sep := ColorRect.new()
	sep.custom_minimum_size = Vector2(1, 0)
	sep.color = Color(0.247, 0.247, 0.275, 0.65)
	hbox.add_child(sep)

	# Cột phải: Hồ sơ manh mối
	var right_p := PanelContainer.new()
	right_p.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_p.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.4, UiTheme.BORDER_DEFAULT, 0.0, 0, 22, 18, 0, 0))
	hbox.add_child(right_p)
	var r_vb := VBoxContainer.new()
	r_vb.add_theme_constant_override("separation", 9)
	right_p.add_child(r_vb)

	var top := HBoxContainer.new()
	r_vb.add_child(top)
	var badge_box := PanelContainer.new()
	badge_box.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.AMBER_500, 0.16, UiTheme.AMBER_500, 0.35, 6, 8, 3, 1, 0))
	top.add_child(badge_box)
	_insp_batch_badge = UiTheme.make_label("", 10, UiTheme.AMBER_300, true, true)
	badge_box.add_child(_insp_batch_badge)
	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(sp)
	top.add_child(_make_close_x())

	_insp_title = UiTheme.make_label("", 17, UiTheme.TEXT_PRIMARY, true, false)
	_insp_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	r_vb.add_child(_insp_title)
	_insp_desc = UiTheme.make_label("", 12, Color("#d4d4d8"), false, false)
	_insp_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	r_vb.add_child(_insp_desc)

	_insp_meta_card = PanelContainer.new()
	_insp_meta_card.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_CARD, 0.85, UiTheme.BORDER_DEFAULT, 0.55, 10, 12, 9, 1, 0))
	r_vb.add_child(_insp_meta_card)
	var m_vb := VBoxContainer.new()
	m_vb.add_theme_constant_override("separation", 4)
	_insp_meta_card.add_child(m_vb)
	_insp_date_lbl = UiTheme.make_label("", 11, UiTheme.TEXT_PRIMARY, false, false)
	_insp_date_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	m_vb.add_child(_insp_date_lbl)
	_insp_seal_lbl = UiTheme.make_label("", 11, UiTheme.TEXT_PRIMARY, false, false)
	_insp_seal_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	m_vb.add_child(_insp_seal_lbl)

	_insp_notes_box = VBoxContainer.new()
	_insp_notes_box.add_theme_constant_override("separation", 4)
	r_vb.add_child(_insp_notes_box)

	_insp_warn_card = PanelContainer.new()
	_insp_warn_card.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.RED_500, 0.14, UiTheme.RED_400, 0.45, 10, 12, 9, 1, 0))
	r_vb.add_child(_insp_warn_card)
	var w_hb := HBoxContainer.new()
	w_hb.add_theme_constant_override("separation", 8)
	_insp_warn_card.add_child(w_hb)
	var w_ic := TextureRect.new()
	w_ic.texture = UiTheme.get_icon("alert", "#f87171", 16)
	w_ic.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	w_hb.add_child(w_ic)
	_insp_warn_lbl = UiTheme.make_label("", 11, Color("#fecaca"), false, false)
	_insp_warn_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_insp_warn_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	w_hb.add_child(_insp_warn_lbl)

	var bot_sp := Control.new()
	bot_sp.size_flags_vertical = Control.SIZE_EXPAND_FILL
	r_vb.add_child(bot_sp)

	var actions := HBoxContainer.new()
	actions.add_theme_constant_override("separation", 8)
	r_vb.add_child(actions)
	_insp_compare_btn = Button.new()
	_insp_compare_btn.add_theme_font_size_override("font_size", 11)
	UiTheme.apply_button_style(_insp_compare_btn, UiTheme.BG_CARD, 0.9, UiTheme.BORDER_DEFAULT, 0.7, 8, 12, 7, UiTheme.AMBER_300)
	_insp_compare_btn.pressed.connect(func():
		if _compare_target_id != "":
			var found: Dictionary = state.find_clue_or_item_for_inspect(_compare_target_id)
			if not found.is_empty():
				state.open_inspect_modal(found)
				audio.play("click", -7.0)
	)
	actions.add_child(_insp_compare_btn)
	var a_sp := Control.new()
	a_sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	actions.add_child(a_sp)
	var btn_close := Button.new()
	btn_close.text = "Đóng [Esc]"
	btn_close.add_theme_font_size_override("font_size", 12)
	UiTheme.apply_amber_primary_button(btn_close)
	btn_close.pressed.connect(func(): state.close_modal(); audio.play("click", -8.0))
	actions.add_child(btn_close)


func _build_radio_modal() -> void:
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(center)

	_radio_card = PanelContainer.new()
	_radio_card.custom_minimum_size = Vector2(540, 385)
	_radio_card.visible = false
	_radio_card.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.96, UiTheme.BORDER_DEFAULT, 0.90, 16, 22, 20, 1, 24))
	center.add_child(_radio_card)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 13)
	_radio_card.add_child(vb)

	# Header
	var hdr := HBoxContainer.new()
	hdr.add_theme_constant_override("separation", 10)
	vb.add_child(hdr)
	var r_ic_box := PanelContainer.new()
	r_ic_box.custom_minimum_size = Vector2(38, 38)
	r_ic_box.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.AMBER_500, 0.16, UiTheme.AMBER_500, 0.35, 10, 6, 6, 1, 0))
	hdr.add_child(r_ic_box)
	var r_ic := TextureRect.new()
	r_ic.texture = UiTheme.get_icon("radio", "#fbbf24", 18)
	r_ic.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	r_ic_box.add_child(r_ic)

	var t_vb := VBoxContainer.new()
	t_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	t_vb.add_theme_constant_override("separation", 1)
	hdr.add_child(t_vb)
	t_vb.add_child(UiTheme.make_label("Máy Radio Bán Dẫn National • FM", 15, UiTheme.TEXT_PRIMARY, true, false))
	t_vb.add_child(UiTheme.make_label("Kéo thanh trượt rà sóng nội bộ Khu phố 4 (Gợi ý: vùng 94.x MHz)", 11, UiTheme.TEXT_SECONDARY, false, false))
	hdr.add_child(_make_close_x())

	# Màn hình tần số + Thước + Slider
	var dial_card := PanelContainer.new()
	dial_card.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_CARD, 0.92, UiTheme.BORDER_DEFAULT, 0.65, 12, 16, 13, 1, 0))
	vb.add_child(dial_card)
	var d_vb := VBoxContainer.new()
	d_vb.add_theme_constant_override("separation", 10)
	dial_card.add_child(d_vb)

	var freq_row := HBoxContainer.new()
	d_vb.add_child(freq_row)
	_radio_freq_lbl = UiTheme.make_label("91.2 MHz", 26, UiTheme.AMBER_300, true, true)
	_radio_freq_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	freq_row.add_child(_radio_freq_lbl)
	_radio_sig_badge = PanelContainer.new()
	_radio_sig_badge.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	freq_row.add_child(_radio_sig_badge)
	_radio_sig_lbl = UiTheme.make_label("NHIỄU TRẮNG", 10, UiTheme.TEXT_SECONDARY, true, true)
	_radio_sig_badge.add_child(_radio_sig_lbl)

	var scale_frame := PanelContainer.new()
	scale_frame.custom_minimum_size = Vector2(0, 38)
	scale_frame.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_PANEL, 0.95, UiTheme.BORDER_DEFAULT, 0.55, 8, 4, 2, 1, 0))
	d_vb.add_child(scale_frame)
	_radio_scale = RadioScalePainter.new()
	_radio_scale.custom_minimum_size = Vector2(440, 34)
	_radio_scale.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scale_frame.add_child(_radio_scale)

	var tune_row := HBoxContainer.new()
	tune_row.add_theme_constant_override("separation", 8)
	d_vb.add_child(tune_row)
	var btn_m := Button.new()
	btn_m.text = "-0.1"
	btn_m.add_theme_font_size_override("font_size", 11)
	UiTheme.apply_button_style(btn_m, UiTheme.BG_ELEVATED, 0.95, UiTheme.BORDER_DEFAULT, 0.7, 8, 10, 5, UiTheme.TEXT_PRIMARY)
	btn_m.pressed.connect(func(): state.set_radio_frequency(state.radio_frequency - 0.1))
	tune_row.add_child(btn_m)

	_radio_slider = HSlider.new()
	_radio_slider.min_value = 88.0
	_radio_slider.max_value = 108.0
	_radio_slider.step = 0.1
	_radio_slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_radio_slider.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_radio_slider.focus_mode = Control.FOCUS_NONE
	_radio_slider.value_changed.connect(func(v: float): state.set_radio_frequency(v))
	tune_row.add_child(_radio_slider)

	var btn_p := Button.new()
	btn_p.text = "+0.1"
	btn_p.add_theme_font_size_override("font_size", 11)
	UiTheme.apply_button_style(btn_p, UiTheme.BG_ELEVATED, 0.95, UiTheme.BORDER_DEFAULT, 0.7, 8, 10, 5, UiTheme.TEXT_PRIMARY)
	btn_p.pressed.connect(func(): state.set_radio_frequency(state.radio_frequency + 0.1))
	tune_row.add_child(btn_p)

	# Khung bản tin giải mã
	_radio_tx_card = PanelContainer.new()
	_radio_tx_card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(_radio_tx_card)
	var tx_vb := VBoxContainer.new()
	tx_vb.add_theme_constant_override("separation", 6)
	_radio_tx_card.add_child(tx_vb)
	var tx_hdr := HBoxContainer.new()
	tx_hdr.add_theme_constant_override("separation", 6)
	tx_vb.add_child(tx_hdr)
	var vol_ic := TextureRect.new()
	vol_ic.texture = UiTheme.get_icon("volume", "#fbbf24", 15)
	vol_ic.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
	tx_hdr.add_child(vol_ic)
	_radio_tx_title = UiTheme.make_label("", 12, UiTheme.TEXT_PRIMARY, true, false)
	tx_hdr.add_child(_radio_tx_title)
	_radio_tx_body = UiTheme.make_label("", 12, Color("#e4e4e7"), false, false)
	_radio_tx_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	tx_vb.add_child(_radio_tx_body)

	var foot := HBoxContainer.new()
	vb.add_child(foot)
	var btn_jump := Button.new()
	btn_jump.text = "Test nhanh mốc 94.5 MHz"
	btn_jump.add_theme_font_size_override("font_size", 11)
	UiTheme.apply_button_style(btn_jump, UiTheme.BG_CARD, 0.9, UiTheme.BORDER_DEFAULT, 0.7, 8, 12, 7, UiTheme.AMBER_300)
	btn_jump.pressed.connect(func(): state.set_radio_frequency(94.5))
	foot.add_child(btn_jump)
	var f_sp := Control.new()
	f_sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	foot.add_child(f_sp)
	var btn_close := Button.new()
	btn_close.text = "Đóng Radio [Esc]"
	btn_close.add_theme_font_size_override("font_size", 12)
	UiTheme.apply_amber_primary_button(btn_close)
	btn_close.pressed.connect(func(): state.close_modal(); audio.play("click", -8.0))
	foot.add_child(btn_close)


func _populate_inspect() -> void:
	var item: Dictionary = state.inspect_item
	var item_id: String = str(item.get("id", item.get("defId", "")))
	_insp_title.text = str(item.get("name", "Vật Phẩm"))
	_insp_desc.text = str(item.get("description", ""))
	var is_k00: bool = item_id.contains("k00")
	var is_k09: bool = item_id.contains("k09")
	_insp_preview_icon.texture = UiTheme.get_item_svg_icon("water_bottle" if (is_k00 or is_k09) else item_id, str(item.get("color", "#6a959e")), str(item.get("accentColor", "#c95b42")), 72)
	for c: Node in _insp_notes_box.get_children():
		c.queue_free()

	if item.has("clue"):
		var clue: Dictionary = item["clue"]
		_insp_batch_badge.text = str(clue.get("batchCode", ""))
		_insp_preview_code.text = "LÔ K-00" if is_k00 else ("LÔ K-09" if is_k09 else "MANH MỐI")
		_insp_meta_card.visible = true
		_insp_date_lbl.text = "Thời điểm / Nguồn:  %s" % str(clue.get("manufactureDate", ""))
		_insp_seal_lbl.text = "Niêm phong:  %s" % str(clue.get("sealColor", ""))
		var notes: Array = clue.get("observationNotes", [])
		for n_var: Variant in notes:
			var nl: Label = UiTheme.make_label("•  " + str(n_var), 11, Color("#e4e4e7"), false, false)
			nl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			_insp_notes_box.add_child(nl)
		var warn_txt: String = str(clue.get("anomalyWarning", ""))
		_insp_warn_card.visible = (warn_txt != "")
		_insp_warn_lbl.text = warn_txt
	else:
		_insp_batch_badge.text = "HỒ SƠ VẬT PHẨM"
		_insp_preview_code.text = str(item.get("iconLabel", "ITEM"))
		_insp_meta_card.visible = false
		_insp_warn_card.visible = false

	if is_k00:
		_compare_target_id = "clue_bottle_k09"
		_insp_compare_btn.text = "Đối chiếu nhanh Lô K-09 →"
		_insp_compare_btn.visible = true
	elif is_k09:
		_compare_target_id = "clue_bottle_k00"
		_insp_compare_btn.text = "Đối chiếu nhanh Lô K-00 →"
		_insp_compare_btn.visible = true
	else:
		_compare_target_id = ""
		_insp_compare_btn.visible = false


func _populate_radio() -> void:
	_radio_slider.set_value_no_signal(state.radio_frequency)
	_radio_freq_lbl.text = "%.1f MHz" % state.radio_frequency
	_radio_scale.current_freq = state.radio_frequency
	_radio_scale.queue_redraw()
	var cfg: Dictionary = state.db.get("radioConfig", {})
	var target_f: float = float(cfg.get("targetFreq", 94.5))
	var matched: Dictionary = {}
	for st_var: Variant in cfg.get("stations", []):
		var st: Dictionary = st_var
		if absf(state.radio_frequency - float(st.get("frequency", 0.0))) <= float(st.get("tolerance", 0.3)):
			matched = st
			break

	var is_target: bool = (not matched.is_empty()) and (absf(float(matched.get("frequency", 0.0)) - target_f) < 0.05)
	if is_target and not _radio_locked_prev:
		audio.play("radio_lock", -6.0)
	_radio_locked_prev = is_target

	if is_target:
		_radio_sig_badge.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.EMERALD_400, 0.18, UiTheme.EMERALD_400, 0.55, 6, 8, 4, 1, 0))
		_radio_sig_lbl.text = "KHÓA SÓNG MỤC TIÊU (100%)"
		_radio_sig_lbl.add_theme_color_override("font_color", UiTheme.EMERALD_300)
		_radio_tx_card.add_theme_stylebox_override("panel", UiTheme.make_box(Color("#064e3b"), 0.35, UiTheme.EMERALD_400, 0.55, 12, 14, 12, 1, 0))
	elif not matched.is_empty():
		_radio_sig_badge.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.AMBER_500, 0.18, UiTheme.AMBER_400, 0.50, 6, 8, 4, 1, 0))
		_radio_sig_lbl.text = "BẮT ĐƯỢC SÓNG (82%)"
		_radio_sig_lbl.add_theme_color_override("font_color", UiTheme.AMBER_300)
		_radio_tx_card.add_theme_stylebox_override("panel", UiTheme.make_box(Color("#451a03"), 0.30, UiTheme.AMBER_500, 0.45, 12, 14, 12, 1, 0))
	else:
		_radio_sig_badge.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_ELEVATED, 0.9, UiTheme.BORDER_DEFAULT, 0.5, 6, 8, 4, 1, 0))
		_radio_sig_lbl.text = "NHIỄU TRẮNG FM"
		_radio_sig_lbl.add_theme_color_override("font_color", UiTheme.TEXT_SECONDARY)
		_radio_tx_card.add_theme_stylebox_override("panel", UiTheme.make_box(UiTheme.BG_CARD, 0.65, UiTheme.BORDER_DEFAULT, 0.55, 12, 14, 12, 1, 0))

	_radio_tx_title.text = "Đang thu tiếng sôi nhiễu tĩnh điện FM..." if matched.is_empty() else str(matched.get("title", ""))
	_radio_tx_body.text = "« ...xè... xè... [Không có sóng phát thanh ở tần số này. Hãy kéo chậm thanh trượt qua vùng 90.0 – 95.0 MHz]... »" if matched.is_empty() else str(matched.get("transcript", ""))


func _on_modal_changed(modal_type: String) -> void:
	var show_insp: bool = (modal_type == "inspect")
	var show_rad: bool = (modal_type == "radio")
	visible = (show_insp or show_rad)
	_inspect_card.visible = show_insp
	_radio_card.visible = show_rad
	if show_insp:
		_populate_inspect()
	elif show_rad:
		_populate_radio()


func _on_radio_freq_changed(_freq: float) -> void:
	if _radio_card.visible:
		_populate_radio()
