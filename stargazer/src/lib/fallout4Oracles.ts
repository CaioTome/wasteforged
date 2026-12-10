import { d } from 'src/lib/roll';

export interface IFo4OracleRow {
  floor: number;
  ceiling: number;
  result: string;
  markerId?: string;
}

export interface IFo4RollResult {
  roll: number;
  text: string;
  chain?: string[];
  markerId?: string;
}

export const FO4_DISCOVERY: IFo4OracleRow[] = [
  { floor: 1, ceiling: 4, result: 'Pista direta do seu Propósito' },
  { floor: 5, ceiling: 9, result: 'Abrigo seguro e protegido da radiação' },
  { floor: 10, ceiling: 12, result: 'Aliado ou nova Conexão' },
  { floor: 13, ceiling: 17, result: 'Estoque de provisões e suprimentos intactos' },
  { floor: 18, ceiling: 20, result: 'Especialista ou médico amigável' },
  { floor: 21, ceiling: 24, result: 'Novo gancho de missão' },
  { floor: 25, ceiling: 27, result: 'Água pura / fonte limpa' },
  { floor: 28, ceiling: 32, result: 'Posto de facção aliada/neutra' },
  { floor: 33, ceiling: 36, result: 'Holotape ou terminal útil' },
  { floor: 37, ceiling: 41, result: 'Rota segura ou atalho livre' },
  { floor: 42, ceiling: 45, result: 'Caravana com troca e rumores' },
  { floor: 46, ceiling: 50, result: 'Oficina ou equipamento intacto' },
  { floor: 51, ceiling: 53, result: 'Gerador ou sistema com energia' },
  { floor: 54, ceiling: 58, result: 'Sobreviventes pacíficos' },
  { floor: 59, ceiling: 63, result: 'Sinal de rádio amigável/útil' },
  { floor: 64, ceiling: 68, result: 'Robô pacífico com informações' },
  { floor: 69, ceiling: 72, result: 'Favor ou dívida de gratidão' },
  { floor: 73, ceiling: 77, result: 'Registro valioso do pré-guerra' },
  { floor: 78, ceiling: 82, result: 'Posição elevada / ponto de vigia' },
  { floor: 83, ceiling: 87, result: 'Refúgio oculto / passagem segura' },
  { floor: 88, ceiling: 92, result: 'Sinal de esperança / renascimento' },
  { floor: 93, ceiling: 96, result: 'Segredo relevante p/ Facção' },
  { floor: 97, ceiling: 100, result: 'Role duas vezes' },
];

export const FO4_CHAOS: IFo4OracleRow[] = [
  { floor: 1, ceiling: 4, result: 'Experimento macabro / horror' },
  { floor: 5, ceiling: 9, result: 'Inimigos com vantagem' },
  { floor: 10, ceiling: 12, result: 'Agente / Synth infiltrado' },
  { floor: 13, ceiling: 17, result: 'Armadilhas ou campo minado' },
  { floor: 18, ceiling: 20, result: 'Complicação ligada ao seu Propósito' },
  { floor: 21, ceiling: 24, result: 'Radiação extrema no local' },
  { floor: 25, ceiling: 27, result: 'Sinal falso (isca de perigo)' },
  { floor: 28, ceiling: 32, result: 'Inimigos' },
  { floor: 33, ceiling: 36, result: 'Cadáveres de batalha recente' },
  { floor: 37, ceiling: 41, result: 'Local tomado por força rival' },
  { floor: 42, ceiling: 45, result: 'Verdade sombria em terminal' },
  { floor: 46, ceiling: 50, result: 'Estrutura instável / desabando' },
  { floor: 51, ceiling: 53, result: 'Sobrevivente traidor ou louco' },
  { floor: 54, ceiling: 58, result: 'Inimigos' },
  { floor: 59, ceiling: 63, result: 'Gás tóxico, doença ou escassez' },
  { floor: 64, ceiling: 68, result: 'Fogo cruzado (2× Facções)' },
  { floor: 69, ceiling: 72, result: 'Segurança autônoma hostil' },
  { floor: 73, ceiling: 77, result: 'Tempestade radioativa ou incêndio' },
  { floor: 78, ceiling: 82, result: 'Inimigos' },
  { floor: 83, ceiling: 87, result: 'Comunidade em pânico / cerco' },
  { floor: 88, ceiling: 92, result: 'Inimigos com desvantagem' },
  { floor: 93, ceiling: 96, result: 'Segredo cobiçado por rivais' },
  { floor: 97, ceiling: 100, result: 'Anomalia bizarra (Ermo insólito)' },
];

export const FO4_PLACES: IFo4OracleRow[] = [
  { floor: 1, ceiling: 5, result: 'Refúgio da Vault-Tec', markerId: 'vault' },
  { floor: 6, ceiling: 10, result: 'Estação de metrô / túnel', markerId: 'metro' },
  { floor: 11, ceiling: 15, result: 'Assentamento ou vila', markerId: 'settlement' },
  { floor: 16, ceiling: 20, result: 'Fábrica, usina ou refinaria', markerId: 'factory' },
  { floor: 21, ceiling: 25, result: 'Base militar / posto avançado', markerId: 'military-base' },
  { floor: 26, ceiling: 30, result: 'Hospital, clínica ou lab.', markerId: 'hospital' },
  { floor: 31, ceiling: 35, result: 'Escola, univ. ou biblioteca', markerId: 'school' },
  { floor: 36, ceiling: 40, result: 'Supermercado ou loja', markerId: 'market' },
  { floor: 41, ceiling: 45, result: 'Ferrovia, doca ou estaleiro', markerId: 'railway' },
  { floor: 46, ceiling: 50, result: 'Rodovia, viaduto ou comboio', markerId: 'highway' },
  { floor: 51, ceiling: 55, result: 'Pântano ou área alagada', markerId: 'swamp' },
  { floor: 56, ceiling: 60, result: 'Floresta ou mata mutante', markerId: 'forest' },
  { floor: 61, ceiling: 65, result: 'Museu / monumento pré-guerra', markerId: 'museum' },
  { floor: 66, ceiling: 70, result: 'Torre de rádio ou antena', markerId: 'radio-tower' },
  { floor: 71, ceiling: 75, result: 'Posto Red Rocket / oficina', markerId: 'red-rocket' },
  { floor: 76, ceiling: 80, result: 'Parque ou praça aberta', markerId: 'cemetery' },
  { floor: 81, ceiling: 85, result: 'Fazenda ou celeiro', markerId: 'farm' },
  { floor: 86, ceiling: 90, result: 'Bunker / abrigo subterrâneo', markerId: 'bunker' },
  { floor: 91, ceiling: 95, result: 'Subúrbio / prédio em ruínas', markerId: 'suburb' },
  { floor: 96, ceiling: 100, result: 'Estrutura incomum / anômala', markerId: 'radiation' },
];

export const FO4_COMMON_ENEMIES: IFo4OracleRow[] = [
  { floor: 1, ceiling: 50, result: 'Humanos (rolar Facção)' },
  { floor: 51, ceiling: 60, result: 'Super Mutantes' },
  { floor: 61, ceiling: 70, result: 'Fauna ou flora mutante' },
  { floor: 71, ceiling: 80, result: 'Robôs / Relíquias corrompidas' },
  { floor: 81, ceiling: 90, result: 'Necróticos (Feral Ghouls)' },
  { floor: 91, ceiling: 100, result: '→ Rolar Inimigos Lendários' },
];

export const FO4_LEGENDARY_ENEMIES: IFo4OracleRow[] = [
  { floor: 1, ceiling: 10, result: 'Destroçador (Deathclaw)' },
  { floor: 11, ceiling: 20, result: 'Rainha Mirelurk' },
  { floor: 21, ceiling: 30, result: 'Mirelurk Rei / Rainha Chamuscada' },
  { floor: 31, ceiling: 40, result: 'Behemoth Super Mutante' },
  { floor: 41, ceiling: 50, result: 'Robô Sentinela (Sentry Bot)' },
  { floor: 51, ceiling: 60, result: 'Humanoide lendário (Courser / Líder)' },
  { floor: 61, ceiling: 70, result: 'Assaultron Dominator' },
  { floor: 71, ceiling: 80, result: 'Nebuloso Rastejante (Fog Crawler)' },
  { floor: 81, ceiling: 90, result: 'Ermitão Gigante (Hermit Crab)' },
  { floor: 91, ceiling: 100, result: 'Garra-Jacaré (Gatorclaw)' },
];

export const FO4_HUMAN_FACTIONS: IFo4OracleRow[] = [
  { floor: 1, ceiling: 10, result: 'Irmandade do Aço', markerId: 'bos' },
  { floor: 11, ceiling: 20, result: 'Instituto (disfarçado)', markerId: 'institute' },
  { floor: 21, ceiling: 30, result: 'Ferrovia (Railroad)', markerId: 'railroad' },
  { floor: 31, ceiling: 40, result: 'Os Minutemen', markerId: 'minutemen' },
  { floor: 41, ceiling: 50, result: 'Filhos do Átomo', markerId: 'radiation' },
  { floor: 51, ceiling: 100, result: 'Saqueadores (Raiders)', markerId: 'raider-camp' },
];

export const FO4_COMMON_MISSIONS: IFo4OracleRow[] = [
  { floor: 1, ceiling: 10, result: 'Extermínio' },
  { floor: 11, ceiling: 20, result: 'Resgate' },
  { floor: 21, ceiling: 30, result: 'Investigar' },
  { floor: 31, ceiling: 40, result: 'Coletar / Recuperar' },
  { floor: 41, ceiling: 50, result: 'Escolta' },
  { floor: 51, ceiling: 60, result: 'Sabotagem / Destruição' },
  { floor: 61, ceiling: 70, result: 'Defender assentamento' },
  { floor: 71, ceiling: 80, result: 'Reconhecimento / Exploração' },
  { floor: 81, ceiling: 90, result: 'Entrega / Rota de comércio' },
  { floor: 91, ceiling: 100, result: 'Caçada / Alvo específico' },
];

export const FO4_WASTELAND_EVENTS: IFo4OracleRow[] = [
  { floor: 1, ceiling: 5, result: 'Complicação grave' },
  { floor: 6, ceiling: 10, result: 'Tempestade Radioativa', markerId: 'radiation' },
  { floor: 11, ceiling: 20, result: '→ Lugar + Descoberta' },
  { floor: 21, ceiling: 25, result: 'Corpo morto recentemente' },
  { floor: 26, ceiling: 30, result: 'Falha de equipamento' },
  { floor: 31, ceiling: 35, result: '2 grupos em conflito (Facção 2×)' },
  { floor: 36, ceiling: 40, result: 'Novo sinal de rádio', markerId: 'radio-signal' },
  { floor: 41, ceiling: 45, result: 'Passar em perigo' },
  { floor: 46, ceiling: 50, result: 'Caravana na estrada', markerId: 'vehicle' },
  { floor: 51, ceiling: 55, result: 'Pequeno assentamento', markerId: 'settlement' },
  { floor: 56, ceiling: 60, result: 'Emboscada (Inimigos Comuns)', markerId: 'raider-camp' },
  { floor: 61, ceiling: 65, result: 'Inimigos avistados à distância' },
  { floor: 66, ceiling: 70, result: '→ Lugar + Caos' },
  { floor: 71, ceiling: 80, result: '→ Lugar (neutro)' },
  { floor: 81, ceiling: 85, result: 'Inimigo isolado (Inimigos Comuns)' },
  { floor: 86, ceiling: 90, result: 'Patrulha / grupo (Inimigos Comuns)' },
  { floor: 91, ceiling: 95, result: 'Viajante solitário' },
  { floor: 96, ceiling: 100, result: 'Oportunidade inesperada' },
];

export const FO4_CLIMATE_CONDITIONS: string[] = [
  'Tempestade Radioativa (céu verde-ácido, relâmpagos de radiação)',
  'Nevoeiro Tóxico denso (visibilidade reduzida, radiação leve)',
  'Chuva Ácida intermitente (corrosão de sucata e abrigo obrigatório)',
  'Céu Limpo e Seco (poeira cinzenta ao vento, boa visibilidade)',
  'Nuvens de Cinzas e Fumaça (cheiro de ozônio e incêndio distante)',
  'Vento Cortante do Mar Reluzente (rajadas de radiação periódicas)',
  'Noite Gelada e Silenciosa (predadores noturnos ativos)',
  'Calor Escaldante e Ar Estagnado (escassez de água potável)',
];

export const FO4_REGION_NAMES: string[] = [
  'Commonwealth — Setor Noroeste',
  'Ruínas de Boston Central',
  'Cambridge & Bacia do Rio Charles',
  'Mar Reluzente (Epicentro)',
  'Fronteira de Concord & Lexington',
  'Pântanos do Sul & Quincy',
  'Costa de Salem & Far Harbor',
  'Corredor Rodoviário de Natick',
  'Vale Industrial de Corvega',
  'Parque Nacional de Nuka-World',
  'Terras Baldias de Malden',
  'Docas & Estaleiro de Charlestown',
];

export const FO4_CARAVAN_TYPES: string[] = [
  'Caravana Brahma com escolta mercenária',
  'Patrulha em Vertibird da Irmandade',
  'Comboio blindado de sucata e água',
  'Corvega modificado por saqueadores',
  'Batedores a pé com cão de guarda',
  'Caminhão-oficina de mercadores itinerantes',
  'Esquadrão motorizado de reconhecimento',
  'Transporte de prisioneiros ou reféns',
];

export const FO4_CARAVAN_NAMES: string[] = [
  'Caravana Bunker Hill',
  'Comboio da Rota 95',
  'Vertibird VB-02 "Gavião"',
  'Expresso de Diamond City',
  'Patrulha Ferro-Velho',
  'Caravana do Velho Joe',
  'Batedores de Goodneighbor',
  'Escolta do Castelo',
];

export const FO4_VAULT_EXPERIMENTS: string[] = [
  'Isolamento social prolongado com racionamento artificial',
  'Criogenia em massa sem aviso aos moradores',
  'Monitoramento de exposição controlada a baixas doses de radiação',
  'Divisão em castas sob vigilância constante do Supervisor',
  'Substituição gradual de funções humanas por robôs Mr. Handy',
  'Simulação de combate contínuo e testes de obediência',
  'Cultivo experimental de flora mutante em estufa selada',
  'Banco genético pré-guerra e arquivo de holotapes classificados',
];

export function rollFo4Table(table: IFo4OracleRow[], forcedRoll?: number): IFo4RollResult {
  const roll = forcedRoll ?? d(100);
  const row = table.find((r) => roll >= r.floor && roll <= r.ceiling) || table[table.length - 1];
  return {
    roll,
    text: row.result,
    markerId: row.markerId,
  };
}

export function rollFo4HumanFaction(allowDisguise = true): IFo4RollResult {
  const base = rollFo4Table(FO4_HUMAN_FACTIONS);
  if (allowDisguise && base.roll >= 11 && base.roll <= 20) {
    // Instituto: rerrolar para definir disfarce (evitando cair no próprio Instituto)
    let disguise = rollFo4Table(FO4_HUMAN_FACTIONS);
    let guard = 0;
    while (disguise.roll >= 11 && disguise.roll <= 20 && guard < 6) {
      disguise = rollFo4Table(FO4_HUMAN_FACTIONS);
      guard++;
    }
    return {
      roll: base.roll,
      text: `Instituto (disfarçado de ${disguise.text})`,
      chain: [`Disfarce (${disguise.roll}): ${disguise.text}`],
      markerId: 'institute',
    };
  }
  return base;
}

export function rollFo4CommonEnemy(): IFo4RollResult {
  const base = rollFo4Table(FO4_COMMON_ENEMIES);
  if (base.roll <= 50) {
    const fac = rollFo4HumanFaction(true);
    return {
      roll: base.roll,
      text: `Humanos — ${fac.text}`,
      chain: [`Facção (${fac.roll}): ${fac.text}`, ...(fac.chain || [])],
      markerId: fac.markerId,
    };
  }
  if (base.roll >= 91) {
    const leg = rollFo4Table(FO4_LEGENDARY_ENEMIES);
    return {
      roll: base.roll,
      text: `Inimigo Lendário: ${leg.text}`,
      chain: [`Lendário (${leg.roll}): ${leg.text}`],
      markerId: 'cave',
    };
  }
  return base;
}

export function rollFo4Discovery(): IFo4RollResult {
  const base = rollFo4Table(FO4_DISCOVERY);
  if (base.roll >= 97) {
    const a = rollFo4Table(FO4_DISCOVERY, d(96));
    const b = rollFo4Table(FO4_DISCOVERY, d(96));
    return {
      roll: base.roll,
      text: `${a.text} + ${b.text}`,
      chain: [`Descoberta 1 (${a.roll}): ${a.text}`, `Descoberta 2 (${b.roll}): ${b.text}`],
    };
  }
  if (base.roll >= 21 && base.roll <= 24) {
    const mission = rollFo4Table(FO4_COMMON_MISSIONS);
    return {
      roll: base.roll,
      text: `${base.text}: ${mission.text}`,
      chain: [`Missão (${mission.roll}): ${mission.text}`],
    };
  }
  return base;
}

export function rollFo4Chaos(): IFo4RollResult {
  const base = rollFo4Table(FO4_CHAOS);
  if (base.text.startsWith('Inimigos')) {
    const enemy = rollFo4CommonEnemy();
    return {
      roll: base.roll,
      text: `${base.text}: ${enemy.text}`,
      chain: [`Inimigos (${enemy.roll}): ${enemy.text}`, ...(enemy.chain || [])],
      markerId: enemy.markerId,
    };
  }
  if (base.roll >= 64 && base.roll <= 68) {
    const f1 = rollFo4HumanFaction(true);
    const f2 = rollFo4HumanFaction(true);
    return {
      roll: base.roll,
      text: `Fogo cruzado: ${f1.text} vs. ${f2.text}`,
      chain: [`Facção A (${f1.roll}): ${f1.text}`, `Facção B (${f2.roll}): ${f2.text}`],
    };
  }
  return base;
}

export function rollFo4Place(): IFo4RollResult {
  return rollFo4Table(FO4_PLACES);
}

export function rollFo4PlaceWithDiscovery(): IFo4RollResult {
  const place = rollFo4Place();
  const disc = rollFo4Discovery();
  return {
    roll: place.roll,
    text: `${place.text} — ${disc.text}`,
    chain: [`Lugar (${place.roll}): ${place.text}`, `Descoberta (${disc.roll}): ${disc.text}`, ...(disc.chain || [])],
    markerId: place.markerId,
  };
}

export function rollFo4PlaceWithChaos(): IFo4RollResult {
  const place = rollFo4Place();
  const chaos = rollFo4Chaos();
  return {
    roll: place.roll,
    text: `${place.text} — ${chaos.text}`,
    chain: [`Lugar (${place.roll}): ${place.text}`, `Caos (${chaos.roll}): ${chaos.text}`, ...(chaos.chain || [])],
    markerId: place.markerId,
  };
}

export function rollFo4WastelandEvent(): IFo4RollResult {
  const base = rollFo4Table(FO4_WASTELAND_EVENTS);
  if (base.roll >= 11 && base.roll <= 20) {
    const combo = rollFo4PlaceWithDiscovery();
    return {
      roll: base.roll,
      text: `Lugar + Descoberta: ${combo.text}`,
      chain: combo.chain,
      markerId: combo.markerId,
    };
  }
  if (base.roll >= 31 && base.roll <= 35) {
    const f1 = rollFo4HumanFaction(true);
    const f2 = rollFo4HumanFaction(true);
    return {
      roll: base.roll,
      text: `Conflito: ${f1.text} vs. ${f2.text}`,
      chain: [`Facção 1 (${f1.roll}): ${f1.text}`, `Facção 2 (${f2.roll}): ${f2.text}`],
      markerId: 'raider-camp',
    };
  }
  if (base.roll >= 56 && base.roll <= 60) {
    const enemy = rollFo4CommonEnemy();
    return {
      roll: base.roll,
      text: `Emboscada: ${enemy.text}`,
      chain: [`Inimigos (${enemy.roll}): ${enemy.text}`, ...(enemy.chain || [])],
      markerId: enemy.markerId || 'raider-camp',
    };
  }
  if (base.roll >= 66 && base.roll <= 70) {
    const combo = rollFo4PlaceWithChaos();
    return {
      roll: base.roll,
      text: `Lugar + Caos: ${combo.text}`,
      chain: combo.chain,
      markerId: combo.markerId,
    };
  }
  if (base.roll >= 71 && base.roll <= 80) {
    const place = rollFo4Place();
    return {
      roll: base.roll,
      text: `Lugar: ${place.text}`,
      chain: [`Lugar (${place.roll}): ${place.text}`],
      markerId: place.markerId,
    };
  }
  if (base.roll >= 81 && base.roll <= 90) {
    const enemy = rollFo4CommonEnemy();
    return {
      roll: base.roll,
      text: `${base.text.replace(/\s*\(Inimigos Comuns\)/, '')}: ${enemy.text}`,
      chain: [`Inimigos (${enemy.roll}): ${enemy.text}`, ...(enemy.chain || [])],
      markerId: enemy.markerId,
    };
  }
  return base;
}
