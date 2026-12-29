class_name ProceduralAudio
extends Node

const SAMPLE_RATE := 22050
const POOL_SIZE := 8

var _streams: Dictionary = {}
var _players: Array[AudioStreamPlayer] = []
var _next_player_idx: int = 0


func _ready() -> void:
	for i in range(POOL_SIZE):
		var p := AudioStreamPlayer.new()
		p.bus = "Master"
		add_child(p)
		_players.append(p)

	_streams["footstep"] = _synth_noise_thump(0.085, 110.0, 0.32)
	_streams["click"] = _synth_tone(0.045, 780.0, 520.0, 0.25)
	_streams["door"] = _synth_sweep(0.24, 150.0, 95.0, 0.28)
	_streams["drawer"] = _synth_slide(0.22, 0.24)
	_streams["chest"] = _synth_sweep(0.26, 120.0, 195.0, 0.3)
	_streams["pickup"] = _synth_tone(0.09, 440.0, 660.0, 0.24)
	_streams["drop"] = _synth_noise_thump(0.11, 145.0, 0.34)
	_streams["throw"] = _synth_sweep(0.14, 320.0, 140.0, 0.25)
	_streams["radio_lock"] = _synth_tone(0.14, 880.0, 1180.0, 0.22)


func play(sfx_name: String, volume_db: float = -6.0, pitch_jitter: float = 0.06) -> void:
	if not _streams.has(sfx_name) or _players.is_empty():
		return
	var p := _players[_next_player_idx]
	_next_player_idx = (_next_player_idx + 1) % _players.size()
	p.stream = _streams[sfx_name]
	p.volume_db = volume_db
	p.pitch_scale = randf_range(1.0 - pitch_jitter, 1.0 + pitch_jitter)
	p.play()


func _make_wav(samples: PackedByteArray) -> AudioStreamWAV:
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SAMPLE_RATE
	wav.stereo = false
	wav.data = samples
	return wav


func _pack_pcm16(float_samples: PackedFloat32Array) -> PackedByteArray:
	var bytes := PackedByteArray()
	bytes.resize(float_samples.size() * 2)
	for i in range(float_samples.size()):
		var v := int(clampf(float_samples[i], -1.0, 1.0) * 32767.0)
		bytes.encode_s16(i * 2, v)
	return bytes


func _synth_tone(duration: float, f0: float, f1: float, gain: float) -> AudioStreamWAV:
	var count := int(SAMPLE_RATE * duration)
	var buf := PackedFloat32Array()
	buf.resize(count)
	var phase := 0.0
	for i in range(count):
		var t := float(i) / float(count)
		var freq := lerpf(f0, f1, t)
		var env := sin(t * PI) * (1.0 - t * 0.35)
		phase += TAU * freq / float(SAMPLE_RATE)
		buf[i] = sin(phase) * env * gain
	return _make_wav(_pack_pcm16(buf))


func _synth_sweep(duration: float, f0: float, f1: float, gain: float) -> AudioStreamWAV:
	var count := int(SAMPLE_RATE * duration)
	var buf := PackedFloat32Array()
	buf.resize(count)
	var phase := 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = 42
	for i in range(count):
		var t := float(i) / float(count)
		var freq := lerpf(f0, f1, t)
		var env := pow(1.0 - t, 1.4) * minf(1.0, t * 18.0)
		phase += TAU * freq / float(SAMPLE_RATE)
		var body := sin(phase) * 0.72 + (rng.randf() * 2.0 - 1.0) * 0.28
		buf[i] = body * env * gain
	return _make_wav(_pack_pcm16(buf))


func _synth_noise_thump(duration: float, base_freq: float, gain: float) -> AudioStreamWAV:
	var count := int(SAMPLE_RATE * duration)
	var buf := PackedFloat32Array()
	buf.resize(count)
	var rng := RandomNumberGenerator.new()
	rng.seed = 77
	var phase := 0.0
	for i in range(count):
		var t := float(i) / float(count)
		var env := pow(1.0 - t, 2.2)
		phase += TAU * lerpf(base_freq, base_freq * 0.45, t) / float(SAMPLE_RATE)
		var n := rng.randf() * 2.0 - 1.0
		buf[i] = (sin(phase) * 0.65 + n * 0.35) * env * gain
	return _make_wav(_pack_pcm16(buf))


func _synth_slide(duration: float, gain: float) -> AudioStreamWAV:
	var count := int(SAMPLE_RATE * duration)
	var buf := PackedFloat32Array()
	buf.resize(count)
	var rng := RandomNumberGenerator.new()
	rng.seed = 99
	var prev := 0.0
	for i in range(count):
		var t := float(i) / float(count)
		var env := sin(t * PI)
		var raw := rng.randf() * 2.0 - 1.0
		# Simple low-pass filter cho tiếng gỗ trượt êm
		prev = lerpf(prev, raw, 0.16)
		buf[i] = prev * env * gain
	return _make_wav(_pack_pcm16(buf))
