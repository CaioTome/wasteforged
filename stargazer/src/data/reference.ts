import { AppLocale } from 'src/components/models';

export interface IReferenceItem {
  title: string;
  summary: string;
  details?: string;
}

export interface IReferenceSection {
  id: string;
  title: string;
  icon: string;
  items: IReferenceItem[];
}

const REFERENCE_EN: IReferenceSection[] = [
  {
    id: 'stats',
    title: 'Attributes (Stats)',
    icon: 'mdi-account-details',
    items: [
      {
        title: 'Agility (Edge)',
        summary: 'Quickness, mobility, and prowess at speed or from a distance.',
        details: 'Used for dodging hazards, driving under pressure, ranged attacks, and swift maneuvers.',
      },
      {
        title: 'Charisma (Heart)',
        summary: 'Courage, willpower, empathy, and sociability.',
        details: 'Used for inspiring allies, forging bonds, resisting fear, and standing resolute.',
      },
      {
        title: 'Body (Iron)',
        summary: 'Physical strength, endurance, toughness, and close combat.',
        details: 'Used for melee strikes, forcing barriers, enduring harm, and intimidation.',
      },
      {
        title: 'Shadow',
        summary: 'Stealth, deception, cunning, and trickery.',
        details: 'Used for sneaking, disguises, sleight of hand, ambushes, and misleading others.',
      },
      {
        title: 'Mind (Wits)',
        summary: 'Expertise, knowledge, perception, and technical skill.',
        details: 'Used for investigating clues, repairing systems, navigating the wasteland, and gathering info.',
      },
    ],
  },
  {
    id: 'wasteforged',
    title: 'Wasteforged Survival Mechanics',
    icon: 'mdi-radioactive',
    items: [
      {
        title: 'Contamination Track (10 boxes / 40 ticks)',
        summary: 'Tracks radiation, mutant viruses, spores, or toxins using the inverted rank scale.',
        details:
          'Troublesome = 1 tick, Dangerous = 2 ticks, Formidable = 1 box (4), Extreme = 2 boxes (8), Epic = 3 boxes (12). Reaching 40 ticks adds +1 Block (X) to max Health and carries over excess ticks.',
      },
      {
        title: 'Health Blocks (X) & Ghoul',
        summary: 'Each Contamination Block (X) locks 1 point on the right end of Health.',
        details:
          'Ghouls ignore the first 2 Blocks (X) and can once per scene clear the bar on overflow to recover +1 Health instead of marking a Block.',
      },
      {
        title: 'Scrap Ledger & Upkeep',
        summary: 'Tracks Salvage/Caps lots (Value 1–5) with optional tags and maintenance cost.',
        details:
          'Tags [Mechanics], [Electronics/Nuclear], and [Chemistry/Medical] grant +1 Momentum when matched. Buying 1 Supply for 1 Value is capped at 1x per Sojourn.',
      },
      {
        title: 'Weirdness Die (1d10)',
        summary: 'Extra d10 rolled on root Structures/Oracles (depth === 0).',
        details: 'Triggers an anomalous/mutant twist according to the campaign Weirdness Mode (e.g. 10 = 10%, 9–10 = 20%).',
      },
    ],
  },
  {
    id: 'impacts',
    title: 'Conditions & Impacts',
    icon: 'mdi-alert-circle-outline',
    items: [
      {
        title: 'Momentum Penalty (General Rule)',
        summary: 'Each marked impact reduces Max Momentum by 1 (10 - impacts).',
        details: '1 marked impact lowers Momentum Reset to +1. 2 or more marked impacts lower Momentum Reset to 0.',
      },
      {
        title: 'Wounded / Shaken / Unprepared',
        summary: 'Core Misfortunes cleared via Heal, Hearten, or Resupply.',
      },
      {
        title: 'Permanently Harmed / Traumatized',
        summary: 'Lasting Effects (also used for severe radiation/mutation sequelae).',
      },
      {
        title: 'Tormented / Doomed / Indebted',
        summary: 'Burdens (Tormented covers chem addiction).',
      },
      {
        title: 'Battered / Irreparable (Vehicle)',
        summary: 'Structural vehicle conditions cleared via Repair or fiction.',
      },
    ],
  },
  {
    id: 'combat',
    title: 'Combat States',
    icon: 'mdi-sword-cross',
    items: [
      {
        title: 'In Control',
        summary: 'You hold the initiative and dictate the pace of the fight.',
        details: 'Proactive moves: Strike, Gain Ground, Take Decisive Action.',
      },
      {
        title: 'In a Bad Spot',
        summary: 'You are on the defensive, pinned, or reacting to an imminent threat.',
        details: 'Reactive moves: Clash, React Under Fire, Suffer Moves.',
      },
    ],
  },
  {
    id: 'ranks',
    title: 'Challenge Ranks',
    icon: 'mdi-chart-timeline-variant',
    items: [
      { title: 'Troublesome', summary: '3 boxes (12 ticks) per mark. Harm/Stress: 1.' },
      { title: 'Dangerous', summary: '2 boxes (8 ticks) per mark. Harm/Stress: 2.' },
      { title: 'Formidable', summary: '1 box (4 ticks) per mark. Harm/Stress: 3.' },
      { title: 'Extreme', summary: '2 ticks (1/2 box) per mark. Harm/Stress: 4.' },
      { title: 'Epic', summary: '1 tick (1/4 box) per mark. Harm/Stress: 5.' },
    ],
  },
];

const REFERENCE_PT: IReferenceSection[] = [
  {
    id: 'stats',
    title: 'Atributos do Sobrevivente',
    icon: 'mdi-account-details',
    items: [
      {
        title: 'Gume',
        summary: 'Rapidez, mobilidade, reflexos e destreza à distância ou em direção tática.',
        details: 'Usado para esquivar de perigos, dirigir sob pressão, ataques à distância e manobras rápidas.',
      },
      {
        title: 'Coração',
        summary: 'Coragem, força de vontade, empatia, liderança e sociabilidade.',
        details: 'Usado para Estadiar, inspirar aliados, forjar vínculos, resistir ao desespero e manter a humanidade.',
      },
      {
        title: 'Ferro',
        summary: 'Força física, resistência biológica, brutalidade e combate corpo a corpo.',
        details: 'Usado para ataques corpo a corpo, forçar barreiras, Suportar Ferimentos/Contaminação e intimidar.',
      },
      {
        title: 'Sombra',
        summary: 'Furtividade, enganação, astúcia, infiltração e trapaças.',
        details: 'Usado para esgueirar-se por ruínas, disfarces, emboscadas, blefes e sabotagens.',
      },
      {
        title: 'Centelha',
        summary: 'Conhecimento técnico, percepção, perícia médica/mecânica e raciocínio.',
        details: 'Usado para investigar pistas, hackear terminais, reparar equipamentos, Curar e navegar pelo Ermo.',
      },
    ],
  },
  {
    id: 'contamination',
    title: 'Contaminação, Bloqueios X e Fármacos',
    icon: 'mdi-radioactive',
    items: [
      {
        title: 'Trilha de Contaminação (10 caixas / 40 marcas)',
        summary: 'Mede radiação, vírus mutante, esporos ou toxinas na escala inversa dos Propósitos.',
        details:
          'Problemático = 1 marca (¼ caixa) · Perigoso = 2 marcas (½) · Formidável = 1 caixa (4m) · Extremo = 2 caixas (8m) · Épico = 3 caixas (12m).',
      },
      {
        title: 'Bloqueios (X) na Saúde Máxima',
        summary: 'Ao atingir 40 marcas, soma +1 Bloqueio (X) na ponta direita da Saúde e reinicia mantendo o excedente.',
        details:
          'Cada Bloqueio X reduz o teto efetivo da Saúde em 1 ponto. Ao atingir 5 Bloqueios, aciona Colapso Celular (ou Surto Feral no caso de Ghoul).',
      },
      {
        title: 'Proteção (-2 Ranques) & Ghoul',
        summary: 'Power Armor energizada, traje hermético ou Rad-X reduzem a exposição em 2 ranques para baixo.',
        details:
          'Ghouls ignoram os 2 primeiros Bloqueios (X) na Saúde e, 1×/cena ao encher 40 marcas, podem zerar a barra para recuperar +1 Saúde em vez de marcar X.',
      },
      {
        title: 'Tratamento & Descontaminação',
        summary: 'Curar remove 1 Bloqueio (X) ou 1 caixa (4 marcas) sem zerar o progresso acumulado restante.',
        details:
          'RadAway remove +1 caixa extra imediatamente. Fármacos de Combate dão +1 em 1 atributo na cena, mas impõem Suportar Estresse (-1) ao encerrar a cena ou na 1ª Falha.',
      },
    ],
  },
  {
    id: 'scrap',
    title: 'Sucata, Tags e Manutenção (Upkeep)',
    icon: 'mdi-wrench',
    items: [
      {
        title: 'Lotes de Sucata (Valor 1–5)',
        summary: 'Substitui Riquezas: cada achado tem Valor 1–5, flag Divisível/Item Único e Tag opcional.',
        details:
          'Itens únicos podem ser liquidados (-1 passo de Valor) para virar Caps/sucata divisível.',
      },
      {
        title: 'Tags de Componente (+1 Ímpeto)',
        summary: 'Tags opcionais: [Mecânica], [Eletrônica/Nuclear] e [Química/Médica].',
        details: 'Sempre que gastar um lote cuja tag combine com a ação ou reparo, receba +1 de Ímpeto.',
      },
      {
        title: 'Manutenção (Upkeep) & Compra 1×/Estadia',
        summary: 'Ao Estadiar, pague seu Upkeep em Sucata (ex.: Power Armor = 1, Comboio = 2–3).',
        details: 'Você pode converter 1 Valor de Sucata em +1 Suprimento apenas 1× por Estadia.',
      },
    ],
  },
  {
    id: 'weirdness',
    title: 'Dado de Bizarrices & Estruturas',
    icon: 'mdi-biohazard',
    items: [
      {
        title: 'Dado de Bizarrices (1d10 sem cascata)',
        summary: 'Rolado apenas uma vez na geração raiz (depth === 0) conforme o Modo de Bizarrices da campanha.',
        details:
          'Desligado (0%) · Sombrio (5% em 20) · Padrão (10% em 10) · Ermo Insólito (20% em 9–10) · Anômalo (25% em 4 no d4).',
      },
    ],
  },
  {
    id: 'impacts',
    title: 'Condições, Impactos e Veículos',
    icon: 'mdi-alert-circle-outline',
    items: [
      {
        title: 'Penalidade no Ímpeto (Regra Geral)',
        summary: 'Cada impacto marcado reduz o Ímpeto Máximo em 1 (10 - impactos).',
        details: '1 impacto reduz o Reinício de Ímpeto para +1. 2 ou mais impactos reduzem o Reinício para 0.',
      },
      {
        title: 'Ferido / Abalado / Despreparado (Infortúnios)',
        summary: 'Condições temporárias removidas com Curar, Reconfortar ou Reabastecer.',
      },
      {
        title: 'Permanentemente Ferido / Traumatizado (Duradouros)',
        summary: 'Sequelas permanentes de combate, mutações severas ou colapsos mentais.',
      },
      {
        title: 'Condenado / Atormentado / Endividado (Fardos)',
        summary: 'Fardos narrativos graves (dependência química severa usa Atormentado).',
      },
      {
        title: 'Avariado / Irreparável (Impactos de Veículo)',
        summary: 'Avariado é removido com Reparar. Irreparável (substitui Amaldiçoado) exige reconstrução ou troca.',
      },
    ],
  },
  {
    id: 'combat',
    title: 'Estados de Combate',
    icon: 'mdi-sword-cross',
    items: [
      {
        title: 'No Controle',
        summary: 'Você detém a iniciativa e dita o ritmo do confronto.',
        details:
          'Movimentos proativos: Atacar, Ganhar Terreno, Tomar Ação Decisiva (rolagem de progresso para encerrar).',
      },
      {
        title: 'Em Apuros',
        summary: 'Você está na defensiva, encurralado ou reagindo a uma ameaça imediata.',
        details:
          'Movimentos reativos: Confrontar, Reagir Sob Fogo, Suportar Ferimentos / Estresse / Contaminação.',
      },
    ],
  },
  {
    id: 'ranks',
    title: 'Ranques de Propósito, Combate e Contaminação',
    icon: 'mdi-chart-timeline-variant',
    items: [
      {
        title: 'Problemático',
        summary: 'Propósito/Combate: 3 caixas (12 marcas) | Dano: 1 | Contaminação: 1 marca.',
      },
      {
        title: 'Perigoso',
        summary: 'Propósito/Combate: 2 caixas (8 marcas) | Dano: 2 | Contaminação: 2 marcas.',
      },
      {
        title: 'Formidável',
        summary: 'Propósito/Combate: 1 caixa (4 marcas) | Dano: 3 | Contaminação: 1 caixa (4m).',
      },
      {
        title: 'Extremo',
        summary: 'Propósito/Combate: 2 marcas (½ caixa) | Dano: 4 | Contaminação: 2 caixas (8m).',
      },
      {
        title: 'Épico',
        summary: 'Propósito/Combate: 1 marca (¼ caixa) | Dano: 5 | Contaminação: 3 caixas (12m).',
      },
    ],
  },
];

export function getReferenceSections(locale?: AppLocale): IReferenceSection[] {
  return locale === 'en-US' ? REFERENCE_EN : REFERENCE_PT;
}
