class_name PharmacyStoreBuilding
extends Node3D

# Lắp ráp hoàn chỉnh Hiệu Thuốc Tây Bạch Dương — Số 22 (Đạt Chuẩn GPP, 10.4m x 12.0m) trên LOT_A3
# Gồm 3 module tách gọn (<= 380 dòng/file): PharmacyExterior, PharmacyInterior, PharmacyMechanics

var exterior: PharmacyExterior
var interior: PharmacyInterior
var mechanics: PharmacyMechanics


func setup(game_state: GameState) -> void:
	exterior = PharmacyExterior.new()
	exterior.name = "PharmacyExterior"
	add_child(exterior)
	exterior.setup(game_state)

	interior = PharmacyInterior.new()
	interior.name = "PharmacyInterior"
	add_child(interior)
	interior.setup(game_state)

	mechanics = PharmacyMechanics.new()
	mechanics.name = "PharmacyMechanics"
	add_child(mechanics)
	mechanics.setup(
		game_state,
		interior.vaccine_slots_group,
		interior.drawer_slots_specs
	)
