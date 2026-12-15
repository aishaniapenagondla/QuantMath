
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from math_engine import calculate_geometry, calculate_materials

# Find the main QuantMath project folder
ROOT_DIR = Path(__file__).resolve().parent.parent

app = Flask(__name__)


# Display the website
@app.route("/")
def home():
    return send_from_directory(ROOT_DIR, "index.html")


# Load CSS
@app.route("/style.css")
def styles():
    return send_from_directory(ROOT_DIR, "style.css")


# Load JavaScript
@app.route("/script.js")
def scripts():
    return send_from_directory(ROOT_DIR, "script.js")


# Geometry calculation API
@app.route("/api/geometry", methods=["POST"])
def geometry():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Please send valid JSON data."}), 400

    required_fields = [
        "length", "width", "height",
        "door_count", "door_width", "door_height",
        "window_count", "window_width", "window_height"
    ]

    # Check that all required inputs are present
    for field in required_fields:
        if field not in data:
            return jsonify({"error": f"Missing input: {field}"}), 400

    try:
        # Convert measurements to numbers
        length = float(data["length"])
        width = float(data["width"])
        height = float(data["height"])

        door_width = float(data["door_width"])
        door_height = float(data["door_height"])

        window_width = float(data["window_width"])
        window_height = float(data["window_height"])

        # Opening counts must be whole numbers
        door_count = int(data["door_count"])
        window_count = int(data["window_count"])

        if str(door_count) != str(data["door_count"]).strip():
            raise ValueError("Door count must be a whole number.")

        if str(window_count) != str(data["window_count"]).strip():
            raise ValueError("Window count must be a whole number.")

        # Perform mathematical calculations
        result = calculate_geometry(
            length, width, height,
            door_count, door_width, door_height,
            window_count, window_width, window_height
        )

        return jsonify({
            "success": True,
            "results": result
        })

    except (ValueError, TypeError, OverflowError) as error:
        return jsonify({"error": str(error)}), 400

@app.route("/api/materials", methods=["POST"])
def materials():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Please send valid JSON data."}), 400

    try:
        floor_area = float(data["floor_area"])
        net_wall_area = float(data["net_wall_area"])

        tile_length_mm = float(data.get("tile_length_mm", 600))
        tile_width_mm = float(data.get("tile_width_mm", 600))
        tile_wastage_percent = float(data.get("tile_wastage_percent", 10))

        plaster_thickness_mm = float(data.get("plaster_thickness_mm", 12))

        paint_coverage = float(data.get("paint_coverage", 10))
        paint_coats = int(data.get("paint_coats", 2))

        result = calculate_materials(
            floor_area=floor_area,
            net_wall_area=net_wall_area,
            tile_length_mm=tile_length_mm,
            tile_width_mm=tile_width_mm,
            tile_wastage_percent=tile_wastage_percent,
            plaster_thickness_mm=plaster_thickness_mm,
            paint_coverage=paint_coverage,
            paint_coats=paint_coats
        )

        return jsonify({
            "success": True,
            "materials": result
        })

    except (KeyError, ValueError, TypeError, OverflowError) as error:
        return jsonify({"error": str(error)}), 400


if __name__ == "__main__":
    app.run(debug=True)
