class_name ProceduralTextures
extends RefCounted

static var _cache: Dictionary = {}

# Font bitmap 5x7 tối giản để vẽ nhãn chai LÔ K-00 / LÔ K-09 trực tiếp trên Image
const _FONT_5X7: Dictionary = {
	"L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
	"O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
	"K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
	"-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
	"0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
	"9": ["01110", "10001", "10001", "01111", "00001", "10001", "01110"],
	" ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
}


static func get_surface_texture(kind: String) -> ImageTexture:
	var key := "surf_" + kind
	if _cache.has(key):
		return _cache[key]
	var tex: ImageTexture
	match kind:
		"concrete":
			tex = _make_concrete_albedo()
		"concrete_normal":
			tex = _make_concrete_normal()
		"wood":
			tex = _make_wood_texture()
		"metal":
			tex = _make_metal_texture()
		"cardboard":
			tex = _make_cardboard_texture()
		"plastic_matte":
			tex = _make_plastic_texture()
		_:
			tex = _make_plastic_texture()
	_cache[key] = tex
	return tex


static func get_bottle_label_texture(code: String, accent_hex: String) -> ImageTexture:
	var key := "label_%s_%s" % [code, accent_hex]
	if _cache.has(key):
		return _cache[key]
	var w := 256
	var h := 128
	var img := Image.create_empty(w, h, false, Image.FORMAT_RGBA8)
	var paper := Color("#ebe3cf")
	var accent := Color(accent_hex)
	var ink := Color("#1f2328")
	var sub_ink := Color("#5c636b")

	img.fill(paper)

	# Dải màu accent trên & dưới nhãn
	for y in range(0, 20):
		for x in range(w):
			img.set_pixel(x, y, accent)
	for y in range(h - 14, h):
		for x in range(w):
			img.set_pixel(x, y, accent)

	# Vẽ khung viền mờ
	for x in range(12, w - 12):
		img.set_pixel(x, 26, sub_ink)
		img.set_pixel(x, h - 22, sub_ink)

	# Vẽ chữ LÔ K-00 hoặc LÔ K-09 lặp ở 2 mặt (trước & sau chai)
	var clean_code := code.replace("Ô", "O")
	_draw_bitmap_text(img, clean_code, 28, 42, 4, ink)
	# Dấu mũ chữ Ô
	_draw_rect(img, 54, 34, 12, 3, ink)

	# Vẽ mã vạch giả ở nửa dưới bên phải
	var bx := 168
	for i in range(18):
		var bar_w := 2 if (i % 3 == 0) else 1
		if i % 2 == 0:
			_draw_rect(img, bx, 78, bar_w, 22, ink)
		bx += 4

	# Dòng mô tả kẻ vạch mờ bên trái
	_draw_rect(img, 28, 82, 118, 4, sub_ink)
	_draw_rect(img, 28, 92, 92, 3, sub_ink)

	img.generate_mipmaps()
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex


static func _make_concrete_albedo() -> ImageTexture:
	var size := 256
	var img := Image.create_empty(size, size, false, Image.FORMAT_RGB8)
	var noise := FastNoiseLite.new()
	noise.seed = 101
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX
	noise.frequency = 0.045
	noise.fractal_octaves = 3

	var base := Color("#585d63")
	for y in range(size):
		for x in range(size):
			var n := noise.get_noise_2d(float(x), float(y)) * 0.075
			var c := Color(
				clampf(base.r + n, 0.0, 1.0),
				clampf(base.g + n, 0.0, 1.0),
				clampf(base.b + n, 0.0, 1.0)
			)
			# Ron gạch bê tông chia ô
			if x < 3 or y < 3 or x >= size - 2 or y >= size - 2:
				c = c.darkened(0.28)
			elif x == 3 or y == 3:
				c = c.lightened(0.06)
			img.set_pixel(x, y, c)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


static func _make_concrete_normal() -> ImageTexture:
	var size := 256
	var height_img := Image.create_empty(size, size, false, Image.FORMAT_RGB8)
	var noise := FastNoiseLite.new()
	noise.seed = 202
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX
	noise.frequency = 0.07
	noise.fractal_octaves = 3

	for y in range(size):
		for x in range(size):
			var h := 0.5 + noise.get_noise_2d(float(x), float(y)) * 0.25
			if x < 3 or y < 3 or x >= size - 2 or y >= size - 2:
				h = 0.15
			height_img.set_pixel(x, y, Color(h, h, h))

	height_img.bump_map_to_normal_map(2.2)
	height_img.generate_mipmaps()
	return ImageTexture.create_from_image(height_img)


static func _make_wood_texture() -> ImageTexture:
	var size := 128
	var img := Image.create_empty(size, size, false, Image.FORMAT_RGB8)
	var noise := FastNoiseLite.new()
	noise.seed = 303
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX
	noise.frequency = 0.06

	for y in range(size):
		for x in range(size):
			var grain := noise.get_noise_2d(float(x) * 0.25, float(y) * 1.8)
			var ring := sin(float(y) * 0.35 + grain * 4.5) * 0.06
			var v := clampf(0.86 + grain * 0.09 + ring, 0.62, 1.0)
			img.set_pixel(x, y, Color(v, v * 0.96, v * 0.92))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


static func _make_metal_texture() -> ImageTexture:
	var size := 128
	var img := Image.create_empty(size, size, false, Image.FORMAT_RGB8)
	var noise := FastNoiseLite.new()
	noise.seed = 404
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX
	noise.frequency = 0.08

	for y in range(size):
		for x in range(size):
			var streak := noise.get_noise_2d(float(x) * 0.18, float(y) * 2.4) * 0.1
			var micro := noise.get_noise_2d(float(x) * 1.4, float(y) * 1.4) * 0.04
			var v := clampf(0.88 + streak + micro, 0.68, 1.0)
			img.set_pixel(x, y, Color(v, v, v))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


static func _make_cardboard_texture() -> ImageTexture:
	var size := 128
	var img := Image.create_empty(size, size, false, Image.FORMAT_RGB8)
	var noise := FastNoiseLite.new()
	noise.seed = 505
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX
	noise.frequency = 0.12

	for y in range(size):
		for x in range(size):
			var fiber := noise.get_noise_2d(float(x) * 0.6, float(y) * 1.5) * 0.08
			var rib := sin(float(y) * 0.9) * 0.025
			var v := clampf(0.9 + fiber + rib, 0.72, 1.0)
			img.set_pixel(x, y, Color(v, v * 0.97, v * 0.93))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


static func _make_plastic_texture() -> ImageTexture:
	var size := 128
	var img := Image.create_empty(size, size, false, Image.FORMAT_RGB8)
	var noise := FastNoiseLite.new()
	noise.seed = 606
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX
	noise.frequency = 0.18

	for y in range(size):
		for x in range(size):
			var speck := noise.get_noise_2d(float(x), float(y)) * 0.045
			var v := clampf(0.94 + speck, 0.84, 1.0)
			img.set_pixel(x, y, Color(v, v, v))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


static func _draw_bitmap_text(img: Image, text: String, start_x: int, start_y: int, scale: int, color: Color) -> void:
	var cursor_x := start_x
	for i in range(text.length()):
		var ch := text.substr(i, 1)
		var glyph: Array = _FONT_5X7.get(ch, _FONT_5X7[" "])
		for row in range(glyph.size()):
			var line: String = glyph[row]
			for col in range(line.length()):
				if line.substr(col, 1) == "1":
					_draw_rect(img, cursor_x + col * scale, start_y + row * scale, scale, scale, color)
		cursor_x += 6 * scale


static func _draw_rect(img: Image, rx: int, ry: int, rw: int, rh: int, color: Color) -> void:
	var w := img.get_width()
	var h := img.get_height()
	for y in range(maxi(0, ry), mini(h, ry + rh)):
		for x in range(maxi(0, rx), mini(w, rx + rw)):
			img.set_pixel(x, y, color)
