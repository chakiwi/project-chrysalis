class_name GroceryStoreBuilding
extends Node3D

# Lắp ráp hoàn chỉnh Tiệm Tạp Hóa Bạch Dương — Số 14 (10m x 12m) trên LOT_A2
# Gồm 3 module tách gọn (<360 dòng/file): GroceryExterior, GroceryInterior, GroceryMechanics

var exterior: GroceryExterior
var interior: GroceryInterior
var mechanics: GroceryMechanics


func setup(game_state: GameState, dyn_group: DynamicPropsGroup) -> void:
	exterior = GroceryExterior.new()
	exterior.name = "GroceryExterior"
	add_child(exterior)
	exterior.setup(game_state)

	interior = GroceryInterior.new()
	interior.name = "GroceryInterior"
	add_child(interior)
	interior.setup(game_state)

	mechanics = GroceryMechanics.new()
	mechanics.name = "GroceryMechanics"
	add_child(mechanics)
	mechanics.setup(
		game_state,
		interior.fridge_slots_group,
		interior.drawer_slots_specs,
		dyn_group
	)
