#!/usr/bin/env python3
"""Verify 1:1 completeness of Starforged + Sundered Isles assets in dataforged
against the official PDFs:
  - /home/caio/Documentos/Livros/TTRPGs/ironsworn-family/starforged/starforged-assets.pdf
  - /home/caio/Documentos/Livros/TTRPGs/ironsworn-family/sundered-isles/sundered-isles-assets.pdf
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EN_JSON = ROOT / "dataforged" / "src" / "starforged" / "dataforged.json"
PT_JSON = ROOT / "dataforged" / "src" / "starforged" / "dataforged.pt-br.json"
SF_PDF = Path("/home/caio/Documentos/Livros/TTRPGs/ironsworn-family/starforged/starforged-assets.pdf")
SI_PDF = Path("/home/caio/Documentos/Livros/TTRPGs/ironsworn-family/sundered-isles/sundered-isles-assets.pdf")


def norm(s: str) -> str:
    s = s.replace("’", "'").replace("‘", "'").replace("–", "-").replace("—", "-")
    return re.sub(r"\s+", " ", s.lower()).strip()


def extract_pdf(path: Path) -> str:
    if not path.is_file():
        raise SystemExit(f"PDF not found: {path}")
    return norm(subprocess.check_output(["pdftotext", str(path), "-"], text=True))


def main() -> None:
    en = json.loads(EN_JSON.read_text(encoding="utf-8"))
    pt = json.loads(PT_JSON.read_text(encoding="utf-8"))

    sf_pdf_text = extract_pdf(SF_PDF)
    si_pdf_text = extract_pdf(SI_PDF)

    pt_by_id = {
        a["$id"]: a
        for cat in pt["Asset Types"]
        for a in cat["Assets"]
    }

    sf_count = 0
    si_count = 0
    errors: list[str] = []

    print("Category breakdown:")
    for cat in en["Asset Types"]:
        c_sf = 0
        c_si = 0
        for a in cat["Assets"]:
            aid = a["$id"]
            name = a["Name"]
            src = a.get("Source", {}).get("Title", "")
            is_si = "Sundered Isles" in src
            if is_si:
                c_si += 1
                si_count += 1
                if norm(name) not in si_pdf_text:
                    errors.append(f"SI asset not found in SI PDF: {name} ({aid})")
            else:
                c_sf += 1
                sf_count += 1
                if norm(name) not in sf_pdf_text:
                    errors.append(f"SF asset not found in SF PDF: {name} ({aid})")

            if len(a.get("Abilities", [])) != 3:
                errors.append(f"Expected 3 abilities for {name} ({aid}), got {len(a.get('Abilities', []))}")

            pt_a = pt_by_id.get(aid)
            if not pt_a:
                errors.append(f"Missing PT-BR asset for {aid}")
            elif len(pt_a.get("Abilities", [])) != len(a.get("Abilities", [])):
                errors.append(f"Ability count mismatch EN vs PT for {aid}")

            # Ensure no old attribute names leaked into PT-BR abilities
            if pt_a:
                for idx, ab in enumerate(pt_a.get("Abilities", []), 1):
                    txt = ab.get("Text", "")
                    for bad in ("+agilidade", "+carisma", "+corpo", "+mente"):
                        if bad in txt.lower():
                            errors.append(f"Old attribute term {bad} in PT-BR {aid} ability {idx}")

        print(f"  {cat['Name']:18s}: SF={c_sf:2d}, SI={c_si:2d}, Total={c_sf + c_si:2d}")

    print(f"\nTOTAL: Starforged={sf_count}, Sundered Isles={si_count}, Combined={sf_count + si_count}")
    if sf_count != 87:
        errors.append(f"Expected 87 Starforged assets, got {sf_count}")
    if si_count != 61:
        errors.append(f"Expected 61 Sundered Isles assets (60 + Sailing Ship), got {si_count}")

    if errors:
        print("\nFAILED with errors:", file=sys.stderr)
        for e in errors:
            print("  -", e, file=sys.stderr)
        sys.exit(1)

    print("PASS: 100% 1:1 completeness verified against official Starforged & Sundered Isles PDFs!")


if __name__ == "__main__":
    main()
