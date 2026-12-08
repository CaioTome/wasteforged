#!/usr/bin/env python3
"""Curate and normalize SVGs from FO4Icons/ into stargazer/src/assets/fo4/
and generate the typed TypeScript manifest stargazer/src/lib/fo4Icons.ts.
"""

from __future__ import annotations

import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FO4_SRC = ROOT / "FO4Icons"
ASSETS_DST = ROOT / "stargazer" / "src" / "assets" / "fo4"
MANIFEST_DST = ROOT / "stargazer" / "src" / "lib" / "fo4Icons.ts"

# Curated semantic icons -> (source_folder, filename, dest_subdir)
CURATED_UI_ICONS: dict[str, tuple[str, str, str]] = {
    # Stats page icons
    "stats/rad": ("FO4StatsPageIcons", "icon_13.svg", "stats"),
    "stats/stimpak": ("FO4StatsPageIcons", "icon_104.svg", "stats"),
    "stats/power-armor": ("FO4StatsPageIcons", "icon_112.svg", "stats"),
    # Menu / Inventory icons
    "menu/bracket-left": ("FO4PipboyMenuIcons", "icon_31.svg", "menu"),
    "menu/bracket-right": ("FO4PipboyMenuIcons", "icon_33.svg", "menu"),
    "menu/weapon": ("FO4PipboyMenuIcons", "icon_52.svg", "menu"),
    "menu/helmet": ("FO4PipboyMenuIcons", "icon_54.svg", "menu"),
    "menu/caps": ("FO4PipboyMenuIcons", "icon_69.svg", "menu"),
    # Data page icons
    "data/alert": ("FO4DataPageIcons", "icon_4.svg", "data"),
    "data/completed": ("FO4DataPageIcons", "icon_16.svg", "data"),
}

# Curated Fallout 4 map markers (id, category, labelPt, labelEn, discoveredFile, undiscoveredFile)
MAP_MARKERS: list[tuple[str, str, str, str, str, str | None]] = [
    # Especiais do Jogador
    ("player", "special", "Posição do Jogador", "Player Position", "icon_94.svg", None),
    ("power-armor", "special", "Power Armor", "Power Armor", "icon_82.svg", None),
    ("quest", "special", "Missão Ativa", "Active Quest", "icon_68.svg", "icon_91.svg"),
    ("waypoint", "special", "Marcador Personalizado", "Custom Waypoint", "icon_73.svg", "icon_91.svg"),
    ("radio-signal", "special", "Sinal de Rádio", "Radio Signal", "icon_3.svg", None),
    # Vaults & Bunkers
    ("vault", "vaults", "Refúgio Vault-Tec", "Vault-Tec Vault", "icon_8.svg", "icon_9.svg"),
    ("bunker", "vaults", "Bunker Militar", "Military Bunker", "icon_117.svg", "icon_118.svg"),
    ("shelter", "vaults", "Abrigo Subterrâneo", "Underground Shelter", "icon_206.svg", "icon_207.svg"),
    ("silo", "vaults", "Silo / Reator Nuclear", "Nuclear Silo / Reactor", "icon_138.svg", "icon_139.svg"),
    # Assentamentos & Enclaves
    ("settlement", "settlements", "Assentamento / Vila", "Settlement / Town", "icon_20.svg", "icon_21.svg"),
    ("workshop", "settlements", "Oficina Aliada", "Allied Workshop", "icon_222.svg", None),
    ("workshop-alt", "settlements", "Oficina de Assentamento", "Settlement Workshop", "icon_224.svg", None),
    ("metropolis", "settlements", "Metrópole Murada", "Walled Metropolis", "icon_176.svg", "icon_177.svg"),
    ("farm", "settlements", "Fazenda / Plantação", "Farm / Homestead", "icon_156.svg", "icon_157.svg"),
    ("cabin", "settlements", "Cabana / Abrigo", "Cabin / Shack", "icon_163.svg", "icon_164.svg"),
    ("caravan-camp", "settlements", "Acampamento de Caravanas", "Caravan / Trailer Camp", "icon_203.svg", "icon_204.svg"),
    ("market", "settlements", "Entreposto Comercial", "Trading Post / Market", "icon_212.svg", "icon_213.svg"),
    # Facções
    ("bos", "factions", "Irmandade do Aço", "Brotherhood of Steel", "icon_215.svg", "icon_216.svg"),
    ("prydwen", "factions", "Dirigível / Comando Aéreo", "Airship / Prydwen", "icon_79.svg", "icon_80.svg"),
    ("minutemen", "factions", "Os Minutemen", "The Minutemen", "icon_108.svg", "icon_109.svg"),
    ("minutemen-statue", "factions", "Monumento Minutemen", "Minutemen Statue", "icon_50.svg", "icon_51.svg"),
    ("castle", "factions", "Forte / O Castelo", "Fort / The Castle", "icon_197.svg", "icon_198.svg"),
    ("railroad", "factions", "A Ferrovia", "The Railroad", "icon_59.svg", "icon_60.svg"),
    ("institute", "factions", "O Instituto", "The Institute", "icon_132.svg", "icon_133.svg"),
    ("raider-camp", "factions", "Acampamento Saqueador", "Raider Camp", "icon_23.svg", "icon_24.svg"),
    # Ruínas Urbanas & Serviços
    ("city-ruins", "urban", "Centro Urbano", "Urban Center", "icon_14.svg", "icon_15.svg"),
    ("rubble", "urban", "Ruínas Devastadas", "Devastated Ruins", "icon_17.svg", "icon_18.svg"),
    ("suburb", "urban", "Subúrbio Residencial", "Residential Suburb", "icon_38.svg", "icon_39.svg"),
    ("office", "urban", "Prédio Comercial", "Office Building", "icon_179.svg", "icon_180.svg"),
    ("apartments", "urban", "Apartamentos", "Apartment Complex", "icon_188.svg", "icon_189.svg"),
    ("hospital", "urban", "Hospital / Clínica", "Hospital / Clinic", "icon_141.svg", "icon_142.svg"),
    ("police", "urban", "Delegacia de Polícia", "Police Station", "icon_88.svg", "icon_89.svg"),
    ("school", "urban", "Escola / Universidade", "School / University", "icon_147.svg", "icon_148.svg"),
    ("museum", "urban", "Museu / Prédio Histórico", "Museum / Historic Site", "icon_105.svg", "icon_106.svg"),
    ("capitol", "urban", "Capitólio / Governo", "Capitol / Government", "icon_159.svg", "icon_160.svg"),
    ("church", "urban", "Igreja / Capela", "Church / Chapel", "icon_44.svg", "icon_45.svg"),
    ("monument", "urban", "Monumento / Memorial", "Monument / Memorial", "icon_182.svg", "icon_183.svg"),
    ("spire", "urban", "Torre / Campanário", "Tower / Spire", "icon_209.svg", "icon_210.svg"),
    ("drive-in", "urban", "Drive-In / Cinema", "Drive-In / Theater", "icon_169.svg", "icon_170.svg"),
    ("tavern", "urban", "Taverna / Bar", "Tavern / Diner", "icon_129.svg", "icon_130.svg"),
    # Indústria, Militar & Transporte
    ("red-rocket", "industry", "Posto Red Rocket", "Red Rocket Station", "icon_153.svg", "icon_154.svg"),
    ("factory", "industry", "Fábrica / Usina", "Factory / Plant", "icon_135.svg", "icon_136.svg"),
    ("warehouse", "industry", "Armazém / Galpão", "Warehouse / Depot", "icon_99.svg", "icon_100.svg"),
    ("military-base", "industry", "Base Militar", "Military Base", "icon_111.svg", "icon_112.svg"),
    ("satellite", "industry", "Antena / Radar", "Satellite Array", "icon_47.svg", "icon_48.svg"),
    ("radio-tower", "industry", "Torre de Rádio", "Radio Tower", "icon_62.svg", "icon_63.svg"),
    ("metro", "industry", "Estação de Metrô (MTA)", "Metro Station", "icon_114.svg", "icon_115.svg"),
    ("railway", "industry", "Ferrovia / Trilhos", "Railway / Tracks", "icon_56.svg", "icon_57.svg"),
    ("highway", "industry", "Rodovia / Viaduto", "Highway / Overpass", "icon_41.svg", "icon_42.svg"),
    ("bridge", "industry", "Ponte / Passagem", "Bridge / Viaduct", "icon_166.svg", "icon_167.svg"),
    ("junkyard", "industry", "Ferro-Velho", "Junkyard / Scrapyard", "icon_126.svg", "icon_127.svg"),
    ("vehicle", "industry", "Veículo / Comboio", "Vehicle / Convoy", "icon_200.svg", "icon_201.svg"),
    ("airport", "industry", "Aeroporto / Vertibird", "Airport / Crash Site", "icon_218.svg", "icon_219.svg"),
    # Perigos, Água & Natureza
    ("radiation", "nature", "Zona Radioativa / Cratera", "Radiation Zone / Crater", "icon_65.svg", "icon_66.svg"),
    ("cave", "nature", "Caverna / Covil", "Cave / Den", "icon_194.svg", "icon_195.svg"),
    ("quarry", "nature", "Pedreira / Escavação", "Quarry / Excavation", "icon_76.svg", "icon_77.svg"),
    ("forest", "nature", "Floresta Mutante", "Mutant Forest", "icon_150.svg", "icon_151.svg"),
    ("swamp", "nature", "Pântano / Área Alagada", "Swamp / Marsh", "icon_85.svg", "icon_86.svg"),
    ("water-plant", "nature", "Estação de Água", "Water Treatment", "icon_35.svg", "icon_36.svg"),
    ("lake", "nature", "Lago / Represa", "Lake / Dam", "icon_123.svg", "icon_124.svg"),
    ("pond", "nature", "Lagoa / Nascente", "Pond / Spring", "icon_26.svg", "icon_27.svg"),
    ("cemetery", "nature", "Cemitério / Necrópole", "Cemetery / Necropolis", "icon_144.svg", "icon_145.svg"),
    ("shipwreck", "nature", "Navio Encalhado", "Shipwreck", "icon_32.svg", "icon_33.svg"),
    ("submarine", "nature", "Submarino", "Submarine", "icon_29.svg", "icon_30.svg"),
    ("dock", "nature", "Cais / Porto", "Pier / Dock", "icon_96.svg", "icon_97.svg"),
    ("boat", "nature", "Barco / Veleiro", "Boat / Sailboat", "icon_11.svg", "icon_12.svg"),
]


def normalize_svg(svg_text: str) -> str:
    """Remove fixed pt width/height on root <svg> tag so it scales cleanly via CSS/viewBox."""
    def _clean_tag(match: re.Match[str]) -> str:
        tag = match.group(0)
        tag = re.sub(r'\s+width="[^"]*pt"', "", tag)
        tag = re.sub(r'\s+height="[^"]*pt"', "", tag)
        return tag

    return re.sub(r"<svg\b[^>]*>", _clean_tag, svg_text, count=1)


def copy_svg(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    raw = src.read_text(encoding="utf-8")
    dst.write_text(normalize_svg(raw), encoding="utf-8")


def main() -> None:
    if not FO4_SRC.is_dir():
        raise SystemExit(f"Source directory not found: {FO4_SRC}")

    if ASSETS_DST.exists():
        shutil.rmtree(ASSETS_DST)
    ASSETS_DST.mkdir(parents=True, exist_ok=True)

    copied_markers: set[str] = set()
    for _id, _cat, _pt, _en, disc, undisc in MAP_MARKERS:
        for fname in (disc, undisc):
            if fname and fname not in copied_markers:
                src = FO4_SRC / "FO4MapMarkers" / fname
                if not src.is_file():
                    raise SystemExit(f"Missing map marker SVG: {src}")
                copy_svg(src, ASSETS_DST / "markers" / fname)
                copied_markers.add(fname)

    ui_entries: list[tuple[str, str]] = []
    for key, (folder, fname, subdir) in CURATED_UI_ICONS.items():
        src = FO4_SRC / folder / fname
        if not src.is_file():
            raise SystemExit(f"Missing UI SVG: {src}")
        rel_path = f"{subdir}/{fname}"
        copy_svg(src, ASSETS_DST / rel_path)
        ui_entries.append((key, rel_path))

    # Build typed TS manifest
    lines: list[str] = [
        "/* eslint-disable @typescript-eslint/no-var-requires */",
        "// Auto-generated by scripts/prepare_fo4_icons.py — do not edit manually.",
        "",
        "export type FO4MarkerCategory =",
        "  | 'special'",
        "  | 'vaults'",
        "  | 'settlements'",
        "  | 'factions'",
        "  | 'urban'",
        "  | 'industry'",
        "  | 'nature';",
        "",
        "export interface IFO4MapMarker {",
        "  id: string;",
        "  category: FO4MarkerCategory;",
        "  labelPt: string;",
        "  labelEn: string;",
        "  discovered: string;",
        "  undiscovered: string;",
        "}",
        "",
        "export const FO4_UI_ICONS: Record<string, string> = {",
    ]

    for key, rel_path in ui_entries:
        lines.append(f"  '{key}': require('src/assets/fo4/{rel_path}') as string,")
    # Also alias frequently used map markers under UI icons for quick <PipIcon> usage
    quick_marker_aliases = [
        ("vault", "markers/icon_8.svg"),
        ("player", "markers/icon_94.svg"),
        ("power-armor", "markers/icon_82.svg"),
        ("quest", "markers/icon_68.svg"),
        ("radio-signal", "markers/icon_3.svg"),
        ("radio-tower", "markers/icon_62.svg"),
        ("settlement", "markers/icon_20.svg"),
        ("radiation", "markers/icon_65.svg"),
        ("bunker", "markers/icon_117.svg"),
        ("bos", "markers/icon_215.svg"),
    ]
    for alias, rel_path in quick_marker_aliases:
        lines.append(f"  'marker/{alias}': require('src/assets/fo4/{rel_path}') as string,")

    lines.append("};")
    lines.append("")
    lines.append("export const FO4_MAP_MARKER_FILES: Record<string, string> = {")
    for fname in sorted(copied_markers):
        lines.append(f"  '{fname}': require('src/assets/fo4/markers/{fname}') as string,")
    lines.append("};")
    lines.append("")
    lines.append("export const FO4_MAP_MARKERS: IFO4MapMarker[] = [")
    for mid, cat, lpt, len_, disc, undisc in MAP_MARKERS:
        undisc_ref = undisc if undisc else disc
        lines.append(
            "  {"
            f" id: '{mid}', category: '{cat}', labelPt: '{lpt}', labelEn: '{len_}',"
            f" discovered: FO4_MAP_MARKER_FILES['{disc}'],"
            f" undiscovered: FO4_MAP_MARKER_FILES['{undisc_ref}']"
            " },"
        )
    lines.append("];")
    lines.append("")
    lines.append("const MARKER_BY_ID: Record<string, IFO4MapMarker> = Object.fromEntries(")
    lines.append("  FO4_MAP_MARKERS.map((m) => [m.id, m])")
    lines.append(");")
    lines.append("")
    lines.append("export function getFo4MarkerUrl(markerId: string, discovered = true): string | null {")
    lines.append("  const entry = MARKER_BY_ID[markerId];")
    lines.append("  if (!entry) return null;")
    lines.append("  return discovered ? entry.discovered : entry.undiscovered;")
    lines.append("}")
    lines.append("")
    lines.append("export function getFo4IconUrl(key: string): string | null {")
    lines.append("  const clean = key.startsWith('fo4:') ? key.slice(4) : key;")
    lines.append("  if (FO4_UI_ICONS[clean]) return FO4_UI_ICONS[clean];")
    lines.append("  if (clean.startsWith('markers/')) {")
    lines.append("    const id = clean.slice('markers/'.length);")
    lines.append("    if (MARKER_BY_ID[id]) return MARKER_BY_ID[id].discovered;")
    lines.append("    if (FO4_MAP_MARKER_FILES[id]) return FO4_MAP_MARKER_FILES[id];")
    lines.append("    if (FO4_MAP_MARKER_FILES[`${id}.svg`]) return FO4_MAP_MARKER_FILES[`${id}.svg`];")
    lines.append("  }")
    lines.append("  if (MARKER_BY_ID[clean]) return MARKER_BY_ID[clean].discovered;")
    lines.append("  return null;")
    lines.append("}")
    lines.append("")

    MANIFEST_DST.write_text("\n".join(lines), encoding="utf-8")
    print(
        f"Prepared {len(copied_markers)} map marker SVGs + {len(ui_entries)} UI SVGs -> {ASSETS_DST}\n"
        f"Generated manifest -> {MANIFEST_DST}"
    )


if __name__ == "__main__":
    main()
