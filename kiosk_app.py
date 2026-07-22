"""
American Corner Sousse - Kiosk Check-In
Lets a visitor choose between Face Recognition check-in or ID-number check-in.
Runs on port 5001, separate from the admin panel (port 5000).

Face capture happens via the BROWSER's webcam (JavaScript), not via
Python/OpenCV -- this avoids WSL's webcam-access limitation entirely,
since the browser runs natively on Windows.
"""

import os
import csv
import json
import base64
import requests
from datetime import datetime
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

# ---- CONFIG: edit these ----
COMPREFACE_URL = os.environ.get("COMPREFACE_URL", "http://localhost:8000")
API_KEY = os.environ.get("COMPREFACE_API_KEY", "5cd30864-3f3b-48ae-b9d1-04b401142e51")
SIMILARITY_THRESHOLD = 0.85
# -----------------------------

RECOGNIZE_ENDPOINT = f"{COMPREFACE_URL}/api/v1/recognition/recognize"
LOG_FILE = os.path.join(os.path.dirname(__file__), "checkin_log.csv")
ALLOWED_IDS_FILE = os.path.join(os.path.dirname(__file__), "allowed_people.json")


def log_checkin(name, method):
    """Append a check-in record: timestamp, name, method (face/id)."""
    file_exists = os.path.isfile(LOG_FILE)
    with open(LOG_FILE, "a", newline="") as f:
        writer = csv.writer(f)
        if not file_exists:
            writer.writerow(["timestamp", "name", "method"])
        writer.writerow([datetime.now().isoformat(timespec="seconds"), name, method])


def load_allowed_ids():
    try:
        with open(ALLOWED_IDS_FILE) as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return []


@app.route("/")
def choice():
    """Landing page: pick Face Recognition or ID check-in."""
    return render_template("kiosk_choice.html")


@app.route("/face")
def face_page():
    """Webcam capture page (JS handles the camera)."""
    return render_template("kiosk_face.html")


@app.route("/api/face_recognize", methods=["POST"])
def face_recognize():
    """Receives a base64 JPEG snapshot from the browser, forwards to CompreFace."""
    data = request.get_json(silent=True) or {}
    image_b64 = data.get("image", "")
    if "," in image_b64:
        image_b64 = image_b64.split(",", 1)[1]  # strip "data:image/jpeg;base64,"

    try:
        image_bytes = base64.b64decode(image_b64)
    except Exception:
        return jsonify({"status": "error", "message": "Invalid image data"}), 400

    try:
        resp = requests.post(
            RECOGNIZE_ENDPOINT,
            headers={"x-api-key": API_KEY},
            files={"file": ("snapshot.jpg", image_bytes, "image/jpeg")},
            timeout=15,
        )
    except requests.exceptions.RequestException as e:
        return jsonify({"status": "error", "message": f"Could not reach CompreFace: {e}"}), 502

    if not resp.ok:
        return jsonify({"status": "error", "message": resp.text}), resp.status_code

    result = resp.json().get("result", [])
    if not result:
        return jsonify({"status": "denied", "reason": "no_face"})

    subjects = result[0].get("subjects", [])
    if not subjects:
        return jsonify({"status": "denied", "reason": "unknown"})

    best = max(subjects, key=lambda s: s["similarity"])
    if best["similarity"] >= SIMILARITY_THRESHOLD:
        name = best["subject"].replace("_", " ")
        log_checkin(name, "face")
        return jsonify({"status": "accepted", "name": name, "similarity": best["similarity"]})
    else:
        return jsonify({"status": "denied", "reason": "low_confidence"})


@app.route("/id")
def id_page():
    """ID-number check-in form."""
    return render_template("kiosk_id.html")


@app.route("/api/id_checkin", methods=["POST"])
def id_checkin():
    """Checks a submitted ID number against the allowed list."""
    submitted_id = (request.get_json(silent=True) or {}).get("id_number", "").strip()
    people = load_allowed_ids()
    match = next((p for p in people if p["id"] == submitted_id), None)

    if match:
        log_checkin(match["name"], "id")
        return jsonify({"status": "accepted", "name": match["name"]})
    return jsonify({"status": "denied"})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=False)
