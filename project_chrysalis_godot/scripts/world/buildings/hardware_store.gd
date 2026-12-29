class_name HardwareStoreBuilding
extends Node3D

# Lắp ráp Tiệm Vật Liệu Xây Dựng & Kim Khí Minh Tâm — Số 18 (12.0m x 13.0m) trên LOT_B1
# Gồm 3 module tách gọn (<= 400 dòng/file): HardwareExterior, HardwareInterior, HardwareMechanics

var exterior: HardwareExterior
var interior: HardwareInterior
var mechanics: HardwareMechanics


func setup(game_state: GameState) -> void:
	exterior = HardwareExterior.new()
	exterior.name = "HardwareExterior"
	add_child(exterior)
	exterior.setup(game_state)

	interior = HardwareInterior.new()
	interior.name = "HardwareInterior"
	add_child(interior)
	interior.setup(game_state)

	mechanics = HardwareMechanics.new()
	mechanics.name = "HardwareMechanics"
	add_child(mechanics)
	mechanics.setup(
		game_state,
		interior.drawer_slots_specs
	)
