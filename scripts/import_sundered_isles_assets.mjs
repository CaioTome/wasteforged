#!/usr/bin/env node
/**
 * Imports all missing official Sundered Isles assets (38 from @datasworn/sundered-isles
 * CC BY 4.0 + 1 Incidental Vehicle "Sailing Ship" from sundered-isles-assets.pdf)
 * into dataforged/src/starforged/{assets.json, dataforged.json, dataforged.pt-br.json}.
 *
 * Uses strictly Gume / Coração / Ferro / Sombra / Centelha in PT-BR.
 * Idempotent: re-running updates existing imported SI entries without duplicating.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DF_DIR = path.join(ROOT, 'dataforged', 'src', 'starforged');
const EN_PATH = path.join(DF_DIR, 'dataforged.json');
const PT_PATH = path.join(DF_DIR, 'dataforged.pt-br.json');
const ASSETS_PATH = path.join(DF_DIR, 'assets.json');

// Default Datasworn Sundered Isles JSON path (can be overridden via argv[2])
const DEFAULT_SI_PATHS = [
  process.argv[2],
  path.join(ROOT, 'node_modules', '@datasworn', 'sundered-isles', 'json', 'sundered_isles.json'),
  '/home/caio/.gemini/antigravity/brain/b70f61e4-76c1-4b2b-b67d-cf1f7387fea6/scratch/datasworn-si/package/json/sundered_isles.json',
].filter(Boolean);

const siJsonPath = DEFAULT_SI_PATHS.find((p) => fs.existsSync(p));
if (!siJsonPath) {
  console.error('ERROR: Could not locate sundered_isles.json. Pass its path as argv[2].');
  process.exit(1);
}

const siData = JSON.parse(fs.readFileSync(siJsonPath, 'utf8'));
const enData = JSON.parse(fs.readFileSync(EN_PATH, 'utf8'));
const ptData = JSON.parse(fs.readFileSync(PT_PATH, 'utf8'));
const assetsOnly = JSON.parse(fs.readFileSync(ASSETS_PATH, 'utf8'));

// Build valid Dataforged move/oracle link lookup from EN dataset
const moveIdBySlug = new Map();
for (const cat of enData['Move Categories'] || []) {
  for (const m of cat.Moves || []) {
    const slug = m.$id.toLowerCase().replace(/^starforged\/moves\//, '');
    moveIdBySlug.set(slug, m.$id);
  }
}

const oracleIdBySlug = new Map();
function indexOracles(nodes) {
  for (const n of nodes || []) {
    if (n.$id) {
      const slug = n.$id.toLowerCase().replace(/^starforged\/oracles\//, '');
      oracleIdBySlug.set(slug, n.$id);
    }
    if (n.Oracles) indexOracles(n.Oracles);
    if (n.Categories) indexOracles(n.Categories);
  }
}
indexOracles(enData['Oracle Categories']);

function convertDataswornLinks(text) {
  if (!text) return text;
  return text.replace(/\[([^\]]+)\]\((datasworn:[^)]+)\)/g, (_match, label, uri) => {
    // e.g. datasworn:move:starforged/combat/strike -> Starforged/Moves/Combat/Strike
    const moveMatch = uri.match(/^datasworn:move:starforged\/(.+)$/);
    if (moveMatch) {
      const mapped = moveIdBySlug.get(moveMatch[1].toLowerCase());
      if (mapped) return `[${label}](${mapped})`;
    }
    const moveOracleMatch = uri.match(/^datasworn:move\.oracle_rollable:starforged\/([^.]+)\./);
    if (moveOracleMatch) {
      const mapped = moveIdBySlug.get(moveOracleMatch[1].toLowerCase());
      if (mapped) return `[${label}](${mapped})`;
    }
    const oracleMatch = uri.match(/^datasworn:oracle_rollable:(?:starforged|sundered_isles)\/(.+)$/);
    if (oracleMatch) {
      const mapped = oracleIdBySlug.get(oracleMatch[1].toLowerCase());
      if (mapped) return `[${label}](${mapped})`;
    }
    return `**${label}**`;
  });
}

const CATEGORY_MAP = {
  command_vehicle: { enName: 'Command Vehicle', idPrefix: 'Starforged/Assets/Command_Vehicle', color: '#824b60', shared: true },
  module: { enName: 'Module', idPrefix: 'Starforged/Assets/Module', color: '#7f5a90', shared: true },
  support_vehicle: { enName: 'Support Vehicle', idPrefix: 'Starforged/Assets/Support_Vehicle', color: '#495790', shared: true },
  path: { enName: 'Path', idPrefix: 'Starforged/Assets/Path', color: '#3f7372', shared: false },
  companion: { enName: 'Companion', idPrefix: 'Starforged/Assets/Companion', color: '#5b8266', shared: false },
  deed: { enName: 'Deed', idPrefix: 'Starforged/Assets/Deed', color: '#8f6b48', shared: false },
};

function toPascalId(name) {
  return name
    .replace(/['’]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

const INPUT_LABEL_PT = {
  Name: 'Nome',
  'Linked Stat': 'Atributo Vinculado',
  Form: 'Forma',
  Field: 'Campo de Estudo',
};

const METER_NAME_PT = {
  Health: 'Saúde',
  Integrity: 'Integridade',
  Hull: 'Casco',
  Air: 'Ar',
};

const STATE_NAME_PT = {
  Broken: 'Quebrado',
  Battered: 'Avariado',
  Cursed: 'Amaldiçoado',
  'Out of Action': 'Fora de Ação',
};

// Complete, idiomatic PT-BR translations for all 38 missing Sundered Isles assets + Sailing Ship
// Strictly uses: Gume / Coração / Ferro / Sombra / Centelha
const PT_TRANSLATIONS = {
  Albatross: {
    name: 'Albatroz',
    abilities: [
      'Seu companheiro albatroz traz boa sorte, mas o destino dele está ligado ao seu. Quando você estiver no mar, aumente seu reinício de ímpeto em 1. Se o albatroz for morto, descarte este ativo e sofra um impacto permanente.',
      'Quando o albatroz voar à frente da sua embarcação ou pousar no mastro enquanto você faz [Concluir uma Expedição](Starforged/Moves/Exploration/Finish_an_Expedition), a sorte dele está ao seu lado. Você pode rerrolar um dado de desafio.',
      'Quando você fizer [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) no mar pedindo uma dádiva favorável ao espírito encarnado pelo albatroz, você pode rolar +saúde dele. Se o fizer, receba +1 de ímpeto em um acerto. Em um sucesso forte com par, marque também 1 traço na sua trilha de legado de vínculos ao aprofundar sua conexão com seu companheiro.',
    ],
  },
  'Chattering Skull': {
    name: 'Crânio Tagarela',
    abilities: [
      'Este crânio animado não usa um medidor de saúde, mas é tão vulnerável à destruição ou perda quanto qualquer objeto. Quando você fizer um movimento na presença dele, adicione um dado amaldiçoado (d10) à rolagem. Se esse dado cair em 10, você obtém percepção da tagarelice incessante do crânio conforme abaixo:\n\n* Se você rolou uma falha, rerrole todos os dados. Se falhar novamente, o crânio o leva pelo caminho errado.\n* Se você rolou um acerto, receba +1 de ímpeto e some +1 no seu próximo movimento relacionado.',
      'Quando você rolar um par com 10 no dado amaldiçoado, você descobre um aspecto surpreendente ou terrível da história ou natureza do crânio; marque 1 caixa na sua trilha de legado de vínculos.',
      'Uma vez por situação, quando você fizer um movimento contra um inimigo, obstáculo ou mistério sobrenatural, você pode usar o valor do dado amaldiçoado no lugar do seu dado de ação.',
    ],
  },
  Dolphin: {
    name: 'Golfinho',
    abilities: [
      'Seu companheiro golfinho é um amigo prestativo, mas frequentemente errante. Quando você chamar o golfinho, role +coração. Em um acerto, ele aparece e permanecerá na área por uma ou duas horas. Você pode (apenas uma vez) rerrolar quaisquer dados em um movimento para superar um obstáculo ou perigo com a ajuda dele. Em um sucesso forte, receba também +2 de ímpeto. Em uma falha, ele está longe ou incapaz de responder; faça [Pagar o Preço](Starforged/Moves/Fate/Pay_the_Price).',
      'Quando você fizer um movimento para detectar ou escapar de uma ameaça enquanto nada na companhia do golfinho, role +saúde dele e receba +1 de ímpeto em um acerto.',
      'Quando você fizer [Empreender uma Expedição](Starforged/Moves/Exploration/Undertake_an_Expedition) e obtiver uma falha com par, você pode imaginar o golfinho surgindo espontaneamente para guiá-lo para fora do perigo. Se o fizer, rerrole ambos os dados de desafio.',
    ],
  },
  Dragon: {
    name: 'Dragão',
    abilities: [
      'Seu companheiro dragão afasta problemas. Quando você fizer [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) deixando-o vagar livremente, role +saúde dele. Você deve fazer [Sacrificar Recursos](Starforged/Moves/Suffer/Sacrifice_Resources) (-1) cerca de uma vez por dia para saciar seu apetite feroz; caso contrário, faça o movimento [Companheiro Sofre um Golpe](Starforged/Moves/Suffer/Companion_Takes_a_Hit) (-2).',
      'O dragão aceita você como cavaleiro. Ele voa sob sua direção e ataca seus inimigos com presas, cauda, garras e sopro flamejante. Quando você fizer um movimento da sela para liderar uma expedição ou usar o dragão como arma, você pode rolar +saúde dele. Se então rolar 1 ou 2 no dado de ação, o dragão deve suportar o impacto de qualquer custo ou contra-ataque.',
      'Quando você fizer o movimento [Companheiro Sofre um Golpe](Starforged/Moves/Suffer/Companion_Takes_a_Hit), receba +1 de ímpeto em um sucesso forte.',
    ],
  },
  'Jungle Cat': {
    name: 'Felino da Selva',
    abilities: [
      'Seu companheiro felino da selva salta para o combate ao seu lado. Quando você fizer [Atacar](Starforged/Moves/Combat/Strike) com a ajuda do felino, ou fizer um movimento para intimidar seus inimigos, some +1. Se você fizer [Confrontar](Starforged/Moves/Combat/Clash), receba +1 de ímpeto em um acerto.',
      'O felino da selva guia o caminho em jornadas terrestres traiçoeiras. Quando você fizer [Empreender uma Expedição](Starforged/Moves/Exploration/Undertake_an_Expedition) por terras selvagens, some +1. Em um sucesso forte com par, o felino o guia até uma oportunidade que passaria despercebida; imagine o que você encontra e receba +2 de ímpeto.',
      'Quando você fizer [Suportar Estresse](Starforged/Moves/Suffer/Endure_Stress) na companhia do felino da selva, ou fizer [Alentar](Starforged/Moves/Recover/Hearten) na companhia dele, some +1. Em um sucesso forte com par, você encontra inspiração ou consolo; receba +ímpeto igual à saúde dele.',
    ],
  },
  Monkey: {
    name: 'Macaco',
    abilities: [
      'Seu companheiro macaco arruma suas próprias encrencas. Uma vez por situação, quando você obtiver uma falha, você pode sofrer o custo imaginando o macaco causando travessuras ou se metendo em perigo. Se o fizer, role +saúde dele. Em um sucesso forte, o macaco involuntariamente vira a situação a seu favor; receba +2 de ímpeto. Em um sucesso fraco, ele fornece uma distração ou pequeno benefício; receba +1 de ímpeto. Em uma falha, ele enfrenta seu próprio custo ou piora a situação.',
      'Quando você fizer um movimento enviando o macaco para cumprir uma tarefa envolvendo furto, infiltração ou sabotagem, role +saúde dele. Em um acerto, receba +1 de ímpeto.',
      'Quando você fizer [Reabastecer](Starforged/Moves/Recover/Resupply) pedindo ao macaco para procurar ou vasculhar, some +1.',
    ],
  },
  Parrot: {
    name: 'Papagaio',
    abilities: [
      'Seu companheiro papagaio oferece sabedoria aleatória. Quando você buscar inspiração, contexto ou direção, use seus dados de oráculo para escolher uma tabela (1–25: [Ação](Starforged/Oracles/Core/Action), 26–50: [Tema](Starforged/Oracles/Core/Theme), 51–75: [Descritor](Starforged/Oracles/Core/Descriptor), 76–100: [Foco](Starforged/Oracles/Core/Focus)). Então, role para descobrir o que seu papagaio diz. Se você conectar esse resultado à sua situação atual para obter uma nova percepção, receba +1 de ímpeto.',
      'Uma vez por combate, quando você obtiver uma falha, você pode imaginar como o papagaio surge na cena para causar uma distração oportuna. Se o fizer, transforme o resultado em um sucesso forte.',
      'O papagaio grasna um aviso quando o perigo está próximo. Quando você fizer [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger) para detectar uma ameaça, ou fizer [Entrar na Luta](Starforged/Moves/Combat/Enter_the_Fray) contra uma emboscada, some +saúde dele.',
    ],
  },
  Rat: {
    name: 'Rato',
    abilities: [
      'Seu companheiro rato mostra o caminho. Quando você fizer um movimento para fugir de um perigo a bordo de uma embarcação ou dentro de um local confinado e deixar seu rato liderar, some +saúde dele.',
      'Quando você fizer um movimento soltando o rato para causar distração ou tumulto em meio a uma multidão ou espaço público, some +1 e receba +1 de ímpeto em um acerto. Em um sucesso forte com par, ele cria um caos inesperado; receba +1 de ímpeto adicional.',
      'Você pode fazer [Explorar um Ponto de Passagem](Starforged/Moves/Exploration/Explore_a_Waypoint) (mesmo fora de uma expedição) enviando o rato para vasculhar uma área confinada promissora em busca de algo de interesse ou valor. Se o fizer, role +saúde dele. Em uma falha, os instintos dele o avisaram a tempo; você pode rerrolar um dado de desafio.',
    ],
  },
  'The Kraken': {
    name: 'O Kraken',
    requirement: 'Enquanto for seu companheiro, o Kraken não pode ser ferido.',
    abilities: [
      'Quando você invocar o Kraken, preencha um segmento de um relógio de quatro segmentos. O Kraken atenderá a um único comando para destruir ou superar qualquer inimigo ou obstáculo. Se você estiver em um combate, faça [Tomar Ação Decisiva](Starforged/Moves/Combat/Take_Decisive_Action) com um sucesso forte automático. Quando o relógio encher, faça [Consultar o Oráculo](Starforged/Moves/Fate/Ask_the_Oracle) (usando a tabela sim/não) para saber se o Kraken se volta contra você, com probabilidade 50/50. Em um sim, descarte este ativo; o Kraken agora é um inimigo épico. Em um não, limpe um segmento do relógio.',
      'Quando você fizer um movimento usando a ameaça de invocar o Kraken como barganha, some +2.',
      'Apenas uma vez, quando você fizer [Cumprir seu Voto](Starforged/Moves/Quest/Fulfill_Your_Vow) (formidável ou maior) a serviço do Kraken e obtiver um acerto, escolha um: limpe todos os segmentos do relógio, ou descarte este ativo e marque três caixas na sua trilha de legado de vínculos.',
    ],
  },
  'Old Salt': {
    name: 'Lobo do Mar',
    requirement: 'Assim que você preencher 4 caixas em cada uma das trilhas de legado de descobertas e vínculos...',
    abilities: [
      'Você está acostumado à vida no mar. Quando você zarpar após uma estadia em terra firme, receba +2 de ímpeto ou +2 de espírito, ou +1 de cada. Quando desembarcar em terra firme, faça [Perder Ímpeto](Starforged/Moves/Suffer/Lose_Momentum) (-1).',
      'Quando você fizer [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) para traçar uma rota por meio do estudo cuidadoso de correntes e clima, ou fizer [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger) a bordo para superar ou evitar um perigo ambiental como uma tempestade ou onda gigante, some +1 e receba +1 de ímpeto em um acerto.',
      'Quando você fizer um movimento para caçar, enfrentar, estudar, pacificar ou conquistar o favor de uma criatura marinha, some +1. Em um sucesso forte com par, imagine a percepção ou afinidade surpreendente que você adquire; marque 1 traço na sua trilha de legado de descobertas ou vínculos.',
    ],
  },
  'Armored Prow': {
    name: 'Proa Blindada',
    abilities: [
      'Quando você fizer [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger) ou [Reagir Sob Fogo](Starforged/Moves/Combat/React_Under_Fire) atravessando um obstáculo ou barreira, some +1. Se você fizer [Resistir a Dano](Starforged/Moves/Suffer/Withstand_Damage) como resultado dessa ação, some também +1.',
      'Quando você fizer [Atacar](Starforged/Moves/Combat/Strike) abalroando seu inimigo, escolha a força do impacto: 1, 2 ou 3. Então, some +essa quantidade. Em um sucesso forte, marque progresso. Em um sucesso fraco ou falha, além do resultado do movimento, faça [Resistir a Dano](Starforged/Moves/Suffer/Withstand_Damage) e sofra dano igual à força do impacto.',
      'Quando você fizer [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) ou [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) levando sua embarcação à velocidade de abalroamento e avançando direto contra uma ameaça, role +integridade ou +coração, o que for maior. Em um sucesso forte, receba +1 de ímpeto.',
    ],
  },
  'Chase Guns': {
    name: 'Canhões de Perseguição',
    abilities: [
      'Sua embarcação está equipada na proa e na popa com canhões poderosos. Quando você fizer [Atacar](Starforged/Moves/Combat/Strike) contra um alvo que o persegue ou foge, receba +1 de ímpeto em um sucesso forte.',
      'Uma vez por combate, quando você fizer [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) disparando seus canhões de perseguição para ajustar o alcance do alvo, some +1. Em um sucesso forte, some +1 se você imediatamente fizer [Atacar](Starforged/Moves/Combat/Strike), e continue somando +1 em cada [Atacar](Starforged/Moves/Combat/Strike) subsequente enquanto mantiver o controle. Se você obtiver um sucesso forte com par ao usar esta habilidade, você danifica um componente vital; marque progresso.',
      'Quando você fizer [Enfrentar a Derrota](Starforged/Moves/Combat/Face_Defeat) em um combate e definir um novo objetivo para escapar, você pode (apenas uma vez) imediatamente fazer [Confrontar](Starforged/Moves/Combat/Clash) disparando seus canhões de perseguição enquanto manobra para longe do inimigo; se o fizer, rerrole quaisquer dados. Em um sucesso forte, receba +2 de ímpeto.',
    ],
  },
  'Harpoon Cannon': {
    name: 'Canhão de Arpão',
    abilities: [
      'Você pode fazer [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) ou [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) disparando seu canhão de arpão em um inimigo ou ameaça grande. Em um acerto, o alvo fica preso pelo arpão. Durante a situação, se você fizer um movimento para manobrar contra, atacar ou abordar um alvo preso, some +1. Se você rolar 1 no dado de ação ao agir contra um alvo preso, o cabo se parte, rompe ou atua contra você; faça [Pagar o Preço](Starforged/Moves/Fate/Pay_the_Price) e você não recebe mais o bônus contra aquele alvo.',
      'Como acima, e se você disparar o canhão a curta distância, some +2. Se for à distância, receba +1 de ímpeto em um acerto.',
      'Quando você fizer [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) manobrando contra um alvo arpoado para enredá-lo ou atrapalhá-lo, receba +1 de ímpeto em um sucesso forte e imagine o caos resultante.',
    ],
  },
  'Improved Gunnery': {
    name: 'Artilharia Aprimorada',
    abilities: [
      'Seus conveses abrigam uma bateria intimidadora de canhões pesados. Quando você fizer [Compelir](Starforged/Moves/Adventure/Compel) ou [Entrar na Luta](Starforged/Moves/Combat/Enter_the_Fray) abrindo as portinholas de artilharia como promessa de violência, some +1 e receba +1 de ímpeto em um acerto. Em um sucesso forte com par, receba mais +1 de ímpeto.',
      'Sua tripulação bem treinada opera os canhões com eficiência letal. Quando você fizer [Atacar](Starforged/Moves/Combat/Strike), escolha um:\n\n* Fogo coordenado: Some +1 e receba +1 de ímpeto em um acerto.\n* Desencadear o inferno: Marque progresso em um acerto, mas faça [Perder Ímpeto](Starforged/Moves/Suffer/Lose_Momentum) (-1) ou [Sacrificar Recursos](Starforged/Moves/Suffer/Sacrifice_Resources) (-1).',
      'Uma vez por combate, quando você fizer [Confrontar](Starforged/Moves/Combat/Clash) comprometendo-se em uma troca de fogo de tudo ou nada, some +1, conte um sucesso fraco como sucesso forte e marque progresso em um acerto. Em uma falha, você deve sofrer uma consequência terrível.',
    ],
  },
  'Improved Hold': {
    name: 'Porão Aprimorado',
    abilities: [
      'Quando você fizer [Reabastecer](Starforged/Moves/Recover/Resupply) para obter equipamento ou provisões para o porão da embarcação, você e seus aliados recebem +1 de ímpeto para cada +2 de suprimentos obtidos por essa ação.',
      'O porão da sua embarcação conta com reservas. Quando você fizer [Sacrificar Recursos](Starforged/Moves/Suffer/Sacrifice_Resources) e os suprimentos do porão caírem para 0, role primeiro +integridade em vez de marcar despreparado. Em um sucesso forte, receba +1 de suprimentos. Em um sucesso fraco ou falha, marque despreparado.',
      'Seu porão possui compartimentos secretos. Quando a embarcação passar por uma inspeção ou busca, faça [Consultar o Oráculo](Starforged/Moves/Fate/Ask_the_Oracle) para saber se os compartimentos permanecem ocultos, com probabilidade [provável](Starforged/Moves/Fate/Ask_the_Oracle). Se a resposta for não, os inspetores ficam suspeitos, mas você pode fazer [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger) para distraí-los ou desviar sua atenção; se o fizer, rerrole quaisquer dados.',
    ],
  },
  'Improved Lookout': {
    name: 'Posto de Vigia Aprimorado',
    abilities: [
      'Enquanto o posto de vigia estiver guarnecido, você é avisado com antecedência. Quando você fizer [Empreender uma Expedição](Starforged/Moves/Exploration/Undertake_an_Expedition) (+centelha) para navegar cuidadosamente por uma rota perigosa, ou fizer [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger) para avistar uma ameaça oculta ou distante, você pode rerrolar um dado de desafio.',
      'Uma vez por situação, quando você fizer [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) estudando um avistamento ou local notável à distância, some +1 e receba +1 de ímpeto em um acerto. Em um sucesso forte com par, imagine um aspecto da situação ou vulnerabilidade do inimigo que você pode usar a seu favor; receba mais +1 de ímpeto.',
      'Quando você se deparar com uma visão rara e inspiradora e usar o posto de vigia para ter uma vista melhor, escolha um:\n\n* Ganhar percepção: receba +1 de ímpeto.\n* Ganhar inspiração: receba +1 de espírito.',
    ],
  },
  'Improved Sick Bay': {
    name: 'Enfermaria Aprimorada',
    abilities: [
      'Quando os feridos ou enfermos receberem cuidados após uma crise a bordo, role +suprimentos. Em um acerto, o atendimento é eficaz; escolha dois em um sucesso forte e um em um sucesso fraco. Em uma falha, você deve arcar com o custo; faça [Pagar o Preço](Starforged/Moves/Fate/Pay_the_Price).\n\n* Construir lealdade: Marque 1 traço na sua trilha de legado de vínculos.\n* Reerguer ânimos: Você e seus aliados recebem +1 de saúde ou +2 de ímpeto.\n* Voltar ao trabalho: Receba +1 de integridade.',
      'Quando você fizer [Curar](Starforged/Moves/Recover/Heal), reduza o custo de um sucesso fraco para -1 em vez de -2.',
      'Quando você ou um aliado marcarem o impacto permanentemente ferido, há uma chance de reverter o dano. Se você fizer [Curar](Starforged/Moves/Recover/Heal) e obtiver um sucesso forte, limpe o impacto (além dos outros benefícios do movimento). Então, imagine a cicatriz que permanece.',
    ],
  },
  'Ironclad Hull': {
    name: 'Casco Couraçado',
    abilities: [
      'Sua embarcação possui 4 de casco. Quando você fizer [Resistir a Dano](Starforged/Moves/Suffer/Withstand_Damage), pode ignorar dano até o valor do seu casco. Se o fizer, sofra -1 de casco. Com 0 de casco, marque este módulo como quebrado. Gaste 3 pontos de reparo ao fazer [Reparar](Starforged/Moves/Recover/Repair) para consertar um casco couraçado quebrado e 1 ponto para recuperar +1 de casco.',
      'Quando você fizer [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger) ou [Reagir Sob Fogo](Starforged/Moves/Combat/React_Under_Fire) deixando seu casco couraçado absorver o impacto, role +casco e receba +1 de ímpeto em um sucesso forte. Em um sucesso forte com par, você é impenetrável; receba mais +2 de ímpeto.',
      'Quando você fizer [Empreender uma Expedição](Starforged/Moves/Exploration/Undertake_an_Expedition) por águas revoltas ou baixios perigosos, pode confiar no seu casco couraçado. Se o fizer, role +casco. Você pode rerrolar o dado de ação se o valor dele for menor que o seu casco.',
    ],
  },
  'Lucky Figurehead': {
    name: 'Carranca da Sorte',
    abilities: [
      'Escolha um dos seus atributos para representar o tema da carranca. Quando você partir de um porto ou ancoradouro, pode rolar +atributo vinculado. Você não pode queimar ímpeto nessa rolagem. Em um sucesso forte, a sorte da carranca concede uma dádiva; você e seus aliados recebem +2 de ímpeto e +1 de espírito. Em um sucesso fraco, você e seus aliados recebem +1 de ímpeto. Em uma falha, a sorte está virada; você e seus aliados fazem [Perder Ímpeto](Starforged/Moves/Suffer/Lose_Momentum) (-1) e a carranca não oferece benefícios até a próxima vez que você testar sua sorte.',
      'Quando você fizer um movimento +atributo vinculado a bordo e obtiver uma falha com par, você pode rerrolar ambos os dados de desafio.',
      'Quando você precisar fazer [Resistir a Dano](Starforged/Moves/Suffer/Withstand_Damage), pode (antes ou depois de rolar) marcar este módulo como quebrado e ignorar todo o dano.',
    ],
  },
  'Rigged For Speed': {
    name: 'Aparelhado para Velocidade',
    abilities: [
      'O calado raso, velas de qualidade e tripulação treinada tornam sua embarcação veloz e ágil. Quando você fizer [Empreender uma Expedição](Starforged/Moves/Exploration/Undertake_an_Expedition) (+gume) e obtiver um sucesso forte, receba +1 de ímpeto; em um sucesso forte com 6 no dado de ação, receba +2 de ímpeto em vez de +1.',
      'Quando você fizer [Entrar na Luta](Starforged/Moves/Combat/Enter_the_Fray), escolha um (antes de rolar):\n\n* Velas de combate: Some +1 e receba +1 de ímpeto em um sucesso forte.\n* Velas cheias: Receba +2 de ímpeto em um acerto.',
      'Quando você fizer um movimento para encurtar distância, escapar de uma ameaça ou manobrar por vantagem, pode levar a tripulação e a embarcação ao limite. Se o fizer (decida após rolar), rerrole quaisquer dados e conte um sucesso fraco como sucesso forte. Então, faça [Resistir a Dano](Starforged/Moves/Suffer/Withstand_Damage) (-2).',
    ],
  },
  'Submersible Mode': {
    name: 'Modo Submersível',
    abilities: [
      'Sua embarcação pode navegar oculta abaixo da superfície. Quando você fizer um movimento contra um inimigo ou ameaça para evitar detecção, some +1. Se você fizer [Entrar na Luta](Starforged/Moves/Combat/Enter_the_Fray) emboscando um inimigo desavisado, some +1 e marque progresso em um sucesso forte.',
      'Quando você viajar submerso ao fazer [Empreender uma Expedição](Starforged/Moves/Exploration/Undertake_an_Expedition) (+sombra), você pode rerrolar o dado de ação. Em um sucesso forte com par, imagine uma característica subaquática notável. Se você então fizer [Explorar um Ponto de Passagem](Starforged/Moves/Exploration/Explore_a_Waypoint), rerrole quaisquer dados.',
      'Quando você estiver posicionado para fazer [Atacar](Starforged/Moves/Combat/Strike) um inimigo enquanto submerso, pode rolar +sombra. Se o fizer, escolha um (antes de rolar):\n\n* [Atacar](Starforged/Moves/Combat/Strike) com precisão: Rerrole quaisquer dados.\n* [Atacar](Starforged/Moves/Combat/Strike) com força: Marque progresso em um acerto.\n\nEm um sucesso forte com par, você também permanece indetectado; receba +2 de ímpeto e some +1 no seu próximo [Atacar](Starforged/Moves/Combat/Strike).',
    ],
  },
  Cannoneer: {
    name: 'Canhoneiro',
    abilities: [
      'Quando você fizer [Atacar](Starforged/Moves/Combat/Strike) usando as armas de um veículo e segurar o disparo para efeito máximo, decida a quantidade de ímpeto que arrisca (1, 2 ou 3) e some +essa quantidade. Em um sucesso forte, marque progresso. Em um sucesso fraco ou falha, faça [Perder Ímpeto](Starforged/Moves/Suffer/Lose_Momentum) igual a 1 + a quantidade arriscada (além de qualquer outro custo).',
      'Quando você fizer um movimento disparando ou dirigindo o fogo das armas de um veículo e queimar ímpeto para melhorar seu resultado, role o dado de ação. Em um 5 ou 6, não reinicie o ímpeto. Caso contrário, receba +1 de ímpeto após reiniciar.',
      'Quando você fizer [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) ou [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) preparando ou carregando munição especial para as armas de um veículo, role +suprimentos. Em um acerto, receba +1 de ímpeto. Então, na primeira vez que fizer um movimento disparando essa munição, rerrole quaisquer dados.',
    ],
  },
  Harpooner: {
    name: 'Arpoador',
    requirement: 'Se você empunhar um arpão manual...',
    abilities: [
      'Quando você fizer um movimento para arremessar ou cravar seu arpão em um alvo grande, some +1 e receba +1 de ímpeto em um acerto. Quando você fizer um movimento para atacar inimigos de tamanho humano, o arpão é uma arma poderosa porém desajeitada; some +2, mas sofra -1 de ímpeto em um sucesso fraco ou falha (além de qualquer outro custo).',
      'Quando você fizer [Atacar](Starforged/Moves/Combat/Strike) um inimigo grande em combate aproximado, pode cravar seu arpão fundo. Se o fizer, marque progresso em um acerto. Se o combate continuar e você optar por arrancar o arpão, deve fazer [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) (+ferro), obter um acerto e abrir mão de uma das escolhas concedidas por esse movimento.',
      'Quando você fizer [Reabastecer](Starforged/Moves/Recover/Resupply) caçando presas grandes, some +1 e receba +1 de suprimentos em um acerto. Em uma falha com par, sempre há um peixe maior; você atrai a atenção de uma ameaça notável.',
    ],
  },
  Musician: {
    name: 'Músico',
    abilities: [
      'Quando você fizer [Alentar](Starforged/Moves/Recover/Hearten), [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) ou [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) encorajando a si mesmo ou a outros com uma apresentação musical, some +1. Em um sucesso forte com par, marque também 1 traço na sua trilha de legado de vínculos.',
      'Quando você obtiver um acerto ao fazer [Estadiar](Starforged/Moves/Recover/Sojourn) durante sua primeira visita a uma comunidade e fizer [Alentar](Starforged/Moves/Recover/Hearten) homenageando-os com uma canção, você pode realizar um movimento de recuperação extra.',
      'Quando você sofrer ou presenciar uma perda trágica e tocar uma canção para homenagear os mortos, role +coração. Em um sucesso forte, escolha ambos. Em um sucesso fraco, escolha um. Em uma falha, a apresentação deixa você ou outros perturbados; faça [Pagar o Preço](Starforged/Moves/Fate/Pay_the_Price).\n\n* Honrar os perdidos: marque 2 traços na sua trilha de legado de vínculos.\n* Oferecer conforto ou inspiração: você e seus aliados recebem +2 de espírito ou +2 de ímpeto.',
    ],
  },
  Musketeer: {
    name: 'Mosqueteiro',
    abilities: [
      'Quando você fizer um movimento para atirar em um alvo específico à distância e obtiver uma falha, você ajusta a mira na sua presa. Na próxima vez que fizer um movimento para atirar no mesmo alvo, some +2.',
      'Quando você fizer [Confrontar](Starforged/Moves/Combat/Clash), pode tentar virar o rumo do combate com um tiro difícil, porém ousado. Se o fizer, role um dado de desafio extra e mantenha os dois maiores. Um sucesso fraco então conta como sucesso forte. Em um sucesso forte com par, marque progresso.',
      'Quando você fizer [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) avançando para combate corpo a corpo com baioneta calada, ou fizer [Reagir Sob Fogo](Starforged/Moves/Combat/React_Under_Fire) mantendo inimigos à distância ou aparando ataques aproximados com seu rifle, some +1 e receba +1 de ímpeto em um acerto.',
    ],
  },
  Peddler: {
    name: 'Mascate',
    abilities: [
      'Uma vez por visita, quando você negociar mercadorias valiosas em uma comunidade, role +centelha. Em um sucesso forte, escolha dois. Em um sucesso fraco, escolha um. Em uma falha, você faz um mau negócio; faça [Pagar o Preço](Starforged/Moves/Fate/Pay_the_Price).\n\n* Trocar por serviços: Faça um movimento de recuperação (exceto Estadiar) com sucesso forte automático.\n* Trocar por influência ou solidariedade: Marque 1 traço na sua trilha de legado de vínculos.\n* Trocar por bens ou moedas: Marque 1 traço na sua trilha de legado de missões.',
      'Como acima, e em um par, você descobre a chance de obter um recurso ou item único (em sucesso forte) ou problemático (em falha). Imagine a oportunidade. Se você garanti-la, marque 2 traços na sua trilha de legado de missões.',
      'Quando você fizer [Desenvolver Relacionamento](Starforged/Moves/Connection/Develop_Your_Relationship) com uma conexão por meio de uma troca mutuamente benéfica, marque progresso duas vezes no relacionamento.',
    ],
  },
  Pistoleer: {
    name: 'Pistoleiro',
    requirement: 'Se você empunhar um par de pistolas...',
    abilities: [
      'Quando você fizer [Entrar na Luta](Starforged/Moves/Combat/Enter_the_Fray) com pistolas em punho, ou [Batalhar](Starforged/Moves/Combat/Battle) desencadeando um turbilhão de disparos, some +1. Em um acerto, receba +2 de ímpeto.',
      'Quando você fizer [Atacar](Starforged/Moves/Combat/Strike) ou [Confrontar](Starforged/Moves/Combat/Clash) com uma rajada de tiros, você pode rolar seu dado de ação até três vezes (ou rolar três dados de ação de uma vez), mantendo o maior. Em um sucesso forte, marque progresso. Em um sucesso fraco ou falha, após resolver o resultado do ataque, faça imediatamente [Conferir seu Equipamento](Starforged/Moves/Adventure/Check_Your_Gear) para ver se ainda tem pistolas e munição prontas. Se não tiver, este ativo fica inutilizável pelo restante do combate.',
      'Quando você participar de uma negociação tensa ou hostil com suas pistolas à mostra, receba +2 de ímpeto no início da interação.',
    ],
  },
  Scattershot: {
    name: 'Escopeteiro',
    abilities: [
      'Sua escopeta está carregada com um único tiro, que você pode usar para fazer [Atacar](Starforged/Moves/Combat/Strike) ou [Confrontar](Starforged/Moves/Combat/Clash) contra um alvo grande, um grupo de inimigos aglomerados ou um oponente a curta distância. Quando o fizer, rerrole quaisquer dados. Para usar a escopeta mais de uma vez no mesmo combate, você deve primeiro obter um acerto ao fazer [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) (+gume), abrindo mão de uma das escolhas desse movimento para recarregar e preparar o próximo disparo.',
      'Quando você fizer um movimento disparando sua escopeta para danificar ou destruir um objeto inanimado, ou para criar uma distração, some +1 e receba +1 de ímpeto em um acerto.',
      'Quando você fizer [Tomar Ação Decisiva](Starforged/Moves/Combat/Take_Decisive_Action) com um disparo devastador ou exigindo rendição sob a mira da escopeta carregada, você pode rerrolar um dado de desafio.',
    ],
  },
  Scholar: {
    name: 'Erudito',
    abilities: [
      'Escolha um campo de estudo para representar sua especialidade acadêmica. Quando você fizer [Reunir Informações](Starforged/Moves/Adventure/Gather_Information) conduzindo pesquisa aprofundada dentro do seu campo de estudo, ou fizer [Alentar](Starforged/Moves/Recover/Hearten) no conforto do aprendizado dedicado, some +1 e receba +1 de ímpeto em um acerto. Em um par, você monta uma teoria esclarecedora ou perturbadora; imagine a natureza dessa revelação e marque 1 traço na sua trilha de legado de descobertas.',
      'Quando você fizer [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) ou [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) pela observação rápida de uma situação dentro do seu campo de estudo, ou fizer [Compelir](Starforged/Moves/Adventure/Compel) usando sua especialidade para falar com verdade ou lógica, some +1.',
      'Você se dedica a outra disciplina. Escolha um segundo campo de estudo.',
    ],
  },
  Shipwright: {
    name: 'Construtor Naval',
    abilities: [
      'Quando você pessoalmente fizer [Reparar](Starforged/Moves/Recover/Repair) em um veículo, ou dirigir esses reparos, receba 1 ponto de reparo extra ou +1 de ímpeto em um acerto.',
      'Você pode fazer [Entrar na Luta](Starforged/Moves/Combat/Enter_the_Fray) (+centelha) estudando a construção ou configuração de uma embarcação inimiga. Em um sucesso forte, você identifica uma vulnerabilidade ou um meio de superar as vantagens dela; imagine o que descobre e receba +2 de ímpeto. Então, apenas uma vez, você ou um aliado podem rerrolar quaisquer dados ao usar essa percepção em um movimento.',
      'Quando você fizer [Reabastecer](Starforged/Moves/Recover/Resupply) reaproveitando peças ou materiais de uma embarcação ou destroço, rerrole quaisquer dados de desafio. Em um sucesso forte com par, você pode recuperar uma capacidade daquela embarcação. Se o fizer, receba gratuitamente um ativo de módulo ou veículo de apoio, ou uma melhoria gratuita em um módulo ou veículo existente.',
    ],
  },
  Spy: {
    name: 'Espião',
    abilities: [
      'Quando você se infiltrar em um local ou evento, aumente seu reinício de ímpeto em 1 pela duração da missão.',
      'Quando você fizer [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger) ou [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) para adotar um disfarce ou estabelecer uma identidade falsa, some +1. Em um acerto, some +1 ao usar essa identidade para enganar ou influenciar outros. Se você obtiver uma falha com par ao usar uma identidade falsa, seu disfarce é desmascarado de forma completa e dramática.',
      'Quando você mentir para fazer [Criar uma Conexão](Starforged/Moves/Connection/Make_a_Connection), pode rerrolar um dado de desafio. Se você fizer [Forjar um Vínculo](Starforged/Moves/Connection/Forge_a_Bond) em um relacionamento construído sobre mentiras, escolha um:\n\n* Manter a farsa: Você pode rerrolar um dado de desafio.\n* Revelar a verdade: Em um sucesso forte, torne a recompensa de legado um ranque maior (1 caixa extra se já for épico).',
    ],
  },
  Waterborn: {
    name: 'Filho das Águas',
    abilities: [
      'Você tem afinidade com as profundezas. Pode passar longos períodos submerso sem precisar respirar e possui 5 de ar. Quando você se esforçar para fazer um movimento debaixo d’água, pode sofrer -1 de ar e somar +1. Quando seu ar chegar a 0, você deve fazer [Suportar Dano](Starforged/Moves/Suffer/Endure_Harm) (-2) antes de fazer qualquer movimento que envolva ação física. Ao retornar à superfície ou a um ambiente com ar, restaure seu ar para 5.',
      'Uma vez por incursão em ambientes subaquáticos, você pode trocar ar por ímpeto, ou vice-versa. Sofra -2 de ar e receba +2 de ímpeto, ou faça [Perder Ímpeto](Starforged/Moves/Suffer/Lose_Momentum) (-2) e receba +2 de ar.',
      'Quando você fizer um movimento para manobrar enquanto mergulha ou nada, receba +1 de ímpeto em um sucesso forte.',
    ],
  },
  Windbinder: {
    name: 'Domador dos Ventos',
    abilities: [
      'Quando você dobrar os ventos à sua vontade, role +gume. Em um sucesso forte, os ventos são favoráveis; você e seus aliados recebem +2 de ímpeto agora e somam +1 ao fazer um movimento para navegar ou manobrar. Em um sucesso fraco, os ventos são bons; receba +2 de ímpeto. Em uma falha, os ventos caprichosos são contrários; você e seus aliados fazem [Perder Ímpeto](Starforged/Moves/Suffer/Lose_Momentum) (-2) e enfrentam perigos climáticos conforme apropriado. Independentemente do resultado, os ventos se estabilizam após algumas horas.',
      'Como acima, e some +1 quando você dobrar os ventos.',
      'Uma vez por situação, você pode invocar um ciclone poderoso. Assuma uma falha automática conforme definido acima, mas cause destruição aos seus inimigos; marque progresso em uma missão relacionada ou marque progresso duas vezes em um objetivo em combate.',
    ],
  },
  Flagship: {
    name: 'Nau Capitânia',
    abilities: [
      'Sua nau capitânia marítima é armada com canhões, transporta tripulação, carga e passageiros, e pode equipar ativos de veículo de apoio e módulo. Além disso, possui até 5 de porão que atua como suprimentos para você e seus aliados ao agir ou sofrer custos relacionados a equipamentos e provisões do navio.',
      'Quando você fizer [Concluir uma Expedição](Starforged/Moves/Exploration/Finish_an_Expedition) (perigosa ou maior) em uma jornada marítima e obtiver um acerto, essa expedição fortaleceu seus laços com o navio e a tripulação. Você e seus aliados podem marcar 1 traço na trilha de legado de vínculos.',
      'Você hasteia uma bandeira distinta. Imagine o desenho dela. Uma vez por situação, quando você hastear as cores em um momento dramático, você e seus aliados recebem +1 de ímpeto.',
    ],
  },
  "Captain's Boat": {
    name: 'Lancha do Capitão',
    abilities: [
      'Seu transporte pessoal esguio e veloz pode carregar um pequeno número de tripulantes ou passageiros. Quando você fizer um movimento para fugir de um perigo, perseguir um alvo ou correr contra o tempo, some +1 e receba +1 de ímpeto em um acerto.',
      'Seu barco é armado com canhões leves. Quando você fizer [Confrontar](Starforged/Moves/Combat/Clash) disparando os canhões, pode somar +integridade. Se o fizer, receba +1 de ímpeto em um acerto, mas marque um progresso a menos.',
      'Seu barco é decorado com insígnias impressionantes ou imponentes. Quando você fizer [Garantir uma Vantagem](Starforged/Moves/Adventure/Secure_an_Advantage) buscando causar boa impressão ao chegar a um local ou evento, pode rolar +integridade. Se o fizer, receba +1 de ímpeto ou +1 de espírito em um acerto.',
    ],
  },
  'Diving Bell': {
    name: 'Sino de Mergulho',
    abilities: [
      'Seu sino de mergulho leva passageiros às profundezas em uma câmara cheia de ar. Ele oferece refúgio ao mergulhar no leito marinho ou explorar naufrágios, ruínas ou cavernas subaquáticas. Quando você partir do sino em um mergulho perigoso ou retornar ao sino após um mergulho, receba +1 de ímpeto.',
      'Seu sino de mergulho tem casco rígido. Quando você fizer [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger) para testar sua resistência contra as profundezas esmagadoras, role +integridade e some +1. Quando precisar fazer [Resistir a Dano](Starforged/Moves/Suffer/Withstand_Damage) contra pressão ou impacto, receba +1 de ímpeto ou +1 de integridade em um sucesso forte.',
      'Quando você usar o sino de mergulho para fazer [Explorar um Ponto de Passagem](Starforged/Moves/Exploration/Explore_a_Waypoint), some +1.',
    ],
  },
  'Flying Machine': {
    name: 'Máquina Voadora',
    abilities: [
      'Sua máquina voadora pode carregar você e um passageiro em missões aéreas. Quando você fizer um movimento para fazer reconhecimento ou observar do alto, some +1 e receba +1 de ímpeto em um acerto.',
      'Quando você realizar uma manobra arriscada para superar um obstáculo ou perigo, pode somar +integridade e receber +2 de ímpeto em um sucesso forte. Se o fizer, conte um sucesso fraco como falha.',
      'Quando você fizer reconhecimento aéreo ao fazer [Definir um Curso](Starforged/Moves/Exploration/Set_a_Course), some +1. Em um sucesso forte com par, você avista um local notável ou oportunidade no caminho. Marque 1 traço na sua trilha de legado de descobertas, imagine o que encontra e resolva o encontro. Então, siga para seu destino.',
    ],
  },
  Longboat: {
    name: 'Barco Longo',
    abilities: [
      'Seu barco longo transporta tripulação, passageiros e carga de e para sua embarcação principal. Quando você (ou um grupo de desembarque sob seu comando) usar a embarcação para carregar provisões ao fazer [Reabastecer](Starforged/Moves/Recover/Resupply), pode rolar +integridade. Se o fizer, receba +1 de suprimentos ou +1 de ímpeto em um acerto.',
      'Seu barco longo é reforçado para suportar tempestades, baixios e fogo de canhão. Quando você fizer [Resistir a Dano](Starforged/Moves/Suffer/Withstand_Damage) e obtiver uma falha, rerrole quaisquer dados. Quando você fizer [Reparar](Starforged/Moves/Recover/Repair) em um barco longo avariado, limpe o impacto por 1 ponto de reparo (em vez de 2).',
      'Sua tripulação é treinada para aproximação furtiva. Quando você fizer [Enfrentar Perigo](Starforged/Moves/Adventure/Face_Danger) ou [Ganhar Terreno](Starforged/Moves/Combat/Gain_Ground) usando seu barco longo para abordar uma embarcação inimiga ou desembarcar em costas hostis, some +1 e receba +1 de ímpeto em um acerto.',
    ],
  },
  'Sailing Ship': {
    name: 'Navio à Vela',
    abilities: [
      'Quando você assumir o comando deste navio, imagine sua natureza e atribua uma integridade máxima (5 para Pesado, 4 para Médio ou 3 para Leve). Se esta for sua embarcação principal, ela possui até 5 de porão que atua como suprimentos para você e seus aliados ao agir ou sofrer custos relacionados a equipamentos e provisões do navio.',
      'Este navio incidental não pode ser marcado como avariado nem amaldiçoado e não pode ser aprimorado com módulos.',
      'Se o navio for destruído, afundado, perdido, abandonado ou promovido ao status de Nau Capitânia, descarte esta carta.',
    ],
  },
};

function capLabel(s) {
  return String(s || '')
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function buildAssetPair(catKey, rawAsset) {
  const catMeta = CATEGORY_MAP[catKey];
  const enName = rawAsset.name;
  const ptSpec = PT_TRANSLATIONS[enName];
  if (!ptSpec) {
    throw new Error(`Missing PT-BR translation for Sundered Isles asset: ${enName}`);
  }

  const assetId = `${catMeta.idPrefix}/${toPascalId(enName)}`;
  const baseEn = {
    Source: {
      Title: 'Sundered Isles',
      Authors: ['Shawn Tomkin'],
      Date: '062024',
    },
    $id: assetId,
    Name: enName,
    'Asset Type': catMeta.idPrefix,
    Display: {
      Title: enName,
      Color: catMeta.color,
    },
    Usage: {
      Shared: Boolean(rawAsset.shared ?? catMeta.shared),
    },
  };

  const basePt = {
    Source: {
      Title: 'Sundered Isles',
      Authors: ['Shawn Tomkin'],
      Date: '062024',
    },
    $id: assetId,
    Name: ptSpec.name,
    'Asset Type': catMeta.idPrefix,
    Display: {
      Title: ptSpec.name,
      Color: catMeta.color,
    },
    Usage: {
      Shared: Boolean(rawAsset.shared ?? catMeta.shared),
    },
  };

  if (rawAsset.requirement) {
    baseEn.Requirement = convertDataswornLinks(rawAsset.requirement);
    basePt.Requirement = ptSpec.requirement || baseEn.Requirement;
  }

  // Inputs (asset-level options)
  if (rawAsset.options && Object.keys(rawAsset.options).length > 0) {
    const enInputs = [];
    const ptInputs = [];
    for (const [optKey, optVal] of Object.entries(rawAsset.options)) {
      const enLabel = capLabel(optVal.label || optKey);
      const ptLabel = INPUT_LABEL_PT[enLabel] || enLabel;
      const inId = `${assetId}/Inputs/${toPascalId(optKey)}`;
      enInputs.push({
        $id: inId,
        Name: enLabel,
        'Input Type': 'Text',
        Adjustable: false,
      });
      ptInputs.push({
        $id: inId,
        Name: ptLabel,
        'Input Type': 'Text',
        Adjustable: false,
      });
    }
    baseEn.Inputs = enInputs;
    basePt.Inputs = ptInputs;
  }

  // Condition Meter & States
  const ctrls = rawAsset.controls || {};
  const meterKey = ['health', 'integrity', 'hull', 'air'].find((k) => ctrls[k] && ctrls[k].max != null);
  const enStates = [];
  const ptStates = [];

  if (catKey === 'module') {
    enStates.push({ Name: 'Broken', Enabled: false, Permanent: false, 'Disables asset': true, Impact: false });
    ptStates.push({ Name: STATE_NAME_PT.Broken, Enabled: false, Permanent: false, 'Disables asset': true, Impact: false });
  }

  if (meterKey) {
    const m = ctrls[meterKey];
    const enMeterName = capLabel(m.label || meterKey);
    const ptMeterName = METER_NAME_PT[enMeterName] || enMeterName;
    const subCtrls = Object.keys(m.controls || {});
    const enConds = subCtrls.map((c) => capLabel(c.replace(/_/g, ' ')));
    const ptConds = enConds.map((c) => STATE_NAME_PT[c] || c);

    baseEn['Condition Meter'] = {
      $id: `${assetId}/Condition_Meter`,
      Name: enMeterName,
      Min: Number(m.min ?? 0),
      Max: Number(m.max),
      Value: Number(m.value ?? m.max),
      Conditions: enConds,
    };
    basePt['Condition Meter'] = {
      $id: `${assetId}/Condition_Meter`,
      Name: ptMeterName,
      Min: Number(m.min ?? 0),
      Max: Number(m.max),
      Value: Number(m.value ?? m.max),
      Conditions: enConds,
    };
  }

  if (enStates.length > 0) {
    baseEn.States = enStates;
    basePt.States = ptStates;
  }

  // Abilities
  baseEn.Abilities = rawAsset.abilities.map((ab, idx) => ({
    $id: `${assetId}/Abilities/${idx + 1}`,
    Text: convertDataswornLinks(ab.text),
    Enabled: Boolean(ab.enabled),
  }));

  basePt.Abilities = rawAsset.abilities.map((ab, idx) => ({
    $id: `${assetId}/Abilities/${idx + 1}`,
    Text: ptSpec.abilities[idx],
    Enabled: Boolean(ab.enabled),
  }));

  return { en: baseEn, pt: basePt, catEnName: catMeta.enName };
}

// Collect all 38 missing assets from @datasworn/sundered-isles
const existingIds = new Set();
for (const cat of enData['Asset Types']) {
  for (const a of cat.Assets) {
    if (a.$id) existingIds.add(a.$id);
  }
}

const existingNamesLower = new Set();
for (const cat of enData['Asset Types']) {
  for (const a of cat.Assets) {
    existingNamesLower.add(a.Name.toLowerCase());
  }
}

const pairsToUpsert = [];
for (const [catKey, catObj] of Object.entries(siData.assets)) {
  if (!CATEGORY_MAP[catKey]) continue;
  for (const rawAsset of Object.values(catObj.contents)) {
    const idCandidate = `${CATEGORY_MAP[catKey].idPrefix}/${toPascalId(rawAsset.name)}`;
    // Import if not already in base Starforged/SI dataset, OR if it's an SI entry we previously imported
    const alreadyInBase = existingNamesLower.has(rawAsset.name.toLowerCase());
    if (!alreadyInBase || existingIds.has(idCandidate)) {
      if (PT_TRANSLATIONS[rawAsset.name]) {
        pairsToUpsert.push(buildAssetPair(catKey, rawAsset));
      }
    }
  }
}

// Also add Incidental Vehicle: Sailing Ship (from sundered-isles-assets.pdf) under Support Vehicle
const sailingShipRaw = {
  name: 'Sailing Ship',
  shared: true,
  options: { name: { label: 'name' } },
  controls: { integrity: { label: 'integrity', min: 0, max: 5, value: 5, controls: {} } },
  abilities: [
    {
      enabled: true,
      text: 'When you gain command of this ship, envision its nature and assign a max integrity (5 for Heavy, 4 for Medium, or 3 for Light). If this is your primary ship, it has up to 5 hold. You and your allies use your hold value as supply when taking action or suffering a cost related to shipwide gear and provisions.',
    },
    {
      enabled: true,
      text: 'This incidental ship cannot be marked as battered or cursed and cannot be enhanced with modules.',
    },
    {
      enabled: true,
      text: 'If it is destroyed, sunk, lost, abandoned, or upgraded to Flagship status, discard this card.',
    },
  ],
};
pairsToUpsert.push(buildAssetPair('support_vehicle', sailingShipRaw));

function upsertIntoDataset(dataset, assetsByCatEnName, isPt) {
  let added = 0;
  let updated = 0;
  for (const pair of assetsByCatEnName) {
    const assetObj = isPt ? pair.pt : pair.en;
    const cat = dataset['Asset Types'].find((c) => c.$id === assetObj['Asset Type']);
    if (!cat) {
      throw new Error(`Category ${assetObj['Asset Type']} not found in dataset`);
    }
    const existingIdx = cat.Assets.findIndex((a) => a.$id === assetObj.$id);
    if (existingIdx >= 0) {
      cat.Assets[existingIdx] = assetObj;
      updated++;
    } else {
      cat.Assets.push(assetObj);
      added++;
    }
  }
  return { added, updated };
}

const enRes = upsertIntoDataset(enData, pairsToUpsert, false);
const ptRes = upsertIntoDataset(ptData, pairsToUpsert, true);

// Keep assets.json in sync with enData['Asset Types']
for (const enCat of enData['Asset Types']) {
  const targetCat = assetsOnly.find((c) => c.$id === enCat.$id);
  if (targetCat) {
    targetCat.Assets = enCat.Assets;
  }
}

fs.writeFileSync(EN_PATH, JSON.stringify(enData, null, 2) + '\n', 'utf8');
fs.writeFileSync(PT_PATH, JSON.stringify(ptData, null, 2) + '\n', 'utf8');
fs.writeFileSync(ASSETS_PATH, JSON.stringify(assetsOnly, null, 2) + '\n', 'utf8');

const totalEn = enData['Asset Types'].reduce((s, c) => s + c.Assets.length, 0);
const totalPt = ptData['Asset Types'].reduce((s, c) => s + c.Assets.length, 0);

console.log(
  `Imported Sundered Isles assets: EN (+${enRes.added} added, ${enRes.updated} updated), PT (+${ptRes.added} added, ${ptRes.updated} updated).`
);
console.log(`Total assets now in dataforged: EN=${totalEn}, PT=${totalPt}`);
