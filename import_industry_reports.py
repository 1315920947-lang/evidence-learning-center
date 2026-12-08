"""Merge verified industry report JSON into the independent catalogue.
Usage: python import_industry_reports.py incoming.json [--catalog static/industry-reports.json]
Does not use SQLite or production credentials. Commit the resulting catalogue after review.
"""
import argparse
import datetime
import json
import os
import re
import tempfile
from pathlib import Path
from urllib.parse import urlparse

TOPICS = {"trends", "benchmarks", "china", "corporate", "strategy", "ai", "translation"}
REQUIRED = ("id", "title", "original", "institution", "region", "date", "type", "grade",
            "basis", "period", "method", "summary", "data", "locator", "limits",
            "application", "url", "access", "verified", "priority", "reading")
def key(row):
    doi = row.get("doi", "").strip().lower().removeprefix("https://doi.org/")
    return ("doi", doi) if doi else ("title", re.sub(r"\W+", "", row["institution"]+" "+row["original"]).casefold(), row["date"][:4])
def validate(row):
    if not isinstance(row, dict):
        raise ValueError("Report must be an object")
    for field in REQUIRED:
        if not isinstance(row.get(field), str) or not row[field].strip():
            raise ValueError("Missing/invalid " + field)
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,100}", row["id"]):
        raise ValueError("Invalid report id")
    for field in ("date", "verified"):
        datetime.date.fromisoformat(row[field])
    if not isinstance(row.get("topics"), list) or not row["topics"] or any(t not in TOPICS for t in row["topics"]):
        raise ValueError("Invalid topics")
    for field in ("url", "source", "pdf"):
        if row.get(field):
            url = urlparse(row[field])
            if url.scheme != "https" or not url.netloc or url.username or url.password:
                raise ValueError("Invalid HTTPS source: " + field)
    if "doi" in row and not isinstance(row["doi"], str):
        raise ValueError("Invalid DOI")
def load(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("schema_version") != 1 or not isinstance(data.get("reports"), list):
        raise ValueError("Expected schema_version 1 and reports array")
    for row in data["reports"]:
        validate(row)
    return data
def merge(old, incoming):
    rows = {}
    keys = {}
    changes = {"added": [], "revised": [], "unchanged": []}
    for row in old["reports"]:
        if row["id"] in rows or key(row) in keys:
            raise ValueError("Duplicate in existing catalogue")
        rows[row["id"]] = row
        keys[key(row)] = row["id"]
    for row in incoming["reports"]:
        rid = row["id"]
        matched = keys.get(key(row))
        if matched is not None and matched != rid:
            raise ValueError("Duplicate source with different id: " + rid + " / " + matched)
        if rid in rows:
            prev = rows[rid]
            comparable = {k:v for k,v in prev.items() if k != "revisions"}
            new = {k:v for k,v in row.items() if k != "revisions"}
            if comparable == new:
                changes["unchanged"].append(rid)
                continue
            if key(prev) != key(row):
                raise ValueError("ID refers to different report: " + rid)
            if row["verified"] < prev["verified"]:
                raise ValueError("Older verification date: " + rid)
            if not isinstance(row.get("revision_note"), str) or not row["revision_note"].strip():
                raise ValueError("Revision requires revision_note: " + rid)
            row = dict(new, revisions=prev.get("revisions", []) + [comparable])
            changes["revised"].append(rid)
        else:
            changes["added"].append(rid)
        rows[rid] = row
        keys[key(row)] = rid
    return {"schema_version": 1, "updated": max((r["verified"] for r in rows.values()), default=old.get("updated", "")), "reports": sorted(rows.values(), key=lambda r: (r["date"],r["id"]), reverse=True)}, changes
def main():
    p = argparse.ArgumentParser()
    p.add_argument("incoming", type=Path)
    p.add_argument("--catalog", type=Path, default=Path(__file__).resolve().parent / "static/industry-reports.json")
    p.add_argument("--dry-run", action="store_true")
    args = p.parse_args()
    old, incoming = load(args.catalog), load(args.incoming)
    merged, changes = merge(old, incoming)
    print(json.dumps(changes, ensure_ascii=False, indent=2))
    if args.dry_run:
        return
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=args.catalog.parent, delete=False) as f:
        temporary = f.name
        json.dump(merged, f, ensure_ascii=False, indent=2)
        f.write("\n")
    try:
        os.replace(temporary, args.catalog)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
if __name__ == "__main__":
    main()
