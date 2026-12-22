#!/usr/bin/env python3
"""Trích dữ liệu BHXH (cơ sở KCB ban đầu + phường/xã) từ prototype HTML ban đầu.

Chạy một lần:  python3 scripts/extract_from_html.py "../Hospital Finder TPHCM.html"
Kết quả:
  src/data/facilities.json   danh sách cơ sở (khóa đọc được, không có đa giác)
  src/data/wards.json        phường/xã (tên + tâm), nhỏ, nạp ngay
  public/data/ward-rings.json  đa giác ranh giới phường (tải lười, khá nặng)
Nguồn gốc dữ liệu: BHXH TP.HCM, Phụ lục 1, danh sách cơ sở nhận đăng ký KCB ban đầu, Quý IV/2026.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main(src: str) -> None:
    html = Path(src).read_text(encoding="utf-8")
    m = re.search(r"const DATA=(\{.*?\});?\s*\n", html, re.S)
    if not m:
        sys.exit("Không tìm thấy khối DATA trong HTML")
    data = json.loads(m.group(1))

    wards = []
    rings = []
    for i, w in enumerate(data["w"]):
        wards.append({"id": i, "name": w["n"], "fullName": w["f"], "center": w["c"]})
        rings.append(w["g"])

    facilities = []
    for f in data["f"]:
        facilities.append(
            {
                "code": f["c"],
                "order": f["i"],
                "name": f["n"],
                "address": f["a"],
                "wardId": f["w"],
                "level": f["l"],  # D ban đầu · B cơ bản · S chuyên sâu · K khác
                "status": f["s"],  # new · renew · special
                "minAge": f["m"],
                "registration": f["r"],
                "hours": f["h"],
                "type": f["t"],  # bv · pk · tram · ttyt · khac
                "er": bool(f["er"]),
                "sunday": bool(f["su"]),
                "conditions": f["x"],
                "ownership": f["o"],  # P công lập · T tư nhân · U thuộc doanh nghiệp
            }
        )

    out_f = ROOT / "src" / "data" / "facilities.json"
    out_w = ROOT / "src" / "data" / "wards.json"
    out_r = ROOT / "public" / "data" / "ward-rings.json"
    out_f.parent.mkdir(parents=True, exist_ok=True)
    out_w.parent.mkdir(parents=True, exist_ok=True)
    out_r.parent.mkdir(parents=True, exist_ok=True)
    out_f.write_text(json.dumps(facilities, ensure_ascii=False, indent=1), encoding="utf-8")
    out_w.write_text(json.dumps(wards, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    out_r.write_text(json.dumps(rings, separators=(",", ":")), encoding="utf-8")
    print(f"facilities: {len(facilities)}  wards: {len(wards)}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../Hospital Finder TPHCM.html")
