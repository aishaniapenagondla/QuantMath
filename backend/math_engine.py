
"""
QuantMath - Building Geometry Calculator

This module performs mathematical calculations
for a rectangular room.
"""

def calculate_geometry(length, width, height,
                       door_count, door_width, door_height,
                       window_count, window_width, window_height):

    # Validate dimensions
    values = [
        length, width, height,
        door_width, door_height,
        window_width, window_height
    ]

    if any(value <= 0 for value in values):
        raise ValueError("All dimensions must be greater than zero.")

    if door_count < 0 or window_count < 0:
        raise ValueError("Opening counts cannot be negative.")

    if not isinstance(door_count, int) or not isinstance(window_count, int):
        raise ValueError("Opening counts must be whole numbers.")

    # 1. Calculate floor area
    floor_area = length * width

    # 2. Calculate total wall area
    wall_area = 2 * (length + width) * height

    # 3. Calculate room volume
    room_volume = length * width * height

    # 4. Calculate total door area
    total_door_area = door_count * door_width * door_height

    # 5. Calculate total window area
    total_window_area = window_count * window_width * window_height

    # 6. Calculate total opening area
    opening_area = total_door_area + total_window_area

    # 7. Calculate net paintable wall area
    net_wall_area = wall_area - opening_area

    if net_wall_area < 0:
        raise ValueError("Opening area cannot exceed total wall area.")

    return {
        "floor_area": round(floor_area, 2),
        "wall_area": round(wall_area, 2),
        "room_volume": round(room_volume, 2),
        "door_area": round(total_door_area, 2),
        "window_area": round(total_window_area, 2),
        "opening_area": round(opening_area, 2),
        "net_wall_area": round(net_wall_area, 2)
    }

def calculate_materials(
    floor_area,
    net_wall_area,
    tile_length_mm=600,
    tile_width_mm=600,
    tile_wastage_percent=10,
    plaster_thickness_mm=12,
    paint_coverage=10,
    paint_coats=2
):
    """
    Estimate basic finishing materials for a rectangular building.

    Assumptions:
    - Tile dimensions are in millimetres.
    - Plaster uses a 1:4 cement-sand ratio.
    - Dry mortar volume factor is 1.33.
    - One cement bag occupies approximately 0.0347 m³.
    - Paint coverage is measured in square metres per litre.
    """

    import math

    values = [
        floor_area,
        net_wall_area,
        tile_length_mm,
        tile_width_mm,
        tile_wastage_percent,
        plaster_thickness_mm,
        paint_coverage,
        paint_coats
    ]

    if not all(math.isfinite(value) for value in values):
        raise ValueError("All inputs must be finite numbers.")

    if floor_area <= 0 or net_wall_area <= 0:
        raise ValueError("Floor and wall areas must be greater than zero.")

    if tile_length_mm <= 0 or tile_width_mm <= 0:
        raise ValueError("Tile dimensions must be greater than zero.")

    if not 0 <= tile_wastage_percent <= 100:
        raise ValueError("Tile wastage must be between 0 and 100%.")

    if plaster_thickness_mm <= 0:
        raise ValueError("Plaster thickness must be greater than zero.")

    if paint_coverage <= 0:
        raise ValueError("Paint coverage must be greater than zero.")

    if not isinstance(paint_coats, int) or paint_coats <= 0:
        raise ValueError("Paint coats must be a positive whole number.")

    # 1. FLOOR TILE ESTIMATION
    tile_length_m = tile_length_mm / 1000
    tile_width_m = tile_width_mm / 1000

    tile_area = tile_length_m * tile_width_m

    tiles_without_wastage = math.ceil(floor_area / tile_area)

    total_tiles = math.ceil(
        tiles_without_wastage * (1 + tile_wastage_percent / 100)
    )

    # 2. WALL PLASTER ESTIMATION
    plaster_thickness_m = plaster_thickness_mm / 1000

    wet_plaster_volume = net_wall_area * plaster_thickness_m
    dry_mortar_volume = wet_plaster_volume * 1.33

    # Cement:sand ratio = 1:4
    cement_volume = dry_mortar_volume * (1 / 5)
    sand_volume = dry_mortar_volume * (4 / 5)

    cement_bags = math.ceil(cement_volume / 0.0347)

    # 3. WALL PAINT ESTIMATION
    total_paint_area = net_wall_area * paint_coats
    paint_litres = total_paint_area / paint_coverage

    return {
        "tile_area": round(tile_area, 4),
        "tiles_required": total_tiles,
        "plaster_volume": round(wet_plaster_volume, 3),
        "cement_bags": cement_bags,
        "sand_volume": round(sand_volume, 3),
        "paint_area": round(total_paint_area, 2),
        "paint_litres": round(paint_litres, 2)
    }
