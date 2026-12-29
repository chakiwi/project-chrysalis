class_name UiTheme
extends RefCounted

# Bảng màu chuẩn Tailwind Dark Zinc + Amber Glassmorphism
const BG_PANEL := Color("#09090b")
const BG_CARD := Color("#18181b")
const BG_ELEVATED := Color("#27272a")
const BORDER_DEFAULT := Color("#3f3f46")
const BORDER_HOVER := Color("#71717a")
const AMBER_400 := Color("#fbbf24")
const AMBER_300 := Color("#fcd34d")
const AMBER_500 := Color("#f59e0b")
const EMERALD_400 := Color("#34d399")
const EMERALD_300 := Color("#6ee7b7")
const RED_400 := Color("#f87171")
const RED_500 := Color("#ef4444")
const SKY_300 := Color("#7dd3fc")
const TEXT_PRIMARY := Color("#f4f4f5")
const TEXT_SECONDARY := Color("#a1a1aa")
const TEXT_MUTED := Color("#71717a")

static var _font_regular: SystemFont
static var _font_bold: SystemFont
static var _font_mono: SystemFont
static var _icon_cache: Dictionary = {}
static var _box_cache: Dictionary = {}
static var _empty_box: StyleBoxEmpty


static func font_regular() -> Font:
	if _font_regular == null:
		_font_regular = SystemFont.new()
		_font_regular.font_names = PackedStringArray(["Segoe UI", "Inter", "Arial"])
		_font_regular.font_weight = 400
		_font_regular.antialiasing = TextServer.FONT_ANTIALIASING_GRAY
		_font_regular.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_AUTO
	return _font_regular


static func font_bold() -> Font:
	if _font_bold == null:
		_font_bold = SystemFont.new()
		_font_bold.font_names = PackedStringArray(["Segoe UI", "Inter", "Arial"])
		_font_bold.font_weight = 700
		_font_bold.antialiasing = TextServer.FONT_ANTIALIASING_GRAY
		_font_bold.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_AUTO
	return _font_bold


static func font_mono() -> Font:
	if _font_mono == null:
		_font_mono = SystemFont.new()
		_font_mono.font_names = PackedStringArray(["Cascadia Mono", "Consolas", "Courier New"])
		_font_mono.font_weight = 600
		_font_mono.antialiasing = TextServer.FONT_ANTIALIASING_GRAY
	return _font_mono


static func make_box(
	bg_color: Color,
	bg_alpha: float = 0.84,
	border_color: Color = BORDER_DEFAULT,
	border_alpha: float = 0.75,
	radius: int = 12,
	pad_x: int = 12,
	pad_y: int = 10,
	border_w: int = 1,
	shadow_px: int = 0
) -> StyleBoxFlat:
	var key: String = "%d_%d_%d_%d_%d_%d_%d_%d_%d_%d" % [
		bg_color.to_rgba32(), int(bg_alpha * 100.0), border_color.to_rgba32(),
		int(border_alpha * 100.0), radius, pad_x, pad_y, border_w, shadow_px, 1
	]
	if _box_cache.has(key):
		return _box_cache[key]

	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(bg_color.r, bg_color.g, bg_color.b, bg_alpha)
	sb.border_color = Color(border_color.r, border_color.g, border_color.b, border_alpha)
	sb.set_border_width_all(border_w)
	sb.set_corner_radius_all(radius)
	sb.content_margin_left = float(pad_x)
	sb.content_margin_right = float(pad_x)
	sb.content_margin_top = float(pad_y)
	sb.content_margin_bottom = float(pad_y)
	sb.anti_aliasing = true
	sb.anti_aliasing_size = 1.0
	if shadow_px > 0:
		sb.shadow_color = Color(0.0, 0.0, 0.0, 0.36)
		sb.shadow_size = mini(shadow_px, 8)
		sb.shadow_offset = Vector2(0.0, 3.0)
	_box_cache[key] = sb
	return sb


static func apply_button_style(
	btn: Button,
	bg_normal: Color = BG_CARD,
	bg_alpha: float = 0.90,
	border_normal: Color = BORDER_DEFAULT,
	border_alpha: float = 0.65,
	radius: int = 8,
	pad_x: int = 10,
	pad_y: int = 6,
	text_color: Color = TEXT_PRIMARY
) -> void:
	btn.focus_mode = Control.FOCUS_NONE
	btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

	var sb_norm: StyleBoxFlat = make_box(bg_normal, bg_alpha, border_normal, border_alpha, radius, pad_x, pad_y, 1, 0)
	var sb_hov: StyleBoxFlat = make_box(bg_normal.lightened(0.08), minf(1.0, bg_alpha + 0.06), BORDER_HOVER, 0.9, radius, pad_x, pad_y, 1, 0)
	var sb_prs: StyleBoxFlat = make_box(bg_normal.darkened(0.08), 0.96, AMBER_400, 0.9, radius, pad_x, pad_y, 1, 0)
	var sb_dis: StyleBoxFlat = make_box(BG_CARD, 0.45, BORDER_DEFAULT, 0.35, radius, pad_x, pad_y, 1, 0)
	if _empty_box == null:
		_empty_box = StyleBoxEmpty.new()

	btn.add_theme_stylebox_override("normal", sb_norm)
	btn.add_theme_stylebox_override("hover", sb_hov)
	btn.add_theme_stylebox_override("pressed", sb_prs)
	btn.add_theme_stylebox_override("disabled", sb_dis)
	btn.add_theme_stylebox_override("focus", _empty_box)

	btn.add_theme_color_override("font_color", text_color)
	btn.add_theme_color_override("font_hover_color", text_color)
	btn.add_theme_color_override("font_pressed_color", text_color)
	btn.add_theme_color_override("font_disabled_color", TEXT_MUTED)
	btn.add_theme_font_override("font", font_bold())


static func apply_amber_primary_button(btn: Button) -> void:
	apply_button_style(btn, AMBER_500, 1.0, AMBER_400, 1.0, 8, 14, 7, BG_PANEL)
	var sb_hov := make_box(AMBER_400, 1.0, AMBER_300, 1.0, 8, 14, 7, 1, 0)
	btn.add_theme_stylebox_override("hover", sb_hov)
	btn.add_theme_color_override("font_hover_color", BG_PANEL)


static func make_label(
	text: String,
	size: int = 12,
	color: Color = TEXT_PRIMARY,
	is_bold: bool = false,
	is_mono: bool = false
) -> Label:
	var lbl := Label.new()
	lbl.text = text
	lbl.add_theme_font_size_override("font_size", size)
	lbl.add_theme_color_override("font_color", color)
	if is_mono:
		lbl.add_theme_font_override("font", font_mono())
	elif is_bold:
		lbl.add_theme_font_override("font", font_bold())
	else:
		lbl.add_theme_font_override("font", font_regular())
	return lbl


static func make_kbd_badge(key_text: String, text_color: Color = AMBER_300) -> PanelContainer:
	var pc := PanelContainer.new()
	pc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pc.add_theme_stylebox_override("panel", make_box(BG_ELEVATED, 0.95, BORDER_DEFAULT, 0.6, 5, 5, 1, 1, 0))
	var lbl := make_label(key_text, 10, text_color, false, true)
	lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pc.add_child(lbl)
	return pc


static func make_svg_icon(svg_body: String, color_hex: String = "#f4f4f5", size: int = 16) -> ImageTexture:
	var key := "%s_%s_%d" % [svg_body, color_hex, size]
	if _icon_cache.has(key):
		return _icon_cache[key]

	var svg_str := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 24 24" fill="none" stroke="%s" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">%s</svg>' % [
		size, size, color_hex, svg_body
	]
	var img := Image.new()
	var err := img.load_svg_from_string(svg_str, 2.0)
	if err != OK:
		img = Image.create_empty(size, size, false, Image.FORMAT_RGBA8)
	var tex := ImageTexture.create_from_image(img)
	_icon_cache[key] = tex
	return tex


static func get_icon(icon_name: String, color_hex: String = "#f4f4f5", size: int = 16) -> ImageTexture:
	var body: String = ""
	match icon_name:
		"camera":
			body = '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>'
		"sun":
			body = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'
		"moon":
			body = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'
		"flashlight":
			body = '<path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z"/><line x1="6" y1="6" x2="18" y2="6"/><line x1="12" y1="12" x2="12" y2="12.01"/>'
		"gauge":
			body = '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>'
		"package":
			body = '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>'
		"radio":
			body = '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>'
		"eye":
			body = '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>'
		"close":
			body = '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
		"zap":
			body = '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'
		"alert":
			body = '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
		"volume":
			body = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'
		_:
			body = '<circle cx="12" cy="12" r="8"/>'
	return make_svg_icon(body, color_hex, size)


static func get_item_svg_icon(def_id: String, main_hex: String, accent_hex: String, size: int = 32) -> ImageTexture:
	var key := "item_%s_%s_%s_%d" % [def_id, main_hex, accent_hex, size]
	if _icon_cache.has(key):
		return _icon_cache[key]

	var svg_str: String
	if def_id.contains("water") or def_id.contains("bottle") or def_id.contains("alcohol") or def_id.contains("vial") or def_id.contains("electrolyte"):
		svg_str = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 36 36">' % [size, size] \
			+ '<rect x="14" y="3" width="8" height="4" rx="1.5" fill="%s"/>' % accent_hex \
			+ '<path d="M15 7h6l2.5 5v18a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3V12L15 7z" fill="%s" stroke="#ffffff55" stroke-width="1"/>' % main_hex \
			+ '<rect x="12.5" y="16" width="11" height="8" fill="#efe7d6"/>' \
			+ '<rect x="12.5" y="16" width="11" height="2" fill="%s"/>' % accent_hex \
			+ '<rect x="12.5" y="22" width="11" height="2" fill="%s"/></svg>' % accent_hex
	elif def_id.contains("tape") or def_id.contains("wire"):
		svg_str = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 36 36">' % [size, size] \
			+ '<circle cx="18" cy="18" r="12" fill="%s" stroke="#ffffff44" stroke-width="1.2"/>' % main_hex \
			+ '<circle cx="18" cy="18" r="6" fill="#18181b" stroke="%s" stroke-width="2.4"/></svg>' % accent_hex
	elif def_id.contains("note") or def_id.contains("ledger") or def_id.contains("log"):
		svg_str = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 36 36">' % [size, size] \
			+ '<path d="M9 5h14l5 5v21H9V5z" fill="%s" stroke="#00000044" stroke-width="1"/>' % main_hex \
			+ '<path d="M12 14h12M12 18h12M12 22h8" stroke="#524b3e" stroke-width="1.5" stroke-linecap="round"/>' \
			+ '<circle cx="23" cy="25" r="2.8" fill="%s"/></svg>' % accent_hex
	elif def_id.contains("hammer") or def_id.contains("crowbar") or def_id.contains("hacksaw") or def_id.contains("plank") or def_id.contains("flashlight"):
		svg_str = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 36 36">' % [size, size] \
			+ '<path d="M9 27L23 11" stroke="%s" stroke-width="4.2" stroke-linecap="round"/>' % main_hex \
			+ '<rect x="19" y="7" width="10" height="6" rx="1.5" fill="%s"/></svg>' % accent_hex
	elif def_id.contains("noodle") or def_id.contains("biscuit") or def_id.contains("battery") or def_id.contains("nail") or def_id.contains("box") or def_id.contains("blister"):
		svg_str = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 36 36">' % [size, size] \
			+ '<rect x="6" y="8" width="24" height="20" rx="3" fill="%s" stroke="#ffffff44" stroke-width="1"/>' % main_hex \
			+ '<rect x="6" y="13" width="24" height="6" fill="%s"/></svg>' % accent_hex
	else:
		svg_str = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 36 36">' % [size, size] \
			+ '<rect x="9.5" y="8" width="17" height="19" rx="2" fill="%s" stroke="#ffffff44" stroke-width="1"/>' % main_hex \
			+ '<rect x="9.5" y="13" width="17" height="9" fill="%s"/>' % accent_hex \
			+ '<ellipse cx="18" cy="8" rx="8.5" ry="2.4" fill="#cbd5e1" stroke="#64748b" stroke-width="0.8"/>' \
			+ '<ellipse cx="18" cy="27" rx="8.5" ry="2.2" fill="#94a3b8"/></svg>'

	var img := Image.new()
	var err := img.load_svg_from_string(svg_str, 2.0)
	if err != OK:
		img = Image.create_empty(size, size, false, Image.FORMAT_RGBA8)
	var tex := ImageTexture.create_from_image(img)
	_icon_cache[key] = tex
	return tex


static func prewarm_all(game_state: GameState) -> void:
	# Pre-cache font & StyleBoxFlat hay dùng (Toast, Hotbar active/idle, Badges)
	font_regular()
	font_bold()
	font_mono()
	make_box(BG_CARD, 0.94, AMBER_500, 0.55, 10, 14, 6, 1, 0)
	make_box(AMBER_500, 0.16, AMBER_400, 0.95, 10, 4, 4, 1, 0)
	make_box(BG_CARD, 0.80, BORDER_DEFAULT, 0.50, 10, 4, 4, 1, 0)
	make_box(EMERALD_400, 0.16, EMERALD_400, 0.38, 6, 8, 3, 1, 0)
	make_box(AMBER_400, 0.16, AMBER_400, 0.38, 6, 8, 3, 1, 0)

	# Pre-cache toàn bộ SVG icon vật phẩm từ storableItems, cluesAndDevices và rương
	var storables: Array = game_state.db.get("storableItems", [])
	for it_var: Variant in storables:
		var it: Dictionary = it_var
		get_item_svg_icon(str(it.get("id", "")), str(it.get("color", "#b55239")), str(it.get("accentColor", "#dfd0b0")), 32)
		get_item_svg_icon(str(it.get("id", "")), str(it.get("color", "#b55239")), str(it.get("accentColor", "#dfd0b0")), 28)

	var clues: Array = game_state.db.get("cluesAndDevices", [])
	for cl_var: Variant in clues:
		var cl: Dictionary = cl_var
		var cid: String = str(cl.get("id", ""))
		var icon_id: String = "water_bottle" if (cid.contains("k00") or cid.contains("k09")) else cid
		get_item_svg_icon(icon_id, str(cl.get("color", "#6a959e")), str(cl.get("accentColor", "#c95b42")), 72)

	for chest_id: String in game_state.chests.keys():
		var chest: Dictionary = game_state.chests[chest_id]
		var c_items: Array = chest.get("items", [])
		for ci_var: Variant in c_items:
			var ci: Dictionary = ci_var
			get_item_svg_icon(str(ci.get("defId", "")), str(ci.get("color", "#b55239")), str(ci.get("accentColor", "#dfd0b0")), 32)
			get_item_svg_icon(str(ci.get("defId", "")), str(ci.get("color", "#b55239")), str(ci.get("accentColor", "#dfd0b0")), 28)

	for cat_id: String in game_state.catalog.keys():
		var cdef: Dictionary = game_state.catalog[cat_id]
		get_item_svg_icon(cat_id, str(cdef.get("color", "#b55239")), str(cdef.get("accentColor", "#dfd0b0")), 32)
