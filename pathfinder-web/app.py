from flask import Flask, jsonify, render_template, request
from main import COLS, ROWS, solve_path

app = Flask(__name__)


@app.route("/")
def index():
    return render_template("index.html", rows=ROWS, cols=COLS)


@app.route("/api/solve", methods=["POST"])
def api_solve():
    payload = request.get_json(silent=True) or {}
    algorithm = payload.get("algorithm", "bfs")
    grid = payload.get("grid")
    start = payload.get("start")
    goal = payload.get("goal")

    if not isinstance(grid, list) or not isinstance(start, list) or not isinstance(goal, list):
        return jsonify({"error": "Invalid payload format."}), 400

    try:
        result = solve_path(algorithm, grid, start, goal)
        return jsonify(result), 200
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception:
        return jsonify({"error": "Internal solver error."}), 500


if __name__ == "__main__":
    app.run(debug=True)