import { ICampaign, WeirdnessMode } from 'src/components/models';
import { wasteforgedTruths } from 'src/lib/dataforged';

export type TruthPresetId = 'fallout' | 'dying-light' | 'horizon' | 'grim-realism';

export interface ILivingTruthsState {
  weirdnessMode: WeirdnessMode;
  filterMutants: boolean;
  nightPredatorsActive: boolean;
  persistentHazardActive: boolean;
  magicMode: 'none' | 'few' | 'many';
}

const getTruthText = (campaign: ICampaign, idx1Based: number, legacyKey?: string): string => {
  const truths = campaign.truths || {};
  const truthObj = wasteforgedTruths[idx1Based - 1];
  const byId = truthObj ? truths[truthObj.$id] : '';
  const byPad = truths[`t${String(idx1Based).padStart(2, '0')}`];
  const byLegacy = legacyKey ? truths[legacyKey] : '';
  return (byId || byPad || byLegacy || '').trim();
};

export function evaluateLivingTruths(campaign: ICampaign, fallbackWeirdness: WeirdnessMode = 'padrao'): ILivingTruthsState {
  // Verdade 2: O Que Aconteceu
  const t2 = getTruthText(campaign, 2, 'cataclysm');
  const nightPredatorsActive = /Predadores da Escuridão/i.test(t2);

  // Verdade 3: Perigos e Estado do Mundo
  const t3 = getTruthText(campaign, 3);
  const persistentHazardActive = /A Ameaça do Cataclismo Ainda Existe/i.test(t3);

  // Verdade 8: Fauna e Flora
  const t8 = getTruthText(campaign, 8, 'lifeforms');
  const filterMutants = /Natureza Selvagem Comum/i.test(t8);

  // Verdade 10: Magia e Sobrenatural
  const t10 = getTruthText(campaign, 10, 'magic');
  let magicMode: 'none' | 'few' | 'many' = 'none';
  if (/Muitos Começaram/i.test(t10)) magicMode = 'many';
  else if (/Alguns Poucos Indivíduos/i.test(t10)) magicMode = 'few';

  // Verdade 13: Bizarrices
  const t13 = getTruthText(campaign, 13, 'horrors');
  let weirdnessMode: WeirdnessMode = campaign.weirdnessMode || fallbackWeirdness;
  if (/Realismo Cru/i.test(t13)) {
    weirdnessMode = 'desligado';
  } else if (/Mundo Surreal e Anômalo/i.test(t13)) {
    weirdnessMode = 'wild-wasteland';
  } else if (/Sinais Estranhos/i.test(t13)) {
    weirdnessMode = 'padrao';
  }

  return {
    weirdnessMode,
    filterMutants,
    nightPredatorsActive,
    persistentHazardActive,
    magicMode,
  };
}

export interface ITruthPresetDef {
  id: TruthPresetId;
  label: string;
  icon: string;
  choices: Array<{ optionIndex: number; subIndex?: number }>;
  weirdness: WeirdnessMode;
}

export const TRUTH_PRESETS: ITruthPresetDef[] = [
  {
    id: 'fallout',
    label: '☢ Ermo Retrofuturista (Fallout)',
    icon: 'mdi-radioactive',
    weirdness: 'padrao',
    choices: [
      { optionIndex: 1, subIndex: 1 }, // 1B Retrofuturismo Atômico
      { optionIndex: 0, subIndex: 2 }, // 2A Guerra Nuclear (~200 anos)
      { optionIndex: 1, subIndex: 0 }, // 3B Novas Ameaças (Radiação)
      { optionIndex: 0, subIndex: 2 }, // 4A Diversos Bunkers (Experimentos)
      { optionIndex: 1, subIndex: 1 }, // 5B Elites e Sucateiros
      { optionIndex: 1 }, // 6B Governos Variados
      { optionIndex: 2 }, // 7C Novos Deuses
      { optionIndex: 2, subIndex: 0 }, // 8C Ecossistema Alterado
      { optionIndex: 1, subIndex: 0 }, // 9B Enclaves e Caravanas
      { optionIndex: 0 }, // 10A Sem Magia
      { optionIndex: 1, subIndex: 0 }, // 11B Ordens e Mercenários
      { optionIndex: 1, subIndex: 1 }, // 12B Economia de Sucata (Caps)
      { optionIndex: 1, subIndex: 0 }, // 13B Sinais Estranhos (10%)
    ],
  },
  {
    id: 'dying-light',
    label: '🔦 Quarentena Noturna (Dying Light)',
    icon: 'mdi-flashlight',
    weirdness: 'desligado',
    choices: [
      { optionIndex: 0, subIndex: 0 }, // 1A Nossa Realidade Contemporânea
      { optionIndex: 1, subIndex: 0 }, // 2B Vírus Mutante + Predadores da Escuridão
      { optionIndex: 2, subIndex: 2 }, // 3C A Ameaça Ainda Existe (Esporos/Praga)
      { optionIndex: 3 }, // 4D Sobrevivência no Improviso
      { optionIndex: 2, subIndex: 1 }, // 5C Tecnologia Reinventada
      { optionIndex: 1 }, // 6B Variado
      { optionIndex: 1 }, // 7B Fé Antiga
      { optionIndex: 1, subIndex: 3 }, // 8B Focos Alterados (Infectados)
      { optionIndex: 1, subIndex: 0 }, // 9B Enclaves Murados
      { optionIndex: 0 }, // 10A Sem Magia
      { optionIndex: 0 }, // 11A Milícias Improvisadas
      { optionIndex: 0, subIndex: 0 }, // 12A Escassez Extrema
      { optionIndex: 0 }, // 13A Realismo Cru
    ],
  },
  {
    id: 'horizon',
    label: '🏹 Pedras Chipadas (Horizon)',
    icon: 'mdi-bow-arrow',
    weirdness: 'desligado',
    choices: [
      { optionIndex: 2, subIndex: 2 }, // 1C Cyberpunk Hipercorporativo
      { optionIndex: 2, subIndex: 3 }, // 2C Revolta das Máquinas (500+ anos)
      { optionIndex: 1, subIndex: 3 }, // 3B Novas Ameaças (Máquinas)
      { optionIndex: 2 }, // 4C Sem Refúgios — O Mundo Agora Vive
      { optionIndex: 0, subIndex: 0 }, // 5A Perdemos Demais (Pedras Chipadas)
      { optionIndex: 1 }, // 6B Tribos e Conselhos
      { optionIndex: 2 }, // 7C Novos Deuses
      { optionIndex: 0 }, // 8A Natureza Selvagem Comum
      { optionIndex: 1, subIndex: 3 }, // 9B Assentamentos Tribais
      { optionIndex: 0 }, // 10A Sem Magia
      { optionIndex: 1, subIndex: 1 }, // 11B Ordens/Guerreiros
      { optionIndex: 1, subIndex: 0 }, // 12B Recursos Escassos
      { optionIndex: 0 }, // 13A Realismo Cru
    ],
  },
  {
    id: 'grim-realism',
    label: '🩸 Realismo Sombrio',
    icon: 'mdi-skull-outline',
    weirdness: 'desligado',
    choices: [
      { optionIndex: 0, subIndex: 3 }, // 1A Nossa Realidade
      { optionIndex: 0, subIndex: 1 }, // 2A Guerra Nuclear (50-100 anos)
      { optionIndex: 0 }, // 3A Apenas Escassez e Humanos
      { optionIndex: 3 }, // 4D Sobrevivência no Improviso
      { optionIndex: 0, subIndex: 3 }, // 5A Perdemos Demais
      { optionIndex: 0 }, // 6A Anarquia
      { optionIndex: 0 }, // 7A Mundo Secular
      { optionIndex: 0 }, // 8A Natureza Selvagem Comum
      { optionIndex: 0 }, // 9A Nômades
      { optionIndex: 0 }, // 10A Sem Magia
      { optionIndex: 0 }, // 11A Milícias Improvisadas
      { optionIndex: 0, subIndex: 0 }, // 12A Escassez Extrema
      { optionIndex: 0 }, // 13A Realismo Cru
    ],
  },
];

export function applyTruthPreset(campaign: ICampaign, presetId: TruthPresetId): void {
  const preset = TRUTH_PRESETS.find((p) => p.id === presetId);
  if (!preset) return;

  wasteforgedTruths.forEach((truth, idx) => {
    const pick = preset.choices[idx];
    if (!pick) return;
    const opt = truth.Table[pick.optionIndex] || truth.Table[0];
    if (!opt) return;
    let fullText = `${opt.Result} ${opt.Description || ''}`.trim();
    if (pick.subIndex !== undefined && opt.Subtable && opt.Subtable[pick.subIndex]) {
      fullText += `\n\n${opt.Subtable[pick.subIndex].Result}`;
    }
    campaign.truths[truth.$id] = fullText;
  });

  campaign.weirdnessMode = preset.weirdness;
}
