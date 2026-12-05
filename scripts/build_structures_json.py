#!/usr/bin/env python3
"""Compila docs/03-estruturas/ e docs/04-oraculos/ em stargazer/src/data/wasteforged-structures.json."""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DOCS_DIR = ROOT_DIR / "docs"
ORACLES_DIR = DOCS_DIR / "04-oraculos"
STRUCTURES_DIR = DOCS_DIR / "03-estruturas"
OUT_PATH = ROOT_DIR / "stargazer" / "src" / "data" / "wasteforged-structures.json"

REF_PATTERN = re.compile(
    r"\[((?:ironsworn-base|ashes-inspired|estruturas/(?:missoes|exploracao|interacao-social))/[a-z0-9-]+)(?:#([a-z0-9-]+))?\]"
)
DICE_PATTERN = re.compile(r"\b(1d(?:4|6|8|10|12|20|100))\b", re.IGNORECASE)
ANCHOR_PATTERN = re.compile(r"\{#([a-z0-9-]+)\}\s*$")
ROLL_RANGE_PATTERN = re.compile(r"^`?(\d+)\s*[–-]\s*(\d+)`?$|^`?(\d+)`?$")


def slugify(text: str) -> str:
    cleaned = ANCHOR_PATTERN.sub("", text)
    cleaned = re.sub(r"\(`?1d\d+`?\)", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\([^)]*1d\d+[^)]*\)", "", cleaned, flags=re.IGNORECASE)
    cleaned = unicodedata.normalize("NFD", cleaned)
    cleaned = "".join(ch for ch in cleaned if unicodedata.category(ch) != "Mn")
    cleaned = cleaned.lower()
    cleaned = re.sub(r"[^a-z0-9]+", "-", cleaned)
    return cleaned.strip("-")


def clean_heading_title(text: str) -> tuple[str, str | None, str | None]:
    anchor_match = ANCHOR_PATTERN.search(text)
    explicit_anchor = anchor_match.group(1) if anchor_match else None
    no_anchor = ANCHOR_PATTERN.sub("", text).strip()

    dice_match = DICE_PATTERN.search(no_anchor)
    dice = dice_match.group(1).lower() if dice_match else None

    title = re.sub(r"\s*\(`?1d\d+`?\)\s*", " ", no_anchor, flags=re.IGNORECASE)
    title = re.sub(r"\s+", " ", title).strip()
    return title, explicit_anchor, dice


def parse_frontmatter(raw: str) -> tuple[dict[str, Any], str]:
    if not raw.startswith("---\n"):
        return {}, raw
    end_idx = raw.find("\n---\n", 4)
    if end_idx == -1:
        return {}, raw
    fm_block = raw[4:end_idx]
    body = raw[end_idx + 5 :]
    meta: dict[str, Any] = {}
    for line in fm_block.splitlines():
        line = line.strip()
        if not line or ":" not in line:
            continue
        k, v = line.split(":", 1)
        k = k.strip()
        v = v.strip()
        if v.lower() == "true":
            meta[k] = True
        elif v.lower() == "false":
            meta[k] = False
        else:
            meta[k] = v
    return meta, body


def split_md_row(line: str) -> list[str]:
    stripped = line.strip()
    if stripped.startswith("|"):
        stripped = stripped[1:]
    if stripped.endswith("|"):
        stripped = stripped[:-1]
    return [cell.strip() for cell in stripped.split("|")]


def is_separator_row(cells: list[str]) -> bool:
    return all(re.fullmatch(r":?-{3,}:?", c.replace(" ", "")) for c in cells if c != "")


def parse_roll_range(cell: str) -> tuple[int, int] | None:
    text = cell.strip().strip("`").strip()
    m = ROLL_RANGE_PATTERN.match(text)
    if not m:
        return None
    if m.group(1) and m.group(2):
        lo, hi = int(m.group(1)), int(m.group(2))
        if hi == 0 and lo > 0:
            hi = 100
        return lo, hi
    if m.group(3):
        val = int(m.group(3))
        return val, val
    return None


def infer_dice(explicit_dice: str | None, file_dice: str, max_roll: int) -> tuple[str, int]:
    if explicit_dice:
        n = int(explicit_dice.split("d")[1])
        return explicit_dice, n
    if max_roll in (4, 6, 8, 10, 12, 20, 100):
        return f"1d{max_roll}", max_roll
    if file_dice.startswith("1d") and file_dice[2:].isdigit():
        return file_dice, int(file_dice[2:])
    return f"1d{max_roll}" if max_roll > 0 else "1d100", max_roll or 100


def parse_file(md_path: Path, rel_path: str, default_origem: str) -> dict[str, Any] | None:
    raw = md_path.read_text(encoding="utf-8")
    meta, body = parse_frontmatter(raw)
    if meta.get("tipo") == "especificacao":
        return None

    lines = body.splitlines()
    h1_title = md_path.stem
    heading_stack: list[tuple[int, str, str, str | None, str | None]] = []

    raw_subtables: list[dict[str, Any]] = []
    fields: list[dict[str, str]] = []
    narrative_lines: list[str] = []
    flow_sections: list[str] = []
    weirdness_lines: list[str] = []

    i = 0
    current_section_slug = ""
    while i < len(lines):
        line = lines[i]
        hm = re.match(r"^(#{1,6})\s+(.+?)\s*$", line)
        if hm:
            level = len(hm.group(1))
            raw_heading = hm.group(2)
            title, explicit_anchor, heading_dice = clean_heading_title(raw_heading)
            if level == 1:
                h1_title = title
                heading_stack = []
                current_section_slug = ""
            else:
                while heading_stack and heading_stack[-1][0] >= level:
                    heading_stack.pop()
                heading_stack.append((level, title, slugify(title), explicit_anchor, heading_dice))
                current_section_slug = heading_stack[-1][2]
            i += 1
            continue

        # Capture narrative blockquote under ## Template Narrativo
        if current_section_slug == "template-narrativo" and line.lstrip().startswith(">"):
            narrative_lines.append(line.lstrip()[1:].strip())
            i += 1
            continue

        # Capture flow sections
        if current_section_slug in (
            "fluxo-rapido-em-3-passos",
            "fluxo-de-resolucao-imediata",
            "fluxo-de-resolucao-desafio-social-ou-troca-direta",
            "ganchos-de-cena-e-nos-de-atrito-sugeridos",
        ):
            if line.strip():
                flow_sections.append(line)
            i += 1
            continue

        # Capture weirdness section
        if current_section_slug.startswith("dado-de-bizarrices"):
            if line.strip():
                weirdness_lines.append(line)
            i += 1
            continue

        # Parse markdown tables
        if line.lstrip().startswith("|") and i + 1 < len(lines) and lines[i + 1].lstrip().startswith("|"):
            header_cells = split_md_row(line)
            sep_cells = split_md_row(lines[i + 1])
            if is_separator_row(sep_cells):
                table_rows: list[list[str]] = []
                j = i + 2
                while j < len(lines) and lines[j].lstrip().startswith("|"):
                    table_rows.append(split_md_row(lines[j]))
                    j += 1

                # Structure field table: | Campo | Oráculo Referenciado |
                if (
                    len(header_cells) >= 2
                    and slugify(header_cells[0]) == "campo"
                    and "oraculo" in slugify(header_cells[1])
                ):
                    for r in table_rows:
                        if len(r) >= 2:
                            fname = r[0].strip("* ").strip()
                            fref = r[1].strip("` ").strip()
                            fields.append({"name": fname, "ref": fref})
                    i = j
                    continue

                # Rollable table: first column is numeric or range
                parsed_rows: list[dict[str, Any]] = []
                for r in table_rows:
                    if len(r) < 2:
                        continue
                    rr = parse_roll_range(r[0])
                    if rr is None:
                        continue
                    row_obj: dict[str, Any] = {
                        "min": rr[0],
                        "max": rr[1],
                        "text": r[1].strip(),
                    }
                    if len(r) >= 3 and r[2].strip() and r[2].strip() not in ("—", "-"):
                        row_obj["extra"] = r[2].strip()
                    parsed_rows.append(row_obj)

                if parsed_rows:
                    max_roll = max(r["max"] for r in parsed_rows)
                    own_title = heading_stack[-1][1] if heading_stack else h1_title
                    own_slug = heading_stack[-1][2] if heading_stack else slugify(h1_title)
                    explicit_anchor = heading_stack[-1][3] if heading_stack else None
                    heading_dice = heading_stack[-1][4] if heading_stack else None
                    if not heading_dice:
                        for _, _, _, _, hd in reversed(heading_stack):
                            if hd:
                                heading_dice = hd
                                break

                    dice, final_max = infer_dice(heading_dice, str(meta.get("dado", "")), max_roll)
                    full_stack_slugs = [h[2] for h in heading_stack if h[2]]
                    # Build compound slug skipping redundant top section if equal to h1 slug
                    h1_slug = slugify(h1_title)
                    trimmed_stack = [s for idx, s in enumerate(full_stack_slugs) if not (idx == 0 and s == h1_slug)]
                    if not trimmed_stack:
                        trimmed_stack = full_stack_slugs or [own_slug]
                    compound_slug = "-".join(trimmed_stack)
                    pair_slug = "-".join(full_stack_slugs[-2:]) if len(full_stack_slugs) >= 2 else compound_slug

                    raw_subtables.append(
                        {
                            "ownSlug": own_slug,
                            "compoundSlug": compound_slug,
                            "pairSlug": pair_slug,
                            "explicitAnchor": explicit_anchor,
                            "title": own_title,
                            "dice": dice,
                            "maxRoll": final_max,
                            "rows": parsed_rows,
                        }
                    )

                i = j
                continue

        i += 1

    # Compute unique shortSlug & final slug/aliases
    own_counts: dict[str, int] = {}
    for st in raw_subtables:
        own_counts[st["ownSlug"]] = own_counts.get(st["ownSlug"], 0) + 1

    subtables: list[dict[str, Any]] = []
    used_slugs: set[str] = set()
    for st in raw_subtables:
        own = st["ownSlug"]
        is_unique_own = own_counts.get(own, 0) == 1
        primary_slug = st["pairSlug"] if not is_unique_own else st["compoundSlug"]
        if primary_slug in used_slugs:
            primary_slug = st["compoundSlug"]
        used_slugs.add(primary_slug)

        aliases: list[str] = []
        for cand in (st["explicitAnchor"], st["pairSlug"], st["compoundSlug"], own if is_unique_own else None):
            if cand and cand != primary_slug and cand not in aliases:
                aliases.append(cand)

        out_st: dict[str, Any] = {
            "slug": primary_slug,
            "title": st["title"],
            "dice": st["dice"],
            "maxRoll": st["maxRoll"],
            "rows": st["rows"],
        }
        if st["explicitAnchor"] or is_unique_own:
            out_st["shortSlug"] = st["explicitAnchor"] or own
        if aliases:
            out_st["aliases"] = aliases
        subtables.append(out_st)

    entry: dict[str, Any] = {
        "id": meta.get("id", slugify(rel_path)),
        "path": rel_path,
        "title": h1_title,
        "origem": meta.get("origem", default_origem),
        "tipo": meta.get("tipo", "oraculo"),
        "dado": meta.get("dado", "composto"),
        "dado_bizarrices": bool(meta.get("dado_bizarrices", False)),
        "subtables": subtables,
    }
    if "categoria" in meta:
        entry["categoria"] = meta["categoria"]

    if fields or narrative_lines:
        weirdness_ref = None
        weird_text = "\n".join(weirdness_lines)
        wm = REF_PATTERN.search(weird_text)
        if wm:
            weirdness_ref = f"[{wm.group(1)}{'#' + wm.group(2) if wm.group(2) else ''}]"
        tpl: dict[str, Any] = {
            "fields": fields,
            "narrative": " ".join(narrative_lines).strip(),
        }
        if flow_sections:
            tpl["flowMarkdown"] = "\n".join(flow_sections).strip()
        if weirdness_ref:
            tpl["weirdnessRef"] = weirdness_ref
        entry["structureTemplate"] = tpl

    return entry


def resolve_anchor(entry: dict[str, Any], anchor: str | None) -> bool:
    subtables = entry.get("subtables", [])
    if not anchor:
        return len(subtables) > 0 or entry.get("structureTemplate") is not None
    for st in subtables:
        if st["slug"] == anchor or st.get("shortSlug") == anchor or anchor in st.get("aliases", []):
            return True
    for st in subtables:
        if st["slug"].startswith(anchor):
            return True
    return False


def main() -> int:
    entries: list[dict[str, Any]] = []

    for md_path in sorted(ORACLES_DIR.rglob("*.md")):
        rel = md_path.relative_to(ORACLES_DIR).with_suffix("").as_posix()
        origem = rel.split("/")[0]
        parsed = parse_file(md_path, rel, origem)
        if parsed is not None:
            entries.append(parsed)

    for md_path in sorted(STRUCTURES_DIR.rglob("*.md")):
        if md_path.name.startswith("00-"):
            continue
        rel = "estruturas/" + md_path.relative_to(STRUCTURES_DIR).with_suffix("").as_posix()
        parsed = parse_file(md_path, rel, "estruturas")
        if parsed is not None:
            entries.append(parsed)

    by_path = {e["path"]: e for e in entries}

    # Validate all cross-references across compiled entries
    broken: list[str] = []
    total_refs = 0
    for entry in entries:
        texts_to_check: list[str] = []
        for st in entry["subtables"]:
            for row in st["rows"]:
                texts_to_check.append(row["text"])
        tpl = entry.get("structureTemplate")
        if tpl:
            for f in tpl.get("fields", []):
                texts_to_check.append(f["ref"])
            if tpl.get("weirdnessRef"):
                texts_to_check.append(tpl["weirdnessRef"])

        for txt in texts_to_check:
            for m in REF_PATTERN.finditer(txt):
                total_refs += 1
                target_path, anchor = m.group(1), m.group(2)
                target_entry = by_path.get(target_path)
                if not target_entry or not resolve_anchor(target_entry, anchor):
                    broken.append(f"{entry['path']} -> [{target_path}{'#' + anchor if anchor else ''}]")

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    total_subtables = sum(len(e["subtables"]) for e in entries)
    print(
        f"Compiled {len(entries)} files ({total_subtables} subtables) -> {OUT_PATH.relative_to(ROOT_DIR)} | "
        f"Checked {total_refs} refs, broken: {len(broken)}"
    )
    if broken:
        for b in broken:
            print(f"  BROKEN: {b}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
