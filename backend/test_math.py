
from math_engine import calculate_geometry

result = calculate_geometry(
    length=10,
    width=8,
    height=3,
    door_count=2,
    door_width=0.9,
    door_height=2.1,
    window_count=2,
    window_width=1.2,
    window_height=1
)

print("QUANTMATH - GEOMETRY RESULTS")
print("--------------------------------")

for name, value in result.items():
    print(name, ":", value)

from math_engine import calculate_materials

print("\nQUANTMATH - MATERIAL ESTIMATION")
print("--------------------------------")

materials = calculate_materials(
    floor_area=80,
    net_wall_area=101.82
)

for name, value in materials.items():
    print(name, ":", value)
