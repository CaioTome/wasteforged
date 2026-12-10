import { IClock, WeirdnessMode } from 'src/components/models';
import rawStructures from 'src/data/wasteforged-structures.json';
import { d } from 'src/lib/roll';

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

export interface IWasteforgedOracleFile {
  id: string;
  path: string;
  title: string;
  origem: 'ironsworn-base' | 'ashes-inspired';
  tipo: 'oraculo' | 'oraculo-mestre';
  dado: string;
  dado_bizarrices: boolean;
  subtables: IWasteforgedSubtable[];
}

export interface IStructureContext {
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
}

export const ALL_WASTEFORGED_FILES: IWasteforgedOracleFile[] = rawStructures as unknown as IWasteforgedOracleFile[];

const FILE_BY_PATH = new Map<string, IWasteforgedOracleFile>(
  ALL_WASTEFORGED_FILES.map((f) => [f.path, f])
);

const TAG_REF_RE = /\[((?:ironsworn-base|ashes-inspired)\/[a-z0-9-]+)(?:#([a-z0-9-]+))?\]/g;

export const ORACLE_FILES = ALL_WASTEFORGED_FILES.filter((f) => f.subtables.length > 0);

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
  if (depth > 8) {
    return { text: ref };
  }

  const trimmed = ref.trim();
  // Shorthands Dataforged
  if (/^⏵?\s*Ação\s*\+\s*Tema$/i.test(trimmed)) {
    const a = resolveTag('[ironsworn-base/acao-e-tema#acao]', depth + 1, ctx);
    const t = resolveTag('[ironsworn-base/acao-e-tema#tema]', depth + 1, ctx);
    return {
      text: `${a.text} + ${t.text}`,
    };
  }
  if (/^⏵?\s*Descritor\s*\+\s*Foco$/i.test(trimmed)) {
    const ds = resolveTag('[ironsworn-base/descritor-e-foco#descritor]', depth + 1, ctx);
    const fc = resolveTag('[ironsworn-base/descritor-e-foco#foco]', depth + 1, ctx);
    return {
      text: `${ds.text} + ${fc.text}`,
    };
  }

  // Substitui todas as tags [...] na string
  let hasTag = false;
  let rootAllowWeirdness = false;
  const output = trimmed.replace(TAG_REF_RE, (_full, rawPath: string, rawAnchor?: string) => {
    hasTag = true;
    const targetPath = rawPath;
    const targetAnchor = rawAnchor;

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
    return inner.text;
  });

  let weirdness: IWeirdnessRollResult | undefined;
  if (depth === 0 && hasTag && rootAllowWeirdness) {
    const mode = ctx?.weirdnessMode ?? 'padrao';
    weirdness = rollWeirdnessDie(mode, '[ironsworn-base/bizarrices-cursed-die]', ctx);
  }

  return {
    text: sanitizeResolvedValue(output),
    weirdness,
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
