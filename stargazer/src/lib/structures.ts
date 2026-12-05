import { IClock, WeirdnessMode } from 'src/components/models';
import rawStructures from 'src/data/wasteforged-structures.json';
import { d } from 'src/lib/roll';
import { ILivingTruthsState } from 'src/lib/livingTruths';

export interface IWasteforgedRow {
  min: number;
  max: number;
  text: string;
  extra?: string;
}

export interface IWasteforgedSubtable {
  slug: string;
  shortSlug?: string;
  aliases?: string[];
  title: string;
  dice: string;
  maxRoll: number;
  rows: IWasteforgedRow[];
}

export interface IWasteforgedStructureTemplate {
  fields: Array<{ name: string; ref: string }>;
  narrative: string;
  flowMarkdown?: string;
  weirdnessRef?: string;
}

export interface IWasteforgedOracleFile {
  id: string;
  path: string;
  title: string;
  origem: 'ironsworn-base' | 'ashes-inspired' | 'estruturas';
  categoria?: 'missoes' | 'exploracao' | 'interacao-social';
  tipo: 'oraculo' | 'oraculo-mestre' | 'estrutura-mestre' | 'estrutura-missao' | 'estrutura-cena';
  dado: string;
  dado_bizarrices: boolean;
  subtables: IWasteforgedSubtable[];
  structureTemplate?: IWasteforgedStructureTemplate;
}

export interface IStructureContext {
  livingTruths?: ILivingTruthsState;
  weirdnessMode?: WeirdnessMode;
}

export interface IWeirdnessRollResult {
  triggered: boolean;
  roll: number;
  dice: string;
  text?: string;
}

export interface IResolvedTagResult {
  text: string;
  weirdness?: IWeirdnessRollResult;
  livingTruthNotes: string[];
}

export interface IStructureFieldResult {
  name: string;
  ref: string;
  value: string;
}

export interface IStructureRunResult {
  file: IWasteforgedOracleFile;
  fields: IStructureFieldResult[];
  narrative: string;
  flowMarkdown?: string;
  weirdness?: IWeirdnessRollResult;
  livingTruthNotes: string[];
}

export interface ICombinatorialEncounterResult {
  category: string;
  scale: string;
  modifier: string;
  motivation: string;
  bossTrait?: string;
  weirdness?: IWeirdnessRollResult;
  livingTruthNotes: string[];
}

export const ALL_WASTEFORGED_FILES: IWasteforgedOracleFile[] = rawStructures as unknown as IWasteforgedOracleFile[];

const FILE_BY_PATH = new Map<string, IWasteforgedOracleFile>(
  ALL_WASTEFORGED_FILES.map((f) => [f.path, f])
);

const TAG_REF_RE = /\[((?:ironsworn-base|ashes-inspired|estruturas\/(?:missoes|exploracao|interacao-social))\/[a-z0-9-]+)(?:#([a-z0-9-]+))?\]/g;

export const STRUCTURE_FILES = ALL_WASTEFORGED_FILES.filter(
  (f) => f.origem === 'estruturas' && Boolean(f.structureTemplate)
);

export const ORACLE_FILES = ALL_WASTEFORGED_FILES.filter((f) => f.origem !== 'estruturas' && f.subtables.length > 0);

export function getStructureFile(filePath: string): IWasteforgedOracleFile | undefined {
  return FILE_BY_PATH.get(filePath);
}

export function sanitizeResolvedValue(text: string): string {
  return text
    .replace(/⏵/g, '')
    .replace(/\*\*/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(^|\s)\*([^*]+)\*(\s|$|[.,;:!?])/g, '$1$2$3')
    .replace(/\s+/g, ' ')
    .trim();
}

function findSubtable(file: IWasteforgedOracleFile, anchor?: string): IWasteforgedSubtable | undefined {
  if (!file.subtables.length) return undefined;
  if (!anchor) return file.subtables[0];
  const exact = file.subtables.find(
    (s) => s.slug === anchor || s.shortSlug === anchor || (s.aliases && s.aliases.includes(anchor))
  );
  if (exact) return exact;
  return file.subtables.find((s) => s.slug.startsWith(anchor));
}

function pickRowFromSubtable(subtable: IWasteforgedSubtable, excludeIndex = -1): { row: IWasteforgedRow; idx: number } {
  const maxAttempts = 8;
  for (let a = 0; a < maxAttempts; a++) {
    const r = d(subtable.maxRoll || 100);
    const idx = subtable.rows.findIndex((row) => row.min <= r && r <= row.max);
    const resolvedIdx = idx >= 0 ? idx : Math.floor(Math.random() * subtable.rows.length);
    if (resolvedIdx !== excludeIndex || subtable.rows.length <= 1) {
      return { row: subtable.rows[resolvedIdx], idx: resolvedIdx };
    }
  }
  const fallbackIdx = (excludeIndex + 1) % subtable.rows.length;
  return { row: subtable.rows[fallbackIdx], idx: fallbackIdx };
}

function formatRowText(row: IWasteforgedRow): string {
  if (row.extra && row.extra !== '—' && row.extra !== '-') {
    return `${row.text} (${row.extra})`;
  }
  return row.text;
}

export function rollWeirdnessDie(
  mode: WeirdnessMode,
  weirdnessRef = '[ironsworn-base/bizarrices-cursed-die]',
  ctx?: IStructureContext
): IWeirdnessRollResult {
  if (mode === 'desligado') {
    return { triggered: false, roll: 0, dice: '—' };
  }
  let dice = '1d10';
  let roll = 0;
  let triggered = false;
  if (mode === 'sombrio') {
    dice = '1d20';
    roll = d(20);
    triggered = roll === 20;
  } else if (mode === 'padrao') {
    dice = '1d10';
    roll = d(10);
    triggered = roll === 10;
  } else if (mode === 'wild-wasteland') {
    dice = '1d10';
    roll = d(10);
    triggered = roll >= 9;
  } else if (mode === 'anomalo') {
    dice = '1d4';
    roll = d(4);
    triggered = roll === 4;
  }

  if (!triggered) {
    return { triggered: false, roll, dice };
  }

  const resolved = resolveTag(weirdnessRef, 1, ctx);
  return {
    triggered: true,
    roll,
    dice,
    text: sanitizeResolvedValue(resolved.text),
  };
}

export function resolveTag(ref: string, depth = 0, ctx?: IStructureContext): IResolvedTagResult {
  const livingTruthNotes: string[] = [];
  if (depth > 8) {
    return { text: ref, livingTruthNotes };
  }

  const trimmed = ref.trim();
  // Shorthands Dataforged
  if (/^⏵?\s*Ação\s*\+\s*Tema$/i.test(trimmed)) {
    const a = resolveTag('[ironsworn-base/acao-e-tema#acao]', depth + 1, ctx);
    const t = resolveTag('[ironsworn-base/acao-e-tema#tema]', depth + 1, ctx);
    return {
      text: `${a.text} + ${t.text}`,
      livingTruthNotes: [...a.livingTruthNotes, ...t.livingTruthNotes],
    };
  }
  if (/^⏵?\s*Descritor\s*\+\s*Foco$/i.test(trimmed)) {
    const ds = resolveTag('[ironsworn-base/descritor-e-foco#descritor]', depth + 1, ctx);
    const fc = resolveTag('[ironsworn-base/descritor-e-foco#foco]', depth + 1, ctx);
    return {
      text: `${ds.text} + ${fc.text}`,
      livingTruthNotes: [...ds.livingTruthNotes, ...fc.livingTruthNotes],
    };
  }

  // Substitui todas as tags [...] na string
  let hasTag = false;
  let rootAllowWeirdness = false;
  const output = trimmed.replace(TAG_REF_RE, (_full, rawPath: string, rawAnchor?: string) => {
    hasTag = true;
    let targetPath = rawPath;
    let targetAnchor = rawAnchor;

    // Filtro de Verdades Vivas: Natureza Selvagem Comum -> redireciona inimigos mutantes
    if (ctx?.livingTruths?.filterMutants && targetPath === 'ashes-inspired/inimigos-mutantes') {
      targetPath = 'ashes-inspired/inimigos-humanos';
      targetAnchor = undefined;
      livingTruthNotes.push('Verdade 8 (Natureza Comum): ameaça mutante redirecionada para bandos humanos.');
    }

    const file = FILE_BY_PATH.get(targetPath);
    if (!file) return `[${targetPath}${targetAnchor ? '#' + targetAnchor : ''}]`;
    if (file.dado_bizarrices) rootAllowWeirdness = true;

    const subtable = findSubtable(file, targetAnchor);
    if (!subtable) return file.title;

    const picked = pickRowFromSubtable(subtable);
    let rawText = formatRowText(picked.row);

    // Role duas vezes na mesma subtabela garantindo índices distintos
    if (/Role duas vezes/i.test(rawText) && subtable.rows.length > 1) {
      const first = pickRowFromSubtable(subtable, picked.idx);
      const second = pickRowFromSubtable(subtable, first.idx);
      rawText = `${formatRowText(first.row)} + ${formatRowText(second.row)}`;
    }

    // Resolve recursivamente se o texto tiver novas tags ou shorthands
    const inner = resolveTag(rawText, depth + 1, ctx);
    livingTruthNotes.push(...inner.livingTruthNotes);
    return inner.text;
  });

  // Check Verdade 2 (Predadores da Escuridão) em encontros mutantes
  if (
    ctx?.livingTruths?.nightPredatorsActive &&
    !ctx.livingTruths.filterMutants &&
    /inimigos-mutantes/.test(trimmed)
  ) {
    livingTruthNotes.push('🌙 Predadores da Escuridão: mutantes evitam sol direto e caçam com velocidade à noite.');
  }

  let weirdness: IWeirdnessRollResult | undefined;
  if (depth === 0 && hasTag && rootAllowWeirdness) {
    const mode = ctx?.weirdnessMode ?? ctx?.livingTruths?.weirdnessMode ?? 'padrao';
    weirdness = rollWeirdnessDie(mode, '[ironsworn-base/bizarrices-cursed-die]', ctx);
  }

  return {
    text: sanitizeResolvedValue(output),
    weirdness,
    livingTruthNotes: Array.from(new Set(livingTruthNotes)),
  };
}

export function interpolateNarrative(template: string, fields: IStructureFieldResult[]): string {
  let out = template;
  for (const f of fields) {
    const escapedName = f.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\{${escapedName}\\}`, 'g'), f.value);
  }
  return out;
}

export function runStructure(filePath: string, ctx?: IStructureContext): IStructureRunResult | null {
  let file = FILE_BY_PATH.get(filePath);
  if (!file) return null;

  // Se for tabela mestra de missões, sorteia 1 das 6 estruturas de missão
  if (file.path === 'estruturas/missoes/tabela-mestra' && file.subtables[0]) {
    const picked = pickRowFromSubtable(file.subtables[0]);
    const match = TAG_REF_RE.exec(picked.row.text);
    TAG_REF_RE.lastIndex = 0;
    if (match) {
      const targetFile = FILE_BY_PATH.get(match[1]);
      if (targetFile) file = targetFile;
    }
  }

  const tpl = file.structureTemplate;
  if (!tpl) return null;

  const allNotes: string[] = [];
  const fields: IStructureFieldResult[] = tpl.fields.map((f) => {
    const res = resolveTag(f.ref, 1, ctx);
    allNotes.push(...res.livingTruthNotes);
    return {
      name: f.name,
      ref: f.ref,
      value: res.text,
    };
  });

  if (ctx?.livingTruths?.persistentHazardActive && file.categoria === 'exploracao') {
    allNotes.push('☢ Verdade 3 (Ameaça Ativa): expedições ao ar livre sem proteção exigem Suportar Contaminação.');
  }

  // Dado de Bizarrices estritamente em depth === 0!
  let weirdness: IWeirdnessRollResult | undefined;
  if (file.dado_bizarrices) {
    const mode = ctx?.weirdnessMode ?? ctx?.livingTruths?.weirdnessMode ?? 'padrao';
    weirdness = rollWeirdnessDie(mode, tpl.weirdnessRef || '[ironsworn-base/bizarrices-cursed-die]', ctx);
  }

  return {
    file,
    fields,
    narrative: interpolateNarrative(tpl.narrative, fields),
    flowMarkdown: tpl.flowMarkdown,
    weirdness,
    livingTruthNotes: Array.from(new Set(allNotes)),
  };
}

export function rerollStructureField(
  current: IStructureRunResult,
  fieldIndex: number,
  ctx?: IStructureContext
): IStructureRunResult {
  const target = current.fields[fieldIndex];
  if (!target) return current;

  const res = resolveTag(target.ref, 1, ctx);
  const nextFields = current.fields.map((f, idx) => (idx === fieldIndex ? { ...f, value: res.text } : f));
  const tplNarrative = current.file.structureTemplate?.narrative || current.narrative;

  return {
    ...current,
    fields: nextFields,
    narrative: interpolateNarrative(tplNarrative, nextFields),
    livingTruthNotes: Array.from(new Set([...current.livingTruthNotes, ...res.livingTruthNotes])),
  };
}

export function rollCombinatorialEncounter(
  options: { categoryRef?: string; includeBossTrait?: boolean } = {},
  ctx?: IStructureContext
): ICombinatorialEncounterResult {
  const notes: string[] = [];
  const catRef = options.categoryRef || '[ashes-inspired/inimigos-tabela-mestra#categoria-da-ameaca]';
  const catRes = resolveTag(catRef, 1, ctx);
  notes.push(...catRes.livingTruthNotes);

  const scaleRes = resolveTag('[ashes-inspired/inimigos-tabela-mestra#tamanho-do-grupo-ranque-sugerido]', 1, ctx);
  const modRes = resolveTag('[ashes-inspired/inimigos-modificadores-e-motivacoes#modificador-de-perigo]', 1, ctx);

  let motRef = '[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-gerais]';
  if (/mutante|inseto|crust|réptil|flora|canin|felin|mamífero|infectad/i.test(catRes.text)) {
    motRef = '[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-especificas-mutantes]';
  } else if (/robô|autômato|drone|torreta|servomec/i.test(catRes.text)) {
    motRef = '[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-especificas-robos]';
  } else if (/bandido|saqueador|facção|mercenário|cultista|cientista|milícia|nômade/i.test(catRes.text)) {
    motRef = '[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-especificas-humanos]';
  }
  const motRes = resolveTag(motRef, 1, ctx);

  let bossTrait: string | undefined;
  if (options.includeBossTrait || /Lendário|Nêmesis|Chefe/i.test(modRes.text) || /Chefe/i.test(scaleRes.text)) {
    bossTrait = resolveTag('[ashes-inspired/inimigos-modificadores-e-motivacoes#tracos-de-chefe-nemesis]', 1, ctx).text;
  }

  const mode = ctx?.weirdnessMode ?? ctx?.livingTruths?.weirdnessMode ?? 'padrao';
  const weirdness = rollWeirdnessDie(mode, '[ashes-inspired/mutacoes-e-anomalias]', ctx);

  return {
    category: catRes.text,
    scale: scaleRes.text,
    modifier: modRes.text,
    motivation: motRes.text,
    bossTrait,
    weirdness,
    livingTruthNotes: Array.from(new Set(notes)),
  };
}

const PRE_WAR_ECHOES = [
  'Uma gravação chiando anuncia um desconto pré-guerra de 50% em abrigos subterrâneos que nunca abriram.',
  'Uma velha balada de jazz/rock dos anos 50 ecoa entre estática, interrompida por um alerta automático de tempestade.',
  'Sinal automático repetindo em loop: "Mantenham a calma, permaneçam em áreas ventiladas e aguardem o resgate oficial."',
  'Um operador anônimo assobia uma melodia desconhecida e alerta: "Cuidado com as luzes na rodovia esta noite."',
  'Código morse curto seguido de uma propaganda alegre sobre bebidas radioativas e férias na costa.',
  'Transmissão militar criptografada que decai em ruído branco — mas revela coordenadas parciais de um comboio.',
];

export function tuneWastelandRadio(clocks: IClock[], ctx?: IStructureContext): {
  rumor: string;
  clockLine: string;
  echo: string;
  formattedHtml: string;
} {
  const rumorRes = resolveTag('[ironsworn-base/assentamentos-e-faccoes#rumores]', 1, ctx);
  const activeClocks = (clocks || []).filter((c) => !c.complete && c.filled < c.segments);
  let clockLine = 'Nenhum Relógio de Campanha ativo — novas facções disputam o silêncio das estradas.';
  if (activeClocks.length > 0) {
    const pickedClock = activeClocks[Math.floor(Math.random() * activeClocks.length)];
    clockLine = `Relógio "${pickedClock.name || 'Sem Nome'}" (${pickedClock.filled}/${pickedClock.segments} segmentos)`;
  }
  const echo = PRE_WAR_ECHOES[Math.floor(Math.random() * PRE_WAR_ECHOES.length)];

  const formattedHtml = `<div class="note oracle"><b>[📻 Rádio do Ermo]</b><br/>• <b>Rumor:</b> ${rumorRes.text}<br/>• <b>Pulso Regional:</b> ${clockLine}<br/>• <b>Eco da Frequência:</b> <i>${echo}</i></div>`;

  return {
    rumor: rumorRes.text,
    clockLine,
    echo,
    formattedHtml,
  };
}
