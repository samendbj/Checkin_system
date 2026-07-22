"""
American Corner Sousse - Door Check-In Admin Panel
Lets staff enroll/remove allowed people without using curl commands.
Talks to a CompreFace instance running locally (default: http://localhost:8000).
"""

import os
import json
import requests
from flask import Flask, render_template, request, redirect, url_for, flash

app = Flask(__name__)
app.secret_key = "change-this-secret-key"

# ---- CONFIG: edit these two values ----
COMPREFACE_URL = os.environ.get("COMPREFACE_URL", "http://localhost:8000")
API_KEY = os.environ.get("COMPREFACE_API_KEY", "5cd30864-3f3b-48ae-b9d1-04b401142e51")
# ----------------------------------------

FACES_ENDPOINT = f"{COMPREFACE_URL}/api/v1/recognition/faces"
ALLOWED_IDS_FILE = os.path.join(os.path.dirname(__file__), "allowed_people.json")


def load_ids():
    try:
        with open(ALLOWED_IDS_FILE) as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def save_ids(people):
    with open(ALLOWED_IDS_FILE, "w") as f:
        json.dump(people, f, indent=2)


@app.route("/")
def index():
    """Show the list of currently enrolled people."""
    people = []
    error = None
    try:
        resp = requests.get(FACES_ENDPOINT, headers={"x-api-key": API_KEY}, timeout=10)
        if resp.ok:
            data = resp.json()
            people = data.get("faces", [])
        else:
            error = f"CompreFace returned {resp.status_code}: {resp.text}"
    except requests.exceptions.RequestException as e:
        error = f"Could not reach CompreFace: {e}"

    return render_template("index.html", people=people, error=error, id_people=load_ids())


@app.route("/add_id", methods=["POST"])
def add_id():
    """Register a new ID number + name for ID-based check-in."""
    id_number = request.form.get("id_number", "").strip()
    name = request.form.get("id_name", "").strip()

    if not id_number or not name:
        flash("Please provide both an ID number and a name.", "error")
        return redirect(url_for("index"))

    people = load_ids()
    if any(p["id"] == id_number for p in people):
        flash(f"ID {id_number} is already registered.", "error")
        return redirect(url_for("index"))

    people.append({"id": id_number, "name": name})
    save_ids(people)
    flash(f"Registered ID {id_number} for '{name}'.", "success")
    return redirect(url_for("index"))


@app.route("/delete_id/<id_number>", methods=["POST"])
def delete_id(id_number):
    """Remove a registered ID."""
    people = [p for p in load_ids() if p["id"] != id_number]
    save_ids(people)
    flash("ID removed.", "success")
    return redirect(url_for("index"))


@app.route("/add", methods=["POST"])
def add_person():
    """Enroll a new person: name + photo upload."""
    name = request.form.get("name", "").strip()
    photo = request.files.get("photo")

    if not name or not photo or photo.filename == "":
        flash("Please provide both a name and a photo.", "error")
        return redirect(url_for("index"))

    # CompreFace expects the subject name as a query param, spaces replaced for safety
    subject = name.replace(" ", "_")

    files = {"file": (photo.filename, photo.stream, photo.mimetype)}
    params = {"subject": subject}

    try:
        resp = requests.post(
            FACES_ENDPOINT,
            headers={"x-api-key": API_KEY},
            params=params,
            files=files,
            timeout=30,
        )
        if resp.ok:
            flash(f"Enrolled '{name}' successfully.", "success")
        else:
            flash(f"Enrollment failed: {resp.status_code} {resp.text}", "error")
    except requests.exceptions.RequestException as e:
        flash(f"Could not reach CompreFace: {e}", "error")

    return redirect(url_for("index"))


@app.route("/delete/<image_id>", methods=["POST"])
def delete_person(image_id):
    """Remove a single enrolled photo by its image_id."""
    try:
        resp = requests.delete(
            f"{FACES_ENDPOINT}/{image_id}",
            headers={"x-api-key": API_KEY},
            timeout=10,
        )
        if resp.ok:
            flash("Removed.", "success")
        else:
            flash(f"Delete failed: {resp.status_code} {resp.text}", "error")
    except requests.exceptions.RequestException as e:
        flash(f"Could not reach CompreFace: {e}", "error")

    return redirect(url_for("index"))


if __name__ == "__main__":
    # Runs on port 5000 by default. Accessible at http://localhost:5000
    app.run(host="0.0.0.0", port=5000, debug=True)
