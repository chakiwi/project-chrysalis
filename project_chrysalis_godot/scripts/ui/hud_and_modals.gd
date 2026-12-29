class_name HudAndModals
extends CanvasLayer

var hud_overlay: HudOverlay
var chest_modal: ChestModal
var inspect_and_radio: InspectAndRadioModal


func setup(game_state: GameState, audio_sys: ProceduralAudio) -> void:
	layer = 10

	hud_overlay = HudOverlay.new()
	hud_overlay.name = "HudOverlay"
	add_child(hud_overlay)
	hud_overlay.setup(game_state, audio_sys)

	chest_modal = ChestModal.new()
	chest_modal.name = "ChestModal"
	add_child(chest_modal)
	chest_modal.setup(game_state, audio_sys)

	inspect_and_radio = InspectAndRadioModal.new()
	inspect_and_radio.name = "InspectAndRadioModal"
	add_child(inspect_and_radio)
	inspect_and_radio.setup(game_state, audio_sys)
