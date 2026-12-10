# Investigação — Módulo Oráculos

> Itens do [backlog](backlog.md) relacionados: seção **Oráculos**, **UI e Navegação** (abas) e **Movimentos**.
> Código analisado: `stargazer/src/components/Oracles/*`, `src/lib/oracles.ts`, `src/lib/fallout4Oracles.ts`, `src/lib/dataforged.ts`, `src/lib/structures.ts`, `src/store/oracles.ts`, `src/data/wasteforged-structures.json`.
> Data da análise: 2026-12-09 · Método: leitura de código + validação por script das tabelas (cobertura de faixas, duplicatas, vocabulário sci-fi residual). O app **não foi executado** no navegador; bugs de UI vêm da leitura do código e devem ser confirmados em tela.

## Fontes de referência (PDFs)

- 📘 Ashes without Number — [awn-livro-base-free.pdf](file:///home/caio/Documentos/Livros/TTRPGs/without-number/ashes-without-number/awn-livro-base-free.pdf)
- 📘 Sundered Isles — [sundered-isles-livro-base.pdf](file:///home/caio/Documentos/Livros/TTRPGs/ironsworn-family/sundered-isles/sundered-isles-livro-base.pdf)
- 📘 Starforged: dataset `dataforged/` do repositório.

## Diretriz de design (definida pelo autor)

1. **Starforged, Sundered Isles e Ashes without Number** entram **completos e sem alteração**, cada um no seu grupo, como referência fiel ao livro.
2. **Oráculos de Fallout** vem **primeiro** na lista e é o único grupo editado: filtragem do que serve, adaptação e criação de tabelas novas com sentido para o cenário.
3. **Far Harbor e Nuka-World:** ficam para uma **expansão futura** (registrado no [backlog](backlog.md)).

> [!IMPORTANT]
> Esta diretriz muda parte das recomendações abaixo: **o patch curado/regex sobre o Starforged (§3.1) NÃO deve ser aplicado ao grupo "Starforged"** (ele deve ficar original). A limpeza do vocabulário espacial passa a valer só para o conteúdo copiado para o grupo **Fallout**. A regex atual de `SCIFI_REPLACEMENTS` deve ser removida do pipeline do grupo Starforged.

---

**Legenda:** 🔴 Bug · 🟠 Problema de conteúdo/design · 🟡 Melhoria
Prioridade: **P1** (corrigir já) · **P2** (próxima leva) · **P3** (quando der)

---

## 1. Resumo Executivo

O módulo hoje é **uma pilha de camadas de origem diferente** dentro de um único acordeão de 14 seções:

| Camada | Origem | Onde vive | Estado |
|---|---|---|---|
| Fallout 4 | Criação própria | `lib/fallout4Oracles.ts` (PT-BR hardcoded) | Integridade ok, mas pequeno, genérico e fora do i18n |
| Wasteforged (apoio) | `ironsworn-base` + `ashes-inspired` | `data/wasteforged-structures.json` (19 arquivos de oráculo, 221 subtabelas) | Estrutura ok; a base ainda é Starforged adaptado |
| Starforged | Dataforged pt-BR + regex | `dataforged.pt-br.json` + `SCIFI_REPLACEMENTS` | **Principal fonte de problemas**: vocabulário espacial vazando |
| Personalizado | Usuário | Dexie (`oracles`) | Funciona, com bugs reais no editor e na lista |

**Não existem** hoje no repositório: Sundered Isles, nem Ashes without Number como fontes próprias (só "inspirado em Ashes"). Os 4 grupos do backlog exigem decidir de onde virá esse conteúdo (ver §6).

**Validação das tabelas (script):**
- ✅ As 8 tabelas d100 do Fallout 4 cobrem 1–100 sem lacunas nem sobreposição.
- ✅ 221 subtabelas Wasteforged: 0 lacunas, 0 sobreposições, 0 resultados duplicados.
- ⚠️ ~94 linhas Starforged ainda parecem conter vocabulário espacial após a sanitização (parte são falsos positivos, ver §3.1).

---

## 2. Bugs

### 🔴 B1 — Resultados de oráculos personalizados trocam de linha (P1)
`OCustom.vue`
- `results` é um array indexado pela posição, mas a lista renderizada é `sortedOracleData` (ordenada por nome).
- O array é dimensionado **uma única vez** na montagem (`new Array(oracles.data.length)`).
- **Efeito:** ao criar/renomear/excluir um oráculo a ordem muda e os resultados já rolados "pulam" para outra linha; itens novos começam com `undefined` (o `v-model` do `OInput` recebe `undefined`).
- **Correção:** guardar resultados em `Record<$id, string>`.

### 🔴 B2 — Editor gera faixas inválidas e salva com erro (P1)
`OEditor.vue → addRow / save`
- Primeira linha: `Floor = diceNum`, `Ceiling = diceNum + 1` (faixa de 2 valores; em dados pequenos já estoura o máximo).
- Linhas seguintes: sempre `n+1 … n+2`, **ignorando o máximo do dado**.
- **Salvar não é bloqueado** com erros (`badRows`): o oráculo é salvo com sobreposição/fora de faixa. Também **não detecta lacunas** (valores sem linha), que resultam em "Nenhum resultado correspondente" ao rolar.
- **Correção:** faixa inicial de 1 valor, respeitar o máximo, desabilitar "Salvar" com erros e avisar sobre lacunas.

### 🔴 B3 — Editor quebra com `Dice` inválido (P2)
`OEditor.vue` faz `Dice.split('d')` e `+splitD[0]` sem validação. Oráculo importado com `Dice` ausente/malformado gera `NaN`/erro de runtime ao abrir.

### 🔴 B4 — Importação sem validação nem feedback (P2)
`store/oracles.ts → loadData`
- `JSON.parse` fora de try/catch (arquivo inválido = erro não tratado).
- Não valida formato (`$id`, `Table`, `Dice`). Se o `$id` não seguir `Stargazer/Oracles/Custom/…`, `findInDataset` **nunca encontra** o oráculo e o botão rola "não encontrado".
- Erros só vão para `console.log`, sem aviso ao usuário.

### 🔴 B5 — Rolagem Starforged fixa em d100 (P3)
`lib/oracles.ts → rollDetailed` usa `d(100)` sempre. Funciona hoje porque o Dataforged é d100, mas tabelas com outro dado não funcionariam.

### 🔴 B6 — "Role duas/três vezes" sem proteção (P3)
`rollDetailed` se re-chama sem limite de profundidade nem exclusão da linha original: pode dar "A, A" ou "role duas vezes" aninhado.

### 🔴 B7 — "Descoberta: Role duas vezes" não expande sub-resultados (P3)
`rollFo4Discovery`: nas rolagens 97–100, as duas sub-rolagens usam `rollFo4Table` simples e **não** aplicam a regra 21–24 (Novo gancho → Missão). Rolando direto, expande. Comportamento inconsistente.

### 🔴 B8 — Marcador de ícone incorreto (P3)
`FO4_PLACES` 76–80 "Parque ou praça aberta" usa `markerId: 'cemetery'`; "Estrutura incomum" e "Filhos do Átomo" compartilham `radiation`. Revisar junto com o item "ícones FONV" da Caixa de Entrada.

---

## 3. Conteúdo e Coerência com Fallout

### 3.1 🟠 Starforged: vocabulário espacial vazando (P1)
A "tradução" do Starforged é feita por **regex em tempo de execução** (`SCIFI_REPLACEMENTS` em `lib/dataforged.ts`), aplicada só a `Description` e `Result` das tabelas. É frágil e deixa de fora nomes, exemplos e várias linhas. Principais sobras encontradas:

| Categoria | Exemplos que ainda aparecem |
|---|---|
| **Core → Focus** | `Nave` |
| **Creatures → Environment** | `Espaço` |
| **Characters → Role** | `Tripulante`, `Navegador` |
| **Planets → Class** | `Mundo Desértico`, `Mundo Fornalha`, `Mundo Túmulo`, `Mundo Gelado`, `Mundo Selva`… |
| **Planets/\* → Observed From Space** | `Lua partida`, `Inúmeras luas`, `Gravidade elevada`, `Lua grande`, `Formato irregular (baixa gravidade)` |
| **Space → Stellar Object** (20 linhas) | `Estrela vermelha fumegante`, `Estrela jovem… nuvem molecular`… |
| **Starships** | `Casco reformado`, `Casco marcado por cicatrizes`, nomes `Estrela-Guia`, `Rastro de Avari` |
| **Settlements** | `Construído dentro de uma nave reaproveitada`, `Estrela Polar`, `Colônia Tyson` |
| **Factions** | `Navegadores` (Guilda), `Estrelas` (Identidade), `Vive fora de região em frotas espaciais` |
| **Derelicts / Vaults / Location Themes / Misc** | `Gravidade anormal`, `Casco rangendo`, `Dados de navegação úteis`, `Altera ou concentra a gravidade` |
| **Character_Creation** | **Ainda em inglês**: `Sector_Trouble`, `Starship_Quirks` ("Blockade prevents trade with other sectors") |

Além disso:
- A regex causa **erros de concordância** (`comboio espacial destruída`) e substituições sem sentido (`planetas → região`, `mar reluzente` como classe "Joviano").
- Falsos positivos que **não** são problema: `Espaços apertados` (cômodos), `Rastro de sangue`. Cuidado para não "corrigir" por engano.
- **Recomendação:** trocar a regex por um **patch curado** (JSON `$id → texto`) para as linhas realmente problemáticas, mantendo a regex só como rede de segurança. Isso também ajuda o item "Local / Terreno" do [MAPA.md](MAPA.md).

### 3.2 🟠 Categorias que não fazem sentido em Fallout (P2)
- **Space / Stellar Object** (`OSpace.vue`): componente **órfão** (não registrado em `Oracles.vue`), mas a chave `oracles.categories.space = 'Estradas & Ermo'` e as tabelas de estrelas continuam existindo. Remover ou reescrever como "Clima & Céu".
- **Starships** (`OStarship`): rótulo já virou "Caravanas, Patrulhas & Veículos", mas as tabelas (`Fleet`, `Mission`, `Initial Contact`, `Type`) são de naves. Precisa de tabelas próprias (caravana, comboio de saqueadores, vertibird da Irmandade).
- **Planets** (`OPlanet`): campos *Atmosfera*, *Observado do Espaço*, *Vida*, *Diversidade*, *Biomas*, *Classe* (Vital/Joviano…) não mapeiam para Fallout. Ver [MAPA.md](MAPA.md).
- **Derelicts** (`ODerelict`) e **Vaults** (`OVault`): derivados de naves abandonadas e cofres precursores; revisar para abrigos, bunkers e ruínas.
- **Location Theme / Núcleo (Ação+Tema, Descritor+Foco)**: úteis e agnósticos, mas com algum vocabulário sci-fi.

### 3.3 🟠 Oráculos Fallout 4 (`fallout4Oracles.ts`) (P2)
- **Facções humanas**: Saqueadores = 50% (51–100), Instituto 10%, demais 10%. Faltam **Gunners, Forjados (Forged), Atom Cats, Trigger Men, Operators (Nuka-World)**, mercadores. Deveria **depender do cenário** (preset "A Comunidade" do backlog).
- **Inimigos comuns**: faltam os inimigos "do dia a dia" do FO4: Gunners, Mirelurks comuns, Radscorpions, Bloatflies, Radroaches, Yao Guai, cães selvagens. "Fauna ou flora mutante" (10%) é genérico demais.
- **Inimigos lendários** misturam Commonwealth com **DLC Far Harbor** (`Gatorclaw`, `Fog Crawler`, `Hermit Crab`). Definir se DLCs entram.
- **Caos**: 3 linhas idênticas "Inimigos" (5% cada) + "com vantagem/desvantagem" também disparam `startsWith('Inimigos')`. Funciona, mas é confuso; consolidar.
- **Eventos dos Ermos**: o hint na UI diz `d100 · 20`, a tabela tem **18 linhas**.
- **Resultados vagos** sem sub-tabela: "Complicação grave", "Falha de equipamento", "Passar em perigo", "Oportunidade inesperada", "Complicação ligada ao seu Voto".
- **Dependência de mecânicas**: *Descoberta* cita **Estadiar** e **Reabastecer**; se o botão Estadiar sair (backlog), alinhar com os movimentos.
- **Terminologia/abreviações**: `Necróticos (Feral Ghouls)`, `Hospital, clínica ou lab.`, `Escola, univ. ou biblioteca` (truncadas por espaço de UI).
- **Contaminação**: `dataforged.ts` reescreve *Pay the Price 42–44* como "exposição à **Contaminação** (faça **Suportar Contaminação**)". O backlog manda renomear para **Radiação**: atualizar junto.

### 3.4 🟠 Tabelas Wasteforged / Apoio (`wasteforged-structures.json`) (P2)
- Os arquivos `ironsworn-base/*` (Ação/Tema, Assentamentos, Biomas, Criaturas, Personagens, Ruínas) são **Starforged adaptado**, não Ironsworn/Sundered Isles; o nome da origem engana.
- `biomas-planetside` (**84 subtabelas**) e `ruinas-derelicts` (**66**) são os maiores e mantêm vocabulário original: `Gravidade flutuante`, `Lua grande e marés fortes`, `Casco rangendo`, `Tripulante`, `Navegador`, `Alienígena`.
- Slugs técnicos (`biomas-planetside`, `ruinas-derelicts`) e a origem técnica (`ironsworn-base · 84 tabela(s)`) aparecem na UI.
- A origem **ashes-inspired** (9 oráculos + 2 mestre) é a mais adequada a Fallout; deveria ser o núcleo do grupo "Oráculos de Fallout".
- `dado_bizarrices` está `false` em vários arquivos (Mutações, Modificadores/Motivações, Ação/Tema, Descritor/Foco, Personagens): validar se é intencional.

---

## 4. Arquitetura da Interface

### 🟡 U1 — Acordeão não reflete o plano de 4 grupos (P1)
Hoje são 14 itens planos: Fallout 4 (aberto por padrão) · Wasteforged · Núcleo · Locais & Terreno · Assentamentos · Caravanas · Personagens · Inimigos · Ruínas · Vault · Facções · Tema de Local · Diversos · Personalizado.
Proposta alinhada ao backlog:

```
▸ Oráculos de Fallout        (Fallout 4 + Wasteforged apoio + Personalizado)
▸ Oráculos de Starforged     (Dataforged, com patches curados)
▸ Oráculos de Sundered Isles (fonte a definir — ver §6)
▸ Oráculos de Ashes without Number (hoje: ashes-inspired)
```

### 🟡 U2 — Textos fixos em português fora do i18n (P2)
`OFallout4.vue`, `fallout4Oracles.ts` e `OWasteforged.vue` têm labels, hints, toasts e dados hardcoded em PT-BR. O app tem `en-US.ts` e `scripts/verify-i18n.mjs`, que não cobrem isso.

### 🟡 U3 — Falta busca global (P2)
Só o grupo Wasteforged tem filtro. Com ~3.200 linhas Starforged + 221 subtabelas Wasteforged, uma busca única (e favoritos/recentes) ajudaria muito na mesa.

### 🟡 U4 — "Salvar" inconsistente (P3)
- Fallout 4 e Wasteforged salvam no Diário; Starforged só tem copiar; `OPlanet/OSettlement/...` salvam em local do mapa.
- Não há histórico de rolagens. Fallout 4 mostra `[d100=NN]`, Starforged não.

### 🟡 U5 — Resultados somem ao recarregar (P3)
`Radio.vue` usa `v-show` (preserva estado ao trocar de aba), mas os `ref` locais se perdem no reload. Considerar um "Histórico de Oráculos" persistido no campaign store.

### 🟡 U6 — Navegação / nomenclatura (P2, vem do backlog)
- `Radio.vue` tem 4 sub-abas: `oracles` (`nav.subTabs.frequencies`), `structures`, `moves`, `reference`. O backlog manda **remover Estruturas** e renomear para "Oráculos".
- `WasteforgedStructures.vue` (531 linhas) e os 11 arquivos `origem: estruturas` do JSON precisam sair juntos. Atenção: `resolveTag` e refs cruzadas (`[estruturas/...]`) podem ser usadas pelos oráculos; fazer grep antes de remover.

---

## 5. Dívida Técnica

| # | Item | Local | Prio |
|---|---|---|---|
| T1 | `SCIFI_REPLACEMENTS` (~45 regex em runtime); a ordem importa (`estelar` vs `interestelar`) e é fácil quebrar | `lib/dataforged.ts` | P2 |
| T2 | Lógica de oráculo composto (Lugar+Descoberta, Lugar+Caos, Evento) misturada entre UI e lib | `OFallout4.vue` / `fallout4Oracles.ts` | P3 |
| T3 | `rollFo4Table` usa `|| table[table.length - 1]`, mascarando erros de faixa | `fallout4Oracles.ts` | P3 |
| T4 | Transformar a checagem de cobertura 1–100 (feita por script) em teste automatizado | `e2e/tests` | P2 |
| T5 | `store/oracles.ts`: `strip()` reaplicado a cada `populateStore`; `db.oracles.count()` usado como "hack" para acordar o Dexie | `store/oracles.ts` | P3 |
| T6 | `docs/04-oraculos/*.md` parece ser a fonte do JSON; confirmar como o JSON é gerado (não verifiquei) para evitar edição manual divergente | `docs/04-oraculos`, `data/*.json` | P2 |

---

## 6. Decisões em Aberto (precisam de você)

**Resolvidas:**
- ~~Starforged~~ → completo e sem alteração (diretriz acima).
- ~~DLCs~~ → expansão futura (backlog).

**Ainda abertas:**
1. **Como importar Sundered Isles e Ashes without Number?** Os PDFs são livros; é preciso extrair as tabelas (manual, OCR/parser ou digitação). Há conteúdo no PDF de Sundered Isles/AWN que seja licenciado para reprodução no app? Definir o formato (mesmo schema do Dataforged/`wasteforged-structures.json`).
2. **Idioma:** os 3 sistemas ficam em inglês original ("sem mudar nada") ou em PT-BR (Starforged já tem tradução)?
3. **Oráculos por cenário:** as facções do oráculo Fallout devem mudar conforme o preset "A Comunidade"?
4. **Aproveitamento do que já existe:** o conteúdo `ashes-inspired` atual vira base do grupo Fallout (recomendado) e o grupo "Ashes" recebe as tabelas originais do livro?

**Ainda abertas:**
1. **Como importar Sundered Isles e Ashes without Number?** Os PDFs são livros; é preciso extrair as tabelas (manual, OCR/parser ou digitação). Há conteúdo no PDF de Sundered Isles/AWN que seja licenciado para reprodução no app? Definir o formato (mesmo schema do Dataforged/`wasteforged-structures.json`).
2. **Idioma:** os 3 sistemas ficam em inglês original ("sem mudar nada") ou em PT-BR (Starforged já tem tradução)?
3. **Oráculos por cenário:** as facções do oráyculo Fallout devem mudar conforme o preset "A Comunidade"?
4. **Aproveitamento do que já existe:** o conteúdo `ashes-inspired` atual vira base do grupo Fallout (recomendado) e o grupo "Ashes" recebe as tabelas originais do livro?

---

## 7. Plano Sugerido

**Fase 1 — Correções rápidas (P1)**
- [ ] B1 resultados por `$id` em `OCustom`
- [ ] B2 `addRow` do editor + bloquear salvar com erro + detectar lacunas
- [ ] 3.1 patch curado das linhas sci-fi do Starforged (Core, Characters, Creatures, Planets, Space, Starships)
- [ ] Traduzir ou ocultar `Character_Creation` (ainda em inglês)
- [ ] U1 reestruturar o acordeão nos 4 grupos

**Fase 2 — Conteúdo (P2)**
- [ ] 3.3 reescrever tabelas FO4: facções, inimigos comuns, eventos vagos
- [ ] 3.2 substituir Starships/Planets/Derelicts por versões Fallout
- [ ] U2 i18n · U3 busca global · B3/B4 validar importação
- [ ] U6 remover Estruturas (conforme backlog)
- [ ] Atualizar *Pay the Price 42–44* para "Radiação"

**Fase 3 — Polimento (P3)**
- [ ] B5–B8, U4–U5 histórico persistente, T2–T5

---

## 8. Anexos

- Script da varredura Starforged: `~/.gemini/antigravity/brain/04d59bf1-859d-4d23-b8e4-072a77b1ce92/scratch/scan.js`
- Linhas das tabelas FO4: Descoberta 23 · Caos 23 · Lugares 20 · Inimigos 6 · Lendários 10 · Facções 6 · Missões 10 · Eventos **18**
