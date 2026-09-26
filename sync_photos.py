#!/usr/bin/env python3
"""Export photos from the macOS Photos album into the static gallery repo."""

from __future__ import annotations

import json
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Iterable, TypedDict

import osxphotos

REPO_DIR: Path = Path(__file__).resolve().parent
ALBUM_NAME: str = "Diana's Memories"
IMAGES_DIR: Path = REPO_DIR / "assets" / "images"
PHOTOS_JSON: Path = REPO_DIR / "data" / "photos.json"
COMMIT_MESSAGE: str = "auto: sync photos grouped by year from macOS Photos"
UNKNOWN_YEAR: str = "Unknown"


class PhotoEntry(TypedDict):
    """Schema for a single entry in data/photos.json."""

    filename: str
    path: str
    date: str


def load_entries(json_path: Path) -> list[PhotoEntry]:
    """Read existing entries, returning an empty list if absent or unreadable."""
    if not json_path.is_file():
        return []
    try:
        data: Any = json.loads(json_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError) as exc:
        print(f"warning: could not read {json_path}: {exc}", file=sys.stderr)
        return []
    if not isinstance(data, list):
        print(f"warning: {json_path} is not a JSON list; starting fresh", file=sys.stderr)
        return []
    return [item for item in data if isinstance(item, dict) and "filename" in item]


def save_entries(json_path: Path, entries: list[PhotoEntry]) -> None:
    """Write entries to disk, creating parent folders as needed."""
    json_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_text(json.dumps(entries, indent=2) + "\n", encoding="utf-8")


def photo_year(date: datetime | None) -> str:
    """Return the four-digit year for a photo date, or "Unknown"."""
    return str(date.year) if date is not None else UNKNOWN_YEAR


def photo_filename(photo: osxphotos.PhotoInfo) -> str:
    """Return the best available filename for a photo."""
    return photo.original_filename or photo.filename or f"{photo.uuid}.jpg"


def export_photo(photo: osxphotos.PhotoInfo, filename: str, target_dir: Path) -> bool:
    """Export a single photo into target_dir. Returns True on success."""
    target_dir.mkdir(parents=True, exist_ok=True)
    try:
        exported: list[str] = photo.export(str(target_dir), filename)
    except Exception as exc:  # osxphotos raises a variety of export errors
        print(f"warning: failed to export {filename} ({photo.uuid}): {exc}", file=sys.stderr)
        return False
    if not exported:
        print(f"warning: no file exported for {filename} ({photo.uuid})", file=sys.stderr)
        return False
    return True


def collect_new_entries(
    photos: Iterable[osxphotos.PhotoInfo], known_filenames: set[str]
) -> list[PhotoEntry]:
    """Export photos that are not yet tracked and build their JSON entries."""
    new_entries: list[PhotoEntry] = []
    for photo in photos:
        filename: str = photo_filename(photo)
        if filename in known_filenames:
            continue

        year: str = photo_year(photo.date)
        target_dir: Path = IMAGES_DIR / year
        if not export_photo(photo, filename, target_dir):
            continue

        known_filenames.add(filename)
        new_entries.append(
            PhotoEntry(
                filename=filename,
                path=f"assets/images/{year}/{filename}",
                date=photo.date.isoformat() if photo.date else "",
            )
        )
    return new_entries


def run_git(args: list[str]) -> bool:
    """Run a git command in the repo directory. Returns True on success."""
    result = subprocess.run(
        ["git", *args],
        cwd=REPO_DIR,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        print(f"git {' '.join(args)} failed: {result.stderr.strip()}", file=sys.stderr)
        return False
    return True


def commit_and_push() -> None:
    """Stage, commit, and push the newly exported photos."""
    for args in (["add", "."], ["commit", "-m", COMMIT_MESSAGE], ["push"]):
        if not run_git(args):
            return


def main() -> int:
    try:
        db = osxphotos.PhotosDB()
    except Exception as exc:
        print(f"error: could not open Photos library: {exc}", file=sys.stderr)
        return 1

    photos: list[osxphotos.PhotoInfo] = db.photos(albums=[ALBUM_NAME])
    if not photos:
        print(f"No photos found in album {ALBUM_NAME!r}.")
        return 0

    entries: list[PhotoEntry] = load_entries(PHOTOS_JSON)
    known_filenames: set[str] = {entry["filename"] for entry in entries}

    new_entries: list[PhotoEntry] = collect_new_entries(photos, known_filenames)
    if not new_entries:
        print("No new photos to sync.")
        return 0

    entries.extend(new_entries)
    save_entries(PHOTOS_JSON, entries)
    print(f"Added {len(new_entries)} new photo(s).")
    commit_and_push()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
