#!/usr/bin/env python3
"""Compila os Movimentos de Wasteforged para stargazer/src/data/wasteforged-core.json."""

from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
MOVES_MD = ROOT_DIR / "docs" / "01-regras" / "04-movimentos.md"
OUT_PATH = ROOT_DIR / "stargazer" / "src" / "data" / "wasteforged-core.json"


def slugify(text: str) -> str:
    cleaned = unicodedata.normalize("NFD", text)
    cleaned = "".join(ch for ch in cleaned if unicodedata.category(ch) != "Mn")
    cleaned = cleaned.lower()
    cleaned = re.sub(r"[^a-z0-9]+", "_", cleaned)
    return cleaned.strip("_")


def normalize_attributes_pt(text: str) -> str:
    replacements = [
        (r"\+agilidade\b", "+gume"),
        (r"\+Agilidade\b", "+Gume"),
        (r"\+carisma\b", "+coração"),
        (r"\+Carisma\b", "+Coração"),
        (r"\+corpo\b", "+ferro"),
        (r"\+Corpo\b", "+Ferro"),
        (r"\+mente\b", "+centelha"),
        (r"\+Mente\b", "+Centelha"),
    ]
    for pattern, repl in replacements:
        text = re.sub(pattern, repl, text)
    return text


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
        text = normalize_attributes_pt(text)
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
    move_cats = parse_moves()
    payload = {
        "moveCategories": move_cats,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total_moves = sum(len(c["Moves"]) for c in move_cats)
    print(f"Compiled {total_moves} moves ({len(move_cats)} categories) -> {OUT_PATH.relative_to(ROOT_DIR)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
