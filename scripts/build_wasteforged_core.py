#!/usr/bin/env python3
"""Compila as 13 Verdades do Ermo e Movimentos de Wasteforged para stargazer/src/data/wasteforged-core.json."""

from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
TRUTHS_MD = ROOT_DIR / "docs" / "01-regras" / "01-introducao-e-verdades.md"
MOVES_MD = ROOT_DIR / "docs" / "01-regras" / "04-movimentos.md"
OUT_PATH = ROOT_DIR / "stargazer" / "src" / "data" / "wasteforged-core.json"


def slugify(text: str) -> str:
    cleaned = unicodedata.normalize("NFD", text)
    cleaned = "".join(ch for ch in cleaned if unicodedata.category(ch) != "Mn")
    cleaned = cleaned.lower()
    cleaned = re.sub(r"[^a-z0-9]+", "_", cleaned)
    return cleaned.strip("_")


def parse_range(rng: str) -> tuple[int, int]:
    parts = re.split(r"[–-]", rng.strip())
    if len(parts) == 2:
        return int(parts[0]), int(parts[1])
    v = int(parts[0])
    return v, v


def parse_truths() -> list[dict[str, Any]]:
    raw = TRUTHS_MD.read_text(encoding="utf-8")
    truth_blocks = re.split(r"\n### (\d+)\.\s+(.+?)\n", raw)
    # split returns [prefix, num1, title1, body1, num2, title2, body2, ...]
    truths: list[dict[str, Any]] = []
    for idx in range(1, len(truth_blocks), 3):
        num = int(truth_blocks[idx])
        raw_title = truth_blocks[idx + 1].strip()
        body = truth_blocks[idx + 2]

        clean_title = re.sub(r"\s*\*\([^)]+\)\*\s*", "", raw_title).strip()
        truth_id = f"Wasteforged/Setting_Truths/{num:02d}_{slugify(clean_title)}"

        options: list[dict[str, Any]] = []
        shared_subtable: list[dict[str, Any]] = []
        shared_subtable_filter: list[int] | None = None

        lines = body.splitlines()
        i = 0
        current_opt: dict[str, Any] | None = None
        in_shared_subtable = False

        while i < len(lines):
            line = lines[i]
            stripped = line.strip()

            # Top-level option: - [ ] **`01–33` Título.**
            m_opt = re.match(r"^- \[ \]\s+\*\*`(\d+[–-]\d+)`\s+(.+?)\*\*(?:\s*\*\([^)]+\)\*)?\s*$", stripped)
            if m_opt:
                in_shared_subtable = False
                lo, hi = parse_range(m_opt.group(1))
                opt_title = m_opt.group(2).strip()
                current_opt = {
                    "$id": f"{truth_id}/{lo}-{hi}",
                    "Floor": lo,
                    "Ceiling": hi,
                    "Result": opt_title,
                    "Description": "",
                    "Quest Starter": "",
                }
                options.append(current_opt)
                i += 1
                continue

            # Nested option-specific subtable header:   *Sub-tabela ... (`1d100`)*
            if line.startswith("  *Sub-tabela") and current_opt is not None:
                in_shared_subtable = False
                current_opt["Subtable"] = []
                i += 1
                continue

            # Shared subtable header at truth level: *Sub-tabela ... (`1d100`)*
            m_shared = re.match(r"^\*Sub-tabela\b(.*)\(`1d100`\)\*\s*$", line)
            if m_shared:
                in_shared_subtable = True
                current_opt = None
                filter_text = m_shared.group(1)
                ranges_in_filter = re.findall(r"`(\d+)[–-](\d+)`", filter_text)
                if ranges_in_filter:
                    shared_subtable_filter = [int(r[0]) for r in ranges_in_filter]
                else:
                    shared_subtable_filter = None
                i += 1
                continue

            # Nested option-specific subtable row:   - [ ] `01–50` **Texto:** ...
            m_nested_row = re.match(r"^  - \[ \]\s+`(\d+[–-]\d+)`\s+(.+)$", line)
            if m_nested_row and current_opt is not None:
                lo, hi = parse_range(m_nested_row.group(1))
                sub_text = m_nested_row.group(2).strip()
                current_opt.setdefault("Subtable", []).append(
                    {
                        "$id": f"{current_opt['$id']}/Subtable/{lo}-{hi}",
                        "Floor": lo,
                        "Ceiling": hi,
                        "Result": re.sub(r"\*\*", "", sub_text),
                    }
                )
                i += 1
                continue

            # Shared subtable row: - [ ] `01–25` ...
            m_shared_row = re.match(r"^- \[ \]\s+`(\d+[–-]\d+)`\s+(.+)$", stripped)
            if m_shared_row and in_shared_subtable:
                lo, hi = parse_range(m_shared_row.group(1))
                sub_text = re.sub(r"\*\*", "", m_shared_row.group(2).strip())
                shared_subtable.append(
                    {
                        "Floor": lo,
                        "Ceiling": hi,
                        "Result": sub_text,
                    }
                )
                i += 1
                continue

            # Quest starter inside option:   > *Gancho:* ...
            m_qs = re.match(r"^>\s*\*Gancho:\*\s*(.+)$", stripped)
            if m_qs and current_opt is not None:
                current_opt["Quest Starter"] = m_qs.group(1).strip()
                i += 1
                continue

            # Description / mechanic / asset note inside option
            if current_opt is not None and line.startswith("  ") and stripped and not stripped.startswith("- "):
                cleaned_desc = stripped
                if current_opt["Description"]:
                    current_opt["Description"] += "\n\n" + cleaned_desc
                else:
                    current_opt["Description"] = cleaned_desc

            i += 1

        # Attach shared subtable to eligible options if no option-specific subtable already exists
        if shared_subtable:
            for opt in options:
                if "Subtable" in opt:
                    continue
                if shared_subtable_filter is None or opt["Floor"] in shared_subtable_filter:
                    opt["Subtable"] = [
                        {
                            "$id": f"{opt['$id']}/Subtable/{row['Floor']}-{row['Ceiling']}",
                            **row,
                        }
                        for row in shared_subtable
                    ]

        truths.append(
            {
                "$id": truth_id,
                "Name": clean_title,
                "Table": options,
                "Character": "",
                "Suggestions": {},
                "Display": {},
                "Source": {"Title": "Wasteforged", "Page": num},
            }
        )
    return truths


CATEGORY_MAP = [
    ("1. Movimentos de Sessão", "Starforged/Moves/Session", "Sessão"),
    ("2. Movimentos de Aventura", "Starforged/Moves/Adventure", "Aventura"),
    ("3. Movimentos de Missão e Conexão#MOVIMENTOS DE MISSÃO", "Starforged/Moves/Quest", "Propósito"),
    ("3. Movimentos de Missão e Conexão#MOVIMENTOS DE CONEXÃO", "Starforged/Moves/Connection", "Conexão"),
    ("4. Movimentos de Exploração", "Starforged/Moves/Exploration", "Exploração"),
    ("5. Movimentos de Combate", "Starforged/Moves/Combat", "Combate"),
    ("6. Movimentos de Sofrimento", "Starforged/Moves/Suffer", "Sofrimento"),
    ("7. Movimentos de Limiar e Recuperação#MOVIMENTOS DE LIMIAR", "Starforged/Moves/Threshold", "Limiar"),
    ("7. Movimentos de Limiar e Recuperação#MOVIMENTOS DE RECUPERAÇÃO", "Starforged/Moves/Recover", "Recuperação"),
    ("8. Movimentos de Legado e Destino#MOVIMENTOS DE LEGADO", "Starforged/Moves/Legacy", "Legado"),
    ("8. Movimentos de Legado e Destino#MOVIMENTOS DE DESTINO", "Starforged/Moves/Fate", "Destino"),
    ("9. Movimentos de Desafio de Cena e Relógios", "Starforged/Moves/Scene_Challenge", "Desafio de Cena"),
]

SKIP_TITLES = {
    "TERMOS COMUNS",
    "NO CONTROLE / EM APUROS",
    "RELÓGIOS DE CAMPANHA",
    "RELÓGIOS DE TENSÃO",
    "DEFININDO UM RELÓGIO DE CAMPANHA",
    "AVANÇANDO UM RELÓGIO DE CAMPANHA",
    "CONCLUINDO UM RELÓGIO DE CAMPANHA",
    "DEFININDO UM RELÓGIO DE TENSÃO",
    "AVANÇANDO UM RELÓGIO DE TENSÃO",
    "CONCLUINDO UM RELÓGIO DE TENSÃO",
}

MOVE_ORACLES_MAP: dict[str, list[str]] = {
    "Iniciar uma Sessão": ["Starforged/Oracles/Moves/Begin_a_Session"],
    "Coletar Informações": ["Starforged/Oracles/Misc/Story_Clue"],
    "Fazer uma Descoberta": ["Starforged/Oracles/Moves/Make_a_Discovery"],
    "Enfrentar o Caos": ["Starforged/Oracles/Moves/Confront_Chaos"],
    "Tomar Ação Decisiva": ["Starforged/Oracles/Moves/Take_Decisive_Action"],
    "Suportar Ferimentos": ["Starforged/Oracles/Moves/Endure_Harm"],
    "Suportar Estresse": ["Starforged/Oracles/Moves/Endure_Stress"],
    "Resistir a Danos": ["Starforged/Oracles/Moves/Withstand_Damage"],
    "Consultar o Oráculo": [
        "Starforged/Oracles/Moves/Ask_the_Oracle/Small_Chance",
        "Starforged/Oracles/Moves/Ask_the_Oracle/Unlikely",
        "Starforged/Oracles/Moves/Ask_the_Oracle/Fifty-fifty",
        "Starforged/Oracles/Moves/Ask_the_Oracle/Likely",
        "Starforged/Oracles/Moves/Ask_the_Oracle/Almost_Certain",
    ],
    "Pagar o Preço": ["Starforged/Oracles/Moves/Pay_the_Price"],
}


def title_case_pt(upper_name: str) -> str:
    cleaned = re.sub(r"\s*\*\(Wasteforged\)\*\s*", "", upper_name).strip()
    small = {"a", "as", "o", "os", "e", "em", "de", "da", "das", "do", "dos", "um", "uma", "para", "com", "sob", "sem"}
    words = cleaned.split()
    out: list[str] = []
    for idx, w in enumerate(words):
        lw = w.lower()
        if idx > 0 and lw in small:
            out.append(lw)
        else:
            out.append(lw.capitalize())
    return " ".join(out)


def parse_moves() -> list[dict[str, Any]]:
    raw = MOVES_MD.read_text(encoding="utf-8")
    lines = raw.splitlines()

    # Collect moves under (h2_title, h3_title)
    buckets: dict[str, list[dict[str, Any]]] = {cid: [] for _, cid, _ in CATEGORY_MAP}

    def resolve_cat_id(h2: str, h3: str) -> str | None:
        if h2.startswith("1."):
            return "Starforged/Moves/Session"
        if h2.startswith("2."):
            return "Starforged/Moves/Adventure"
        if h2.startswith("3."):
            return "Starforged/Moves/Connection" if "CONEXÃO" in h3 else "Starforged/Moves/Quest"
        if h2.startswith("4."):
            return "Starforged/Moves/Exploration"
        if h2.startswith("5."):
            return "Starforged/Moves/Combat"
        if h2.startswith("6."):
            return "Starforged/Moves/Suffer"
        if h2.startswith("7."):
            return "Starforged/Moves/Recover" if "RECUPERAÇÃO" in h3 else "Starforged/Moves/Threshold"
        if h2.startswith("8."):
            return "Starforged/Moves/Fate" if "DESTINO" in h3 else "Starforged/Moves/Legacy"
        if h2.startswith("9."):
            return "Starforged/Moves/Scene_Challenge"
        return None

    h2 = ""
    h3 = ""
    current_move_title: str | None = None
    current_move_cat: str | None = None
    current_lines: list[str] = []

    def flush_move() -> None:
        nonlocal current_move_title, current_move_cat, current_lines
        if not current_move_title or not current_move_cat:
            current_move_title = None
            current_lines = []
            return
        upper_clean = re.sub(r"\s*\*\(Wasteforged\)\*\s*", "", current_move_title).strip()
        if upper_clean in SKIP_TITLES:
            current_move_title = None
            current_lines = []
            return
        text = "\n".join(current_lines).strip()
        text = re.sub(r"\n?---\s*$", "", text).strip()
        if not text:
            current_move_title = None
            current_lines = []
            return
        move_name = title_case_pt(current_move_title)
        move_id = f"{current_move_cat}/{slugify(move_name)}"
        move_obj: dict[str, Any] = {
            "$id": move_id,
            "Name": move_name,
            "Category": current_move_cat,
            "Optional": False,
            "Text": text,
            "Trigger": {},
            "Display": {"Title": move_name},
            "Source": {"Title": "Wasteforged", "Page": 1},
        }
        if move_name in MOVE_ORACLES_MAP:
            move_obj["Oracles"] = MOVE_ORACLES_MAP[move_name]
        buckets[current_move_cat].append(move_obj)
        current_move_title = None
        current_lines = []

    for line in lines:
        m2 = re.match(r"^##\s+(.+)$", line)
        if m2:
            flush_move()
            h2 = m2.group(1).strip()
            h3 = ""
            continue
        m3 = re.match(r"^###\s+(.+)$", line)
        if m3:
            flush_move()
            h3 = m3.group(1).strip()
            if not h3.startswith("MOVIMENTOS DE ") and not h3.startswith("RELÓGIOS DE "):
                current_move_title = h3
                current_move_cat = resolve_cat_id(h2, h3)
            continue
        m4 = re.match(r"^####\s+(.+)$", line)
        if m4:
            flush_move()
            sub = m4.group(1).strip()
            current_move_title = sub
            current_move_cat = resolve_cat_id(h2, h3)
            continue

        if current_move_title:
            current_lines.append(line)

    flush_move()

    categories: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    for _, cid, cname in CATEGORY_MAP:
        if cid in seen_ids:
            continue
        seen_ids.add(cid)
        categories.append(
            {
                "$id": cid,
                "Name": cname,
                "Moves": buckets[cid],
                "Display": {},
                "Source": {"Title": "Wasteforged", "Page": 1},
            }
        )
    return categories


def main() -> int:
    truths = parse_truths()
    move_cats = parse_moves()
    payload = {
        "settingTruths": truths,
        "moveCategories": move_cats,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total_moves = sum(len(c["Moves"]) for c in move_cats)
    print(f"Compiled {len(truths)} truths and {total_moves} moves ({len(move_cats)} categories) -> {OUT_PATH.relative_to(ROOT_DIR)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
