---
id: guia-mestre-adaptacoes-stargazer-wasteforged
tipo: documento-arquitetura-e-design
versao: 2.0
---

# Guia Mestre de Adaptação & Auditoria: Transformando o Stargazer no Site Ideal de Wasteforged

> **Objetivo deste documento:** Consolidar em um único lugar **tudo o que foi implementado na Rodada 1** (com checkboxes `[x]` / `[ ]`), **o redesenho completo pendente da aba Ermo e dos Oráculos** (incluindo as 3 áreas **Urbana**, **Terras Baldias** e **Desolação**) e **a auditoria completa de bugs, incoerências de regras e melhorias de UX/UI** descobertos na revisão pós-implementação.

---

## Sumário

1. [Visão Geral e Princípios de Arquitetura](#1-visão-geral-e-princípios-de-arquitetura)
2. [Sugestões de Nomes (Site, Interface e Higienização CC BY 4.0)](#2-sugestões-de-nomes-site-interface-e-higienização-cc-by-40)
3. [Identidade Visual, Paletas de Cores, Tipografia e Atmosfera](#3-identidade-visual-paletas-de-cores-tipografia-e-atmosfera)
4. [Status de Implementação por Área do Site (Funcionalidades & UX)](#4-status-de-implementação-por-área-do-site-funcionalidades--ux)
5. [Pontos Críticos da Auditoria Inicial (Status)](#5-pontos-críticos-da-auditoria-inicial-status)
6. [Mapeamento Técnico Arquivo por Arquivo (Checklist)](#6-mapeamento-técnico-arquivo-por-arquivo-checklist)
7. [Plano de Implementação em 6 Fases (Status da Rodada 1)](#7-plano-de-implementação-em-6-fases-status-da-rodada-1)
8. [Diagnóstico Profundo: Aba Ermo Não Adaptada & As 3 Áreas do Jogo](#8-diagnóstico-profundo-aba-ermo-não-adaptada--as-3-áreas-do-jogo)
9. [Auditoria Pós-Rodada 1: Novos Bugs, Erros de Regra e Melhorias Encontradas](#9-auditoria-pós-rodada-1-novos-bugs-erros-de-regra-e-melhorias-encontradas)
10. [Filosofia Core Enxuto (Tudo Específico em Ativos) & Plano do Playkit](#10-filosofia-core-enxuto-tudo-específico-em-ativos--plano-do-playkit)

---

## 1. Visão Geral e Princípios de Arquitetura

O *Stargazer* possui uma fundação sólida em **Vue 3 + Quasar + Pinia + Dexie (`IndexedDB`) + `vue-i18n`**, incluindo ficha reativa, painel completo de combate, mapa hexagonal SVG, relógios, diário rico e suporte a temas dinâmicos. Na **Rodada 1**, grande parte das mecânicas exclusivas de sobrevivência foi implementada, mas **a camada de exploração geográfica (aba Ermo) e as tabelas base do Dataforged ainda mantêm estruturas, ícones e textos de *space opera***, além de ajustes finos de regras e UI mapeados nas Seções 8 e 9.

A adaptação segue **4 princípios técnicos**:

- [x] **1. Preservar chaves internas canônicas, transformar a camada semântica e visual:** Manter chaves TypeScript internas como `edge | heart | iron | shadow | wits`, `Terminus | Outlands | Expanse`, `vows` e os 6 tipos de `ISGAsset` (`Path`, `Companion`, `Command Vehicle`, `Support Vehicle`, `Module`, `Deed`), reaproveitando a lógica de salvamento, combate e relógios *(pendente concluir a camada semântica na aba Ermo e nos textos internos dos ativos herdados)*.
- [x] **2. Zero configuração manual para o jogador (*Batteries Included*):** Os 16 ativos de Wasteforged, as 13 Verdades, os Movimentos e o Motor de Estruturas já vêm pré-carregados no bundle da aplicação *(pendente embutir os oráculos base higienizados de `docs/04-oraculos/ironsworn-base/` no lugar das tabelas espaciais do Dataforged)*.
- [x] **3. 100% Offline-First real (PWA independente):** Banco `IndexedDB` isolado em `WasteforgedDB` e remoção de `raw.githubusercontent.com` *(pendente corrigir 10 nomes de ícones ausentes no `mdi-v5` e trocar favicons/ícones PWA espaciais)*.
- [ ] **4. Automação fiel das mecânicas exclusivas do Ermo:** Contaminação, bloqueios `X`, Estruturas, Dado de Bizarrices (`depth === 0`) e Rádio do Ermo já funcionam, mas há correções importantes pendentes em *Fármacos (Chems)*, *Itens Únicos de Sucata*, *Assistente de Estadiar* e *cura em Combate com bloqueios `X`* (detalhadas na Seção 9).

```mermaid
flowchart LR
  subgraph Docs["Fonte Canônica (docs/)"]
    R["01-regras/\nVerdades, Atributos, Movimentos"]
    A["02-ativos/\nCuradoria + 16 Criações"]
    E["03-estruturas/\nMissões, Exploração, Social"]
    O["04-oraculos/\nironsworn-base + ashes-inspired"]
  end

  subgraph Build["Pipeline de Dados (Build)"]
    DF["wasteforged-core.json\nMovimentos + 13 Verdades\n(FALTA: Oráculos Base limpos)"]
    SJ["scripts/build_structures_json.py\nwasteforged-structures.json"]
    AJ["Bundle Nativo de Ativos\nmdToHtml + flag recommended"]
  end

  subgraph App["Aplicação Web (stargazer/)"]
    UI["Ficha Pós-Apocalíptica\nContaminação + Sucata + Chems"]
    ST["Motor de Estruturas + Rádio\nDado de Bizarrices (depth===0)"]
    LT["Verdades Vivas\nFiltra Encontros e Regras"]
    HM["Mapa Hexagonal do Ermo\nUrbana, Terras Baldias, Desolação"]
  end

  R --> DF
  O -.->|"Pendente injetar"| DF
  E --> SJ
  O --> SJ
  A --> AJ
  DF --> UI
  DF --> HM
  SJ --> ST
  AJ --> UI
  LT --> ST
  LT --> UI
```

---

## 2. Sugestões de Nomes (Site, Interface e Higienização CC BY 4.0)

### 2.1. Nome do Site / Aplicativo Web

- [x] **Implementado na Rodada 1 (Opção 6):** Marca principal definida como **`Wasteforged — Crônicas do Ermo`** (`package.json`, `quasar.config.js`) e cabeçalho **`WASTEFORGED | CRÔNICAS DO ERMO`** em `MainLayout.vue`.

| Opção | Nome do App / Site | Título na Barra Superior (`MainLayout.vue`) | Conceito e Vibe | Status |
| :--- | :--- | :--- | :--- | :---: |
| **1** | **Rustgazer** *(ou Ashgazer)* | `RUSTGAZER \| WASTEFORGED` | Homenagem direta à sonoridade de *Stargazer*. | Alternativa |
| **2** | **Terminal do Ermo** | `TERMINAL DO ERMO \| WASTEFORGED` | Dispositivo diegético de pulso/abrigo. | Alternativa |
| **3** | **Geiger** | `GEIGER \| WASTEFORGED` | Curto, sonoro e associado a zonas contaminadas. | Alternativa |
| **4** | **Diário das Cinzas** | `DIÁRIO DAS CINZAS \| WASTEFORGED` | Foco em registro narrativo de campanhas solo. | Alternativa |
| **5** | **Sinal do Ermo** | `SINAL DO ERMO \| WASTEFORGED` | Foco na Rádio do Ermo e exploração. | Alternativa |
| **6 (Escolhida)** | **Wasteforged Web** | `WASTEFORGED \| CRÔNICAS DO ERMO` | Marca unificada entre sistema e app. | **Ativa** |

---

### 2.2. Dicionário Completo de Renomeação da Interface (`Stargazer` → `Wasteforged`)

| Área da UI | Antes (`Stargazer`) | Novo em **Wasteforged** | Status na Rodada 1 |
| :--- | :--- | :--- | :--- |
| **Cabeçalho** | `DIÁRIO ESTELAR` | `WASTEFORGED \| CRÔNICAS DO ERMO` | [x] Implementado (`MainLayout.vue`) |
| **Atributos (`edge/heart/iron/shadow/wits`)** | `Gume / Coração / Ferro / Sombra / Centelha` | **Manter padrão: Gume / Coração / Ferro / Sombra / Centelha** *(decisão revisada para reciclar ativos e movimentos originais sem fricção)* | [ ] **Reverter na UI e atualizar toda a documentação (`docs/`):** na Rodada 1 foi trocado para *Agilidade/Carisma/Corpo/Mente*; reverter para `Gume / Coração / Ferro / Sombra / Centelha` no app e nos arquivos de `docs/` |
| **Trilha `momentum`** | `Momentum` | **Ímpeto** | [x] Implementado na UI · [ ] Falta normalizar em 97 ativos do Dataforged |
| **Trilha `wealth`** | `Riquezas` | **Sucata & Manutenção** | [x] Implementado (`ScrapLedger.vue`) |
| **Desafios (`vows`)** | `Juramentos` / `Voto` | **Propósitos** / **Propósito** | [x] Implementado na UI |
| **Impacto Veicular (`Cursed`)** | `Amaldiçoado` | **Irreparável** | [x] Implementado (`pt-BR.ts`) |
| **Posição de Combate** | `Em Controle` / `Em Maus Lençóis` | **No Controle** / **Em Apuros** | [x] Implementado (`pt-BR.ts`) |
| **Movimentos de Combate** | `Entrar na Briga` / `Investir` / `Suportar Dano` | **Entrar em Combate** / **Atacar** / **Suportar Ferimentos** | [x] Implementado *(nota: `rollTable.endureHarm` ainda diz "Tabela Suportar Dano")* |
| **Aba `Sector`** | `Setor` / `Regiões do Espaço` | **Ermo** / **Áreas do Ermo** | [ ] **Parcial:** aba diz `Ermo`, mas `sector.*` e `relationships.*` ainda dizem *"Nome do setor"*, *"Setor: {name}"*, *"NPC do Setor"* |
| **`ERegion` (3 Áreas do Mapa)** | `Término / Terras Externas / Vastidão` | **Urbana** / **Terras Baldias** / **Desolação** *(atualizado na Seção 8)* | [ ] **Mudar:** hoje está `Rotas de Caravana / Ermo Disputado / Zona Zero`; migrar para **Urbana / Terras Baldias / Desolação** |
| **Objetos do Mapa** | `Estrelas / Planetas / Assentamentos / Naves / Destroços / Cofres / Avistamentos` | **Clima & Perigos / Terreno & Sub-região / Enclaves / Comboios / Ruínas / Bunkers / Sinais & Anomalias** | [ ] **Parcial:** rótulos em `sectorItem` foram trocados, mas cartões, ícones, campos (`Observado do Espaço`, `Joviano`, `Orbital`, `Nave Estelar`) e geradores continuam espaciais! |
| **Botão Gerador Mapa** | `Gerar Sistema Estelar` | **Explorar Hexágono** | [ ] **Parcial:** botão foi renomeado, mas `generateStarSystem()` ainda cria planetas `Jovianos` e naves espaciais |
| **Oráculos (Categorias)** | `Espaço, Planeta, Nave Estelar, Destroço, Cofre` | **Tabelas do Ermo + Categorias Terrestres** | [ ] **Parcial:** títulos mudaram em `pt-BR.ts`, mas os subpainéis (`OSpace`, `OPlanet`, `OStarship`, `ODerelict`, `OVault`) ainda rolam 100% nas tabelas espaciais |

---

### 2.3. Higienização Open-Source (CC BY 4.0)

- [ ] **Pendente (decisão de escopo para publicação final):** Os 16 ativos nativos (`wasteforged-assets.json`), `ChemsBar.vue` e `ContaminationTrack.vue` ainda utilizam termos de playtest (*Vault-Tec, Pip-Boy, Power Armor, Ghoul, V.A.T.S., Fat Man, Mini-Nuke, Stealth Boy, Stimpak, RadAway, Rad-X, Caps*). A tabela abaixo permanece como referência pronta quando desejar aplicar a higienização CC BY 4.0:

| Termo Atual (Playtest) | Recomendação CC BY 4.0 |
| :--- | :--- |
| **Vault / Vault-Tec** | **Bunker** / *Consórcio Abrigo* (**Nascido em Bunker** no ativo #1) |
| **Pip-Boy** | **Terminal de Pulso** *(ou Biomonitor)* |
| **Power Armor** | **Armadura Motorizada** *(ou Exotraje Pesado)* |
| **Fusion Core** | **Núcleo de Fusão** *(ou Célula de Reator)* |
| **Ghoul / Glowing One** | **Carniçal (Remanescente)** / **Incandescente** |
| **V.A.T.S.** | **Mira Assistida (Visor Tático)** |
| **Fat Man / Mini-Nuke** | **Armamento Pesado** / **Micro-Ogiva** |
| **Stealth Boy** | **Camuflagem Óptica** |
| **Stimpak / RadAway / Rad-X** | **Estimulante** / **Soro Descontaminante** / **Bloqueador** |
| **Chems** | **Fármacos do Ermo** *(Adrenalina, Fúria, Vigor, Foco)* |
| **Caps / Wild Wasteland** | **Tampinhas (Fichas)** / **Ermo Insólito** |

---

## 3. Identidade Visual, Paletas de Cores, Tipografia e Atmosfera

### 3.1. Cinco Paletas Predefinidas (`src/lib/theme.ts`)
- [x] Implementados os 5 presets pós-apocalípticos (`rustAmber` padrão, `pipPhosphor`, `uvQuarantine`, `chippedEarth`, `ashContrast`) com suporte à variável CSS `--wf-hazard-color`.
- [ ] **Pendente:** Remover `standout="bg-blue-grey text-white"` e `:input-style="{ color: '#ECEFF4' }"` hardcoded do antigo tema espacial *Nord* em ~25 campos (`IInput.vue`, `NameInput.vue`, `OracleFieldInput.vue`, `Sector.vue`, `Character.vue`, `Moves.vue`, `Journal.vue`, `MainLayout.vue`), pois geram caixas azul-gelo destoantes nos temas Ferrugem e Fósforo.

### 3.2. Cores Semânticas de Movimentos e Mapa (`quasar.variables.scss` & `colours.ts`)
- [x] Paleta terrosa/industrial aplicada em `quasar.variables.scss`, `Oracles.vue` e `colours.ts`.
- [ ] **Pendente:** Adicionar a classe `.contamination { background-color: $contamination }` em `src/components/Moves/Move.vue` (a variável `$contamination` foi criada em `quasar.variables.scss`, mas não foi conectada ao estilo de `Move.vue`).

### 3.3. Tipografia, Modo CRT Oficial, Tela de Boot e Texturas Táticas
- [x] Classe `.wf-mono` aplicada em badges/contadores e `.wf-tactical-card` com borda lateral primária.
- [x] Toggle **`Efeito Monitor CRT (Scanlines)`** adicionado em *Aparência & Cores* sem o flicker agressivo antigo.
- [x] Tela de boot reescrita com atmosfera de terminal de campo (`App.vue` + `pt-BR.ts`).
- [ ] **Melhoria opcional:** Embutir fonte monoespaçada dedicada (`Share Tech Mono` ou `JetBrains Mono`) em `src/fonts/` (hoje `.wf-mono` usa `ui-monospace` do sistema operacional).

---

## 4. Status de Implementação por Área do Site (Funcionalidades & UX)

### 4.1. Ficha do Personagem (`src/pages/Character.vue`)
- [x] **Trilha de Saúde com Bloqueios `X` à Direita (`ResourceTrack.vue`):** Prop `blockedRight` implementada com cálculo automático respeitando `ignoredBlocks = 2` do ativo *Ghoul* e clamp de Saúde máxima na ficha.
- [x] **Componente `ContaminationTrack.vue`:** 10 caixas (`40 marcas`), escala `1/2/4/8/12`, toggle `Exposto / Protegido (-2) / Blindado (-3)`, overflow automático para `blocks`, modal `1×/cena` do *Ghoul* e modal de *Colapso Celular / Surto Feral*.
- [ ] **Ajustes pendentes em Contaminação:**
  - Conectar `Suportar Contaminação` da aba Combate (`useCombatUi.ts`) aos mesmos modais de *Ghoul* e *Colapso Celular* (hoje na aba Combate ele não abre o modal);
  - Ajustar o botão *RadAway* em `ContaminationTrack.vue` para não curar gratuitamente sem consumir dose/Suprimento.
- [x] **Componente `ScrapLedger.vue` (Sucata & Manutenção):** Modos *Lotes Detalhados* e *Barra Abstrata*, círculos de Valor `1–5`, tags `[Mecânica]`/`[Eletrônica/Nuclear]`/`[Química/Médica]` com botão `+1 Ímpeto`, `Upkeep` e trava `1×/Estadia` para compra de `+1 Suprimento`.
- [ ] **Correções pendentes em `ScrapLedger.vue`:** Impedir gasto fracionado de **Item Único** (`!divisible`) sem antes clicar em **Liquidar (`-1 passo`)**, e permitir pagar `Upkeep` / comprar Suprimento quando o jogador estiver usando o modo **Barra Abstrata** (`WealthTrack`).
- [x] **Painel Rápido de Fármacos (`ChemsBar.vue`):** Criado na Rodada 1 na Ficha.
- [ ] **Decisão revisada — Remover `ChemsBar.vue` da Ficha Global (ver Seção 10.1):** Em vez de manter Fármacos como mecânica obrigatória/barra fixa na ficha de todo personagem, **remover `ChemsBar.vue` da ficha** e encapsular o uso/fabricação de fármacos exclusivamente dentro de **Ativos** (como *Químico do Ermo*), mantendo a ficha limpa e o núcleo do sistema minimalista.

### 4.2. Aba de Ativos (`src/pages/Assets.vue` e `src/components/Assets/`)
- [x] **16 Ativos Nativos de Wasteforged** pré-carregados com conversão Markdown → HTML (`wasteforgedAssets.ts`) + filtro `Todos | WF | SF | SI | Pers.` + toggle **`Somente Recomendados`** ligado por padrão.
- [x] **Renomear Livre Direto na Ficha (`Asset.vue`):** Edição in-place de `title` e `subtitle`.
- [x] **Controles Táticos nos Cartões (`Asset.vue`):** Botões `-1 Suprimento`, toggle `Energizada / Sem Carga` na *Power Armor*, checkboxes de cena/sessão/Estadia e badge reativo em *Devoto da Contaminação*.
- [ ] **Correções pendentes em Ativos:**
  - Corrigir `Asset.vue` L16 para buscar o ícone por `dfId`/`id` em inglês (hoje todos os ativos de Starforged na ficha e qualquer ativo renomeado perdem seu ícone específico);
  - Substituir os ícones inexistentes no `mdi-v5` (`mdi-bunker` em *Morador de Vault*, etc.);
  - Adicionar botão de atalho para sintonizar/abrir a **Rádio do Ermo** direto no cartão *Voz do Ermo*;
  - Atualizar os 16 ativos nativos de Wasteforged para usar os nomes padrão dos atributos (**Gume, Coração, Ferro, Sombra, Centelha**), eliminando qualquer necessidade de traduzir/reescrever os 69+ ativos originais de Starforged/SI.

### 4.3. Aba de Combate, Sofrimento e Assistente de `Estadiar`
- [x] **`Suportar Contaminação`** integrado em `SufferMovesSection.vue`, `SufferMoveDialog.vue` e `useCombatUi.ts`.
- [x] **`Pagar o Preço` (`42–44`)** atualizado com atalho para `Suportar Contaminação` + botão **`⚡ Gerar Reviravolta Jogável (Estrutura)`** em `CombatResultCard.vue`.
- [x] **Modal `SojournModal.vue` (`🏕 Estadiar no Enclave`)** criado na Ficha e em Desafios.
- [ ] **Correções pendentes em Combate & Estadiar (ver Seção 9.1):**
  - Respeitar bloqueios `X` da Saúde ao curar em Combate (`adjustMeter` em `useCombatUi.ts`);
  - Resetar estado interno de `SojournModal.vue` ao reabrir, chamar `recalculateMomentumLimits()` ao limpar impactos, travar botões quando `recoveriesLeft === 0` e restringir `Reparar` apenas a veículos/armaduras (não recarregar doses do *Químico* ou Companheiros).

### 4.4. Aba Campanha: 13 Verdades Vivas, Facções e Relacionamentos
- [x] **13 Verdades do Ermo** compiladas em `wasteforged-core.json` + **4 Predefinições Rápidas** (*Fallout, Dying Light, Horizon, Realismo Sombrio*).
- [x] **Motor de Verdades Vivas (`livingTruths.ts`)** + indicador **Dia / Noite** na barra superior (`MainLayout.vue`).
- [x] **Reputação de Facções (`-2 Caçado` a `+2 Idolizado`)** em `Faction.vue` e conexão parcial de `generateFaction` com `enclaves-e-crises`.
- [ ] **Correções pendentes em Campanha:**
  - Sincronizar `Truth.vue` quando `campaign.data.truths[id]` muda via Predefinição Rápida ou carregamento de campanha (para exibir a opção selecionada, subtabela condicional e *Gancho de Missão*);
  - Conectar a **Verdade 10 (*Com Magia*)** ao filtro de ativos sobrenaturais;
  - Higienizar os oráculos de Facções (`Starforged/Oracles/Factions/*`) para remover referências a *guildas interplanetárias, frotas espaciais e domínios estelares*.

### 4.5. Aba Mapa Hexagonal do Ermo (`Sector.vue`, `HexMap.vue`, `Cell.vue`, `S*.vue`)
- [x] `map.starfield = false` e `map.topoGrid = true` por padrão em `NewConfig()`, com retícula radar/topográfica em `HexMap.vue` e marcador `player-pin.svg`.
- [ ] **NÃO ADAPTADO NA PRÁTICA (Prioridade Máxima da Rodada 2 — ver Seção 8):**
  - [ ] Substituir as 3 regiões atuais pelas áreas **`Urbana`**, **`Terras Baldias`** e **`Desolação`**;
  - [ ] Eliminar completamente referências, campos, enums e ícones de **Estrelas**, **Planetas (`Joviano`, `Observado do Espaço`)**, **Órbitas (`Orbital`, `Espaço Profundo`)** e **Naves Estelares / Frotas** nos cartões `S*.vue`, `sector.ts`, `generators.ts` e `icons.ts`;
  - [ ] Remover o toggle `"Estrelas"` das opções do mapa (`Sector.vue`) e renomear *"Setor"* → *"Região / Zona do Ermo"*;
  - [ ] Reescrever `generateStarSystem` → `generateWastelandHex(area)` calibrado pelas probabilidades de **Urbana**, **Terras Baldias** e **Desolação** usando os oráculos de Wasteforged.

### 4.6. Gaveta Direita: Motor de Estruturas, Rádio do Ermo, Oráculos e Rolador
- [x] **Seção `ESTRUTURAS` (`Alt+E`)** no topo da gaveta direita (`WasteforgedStructures.vue` + `structures.ts`) com Missões, Exploração, Social, Encontros Combinatórios, Rádio do Ermo, rerrolagem individual de campos e criação de Propósitos/Relógios/Objetivos em 1 clique.
- [x] **Dado de Bizarrices** rolado estritamente em `depth === 0` nas Estruturas/Oráculos WF e integrado ao botão `d100` do `Roller.vue`.
- [x] Aba **`Tabelas do Ermo (Wasteforged)`** (`OWasteforged.vue`) adicionada dentro de `ORÁCULOS`.
- [ ] **Pendente na seção `ORÁCULOS`:** Os demais painéis de `Oracles.vue` (`OSpace`, `OPlanet`, `OStarship`, `ODerelict`, `OVault`, `OCreature`, `OSettlement`) continuam consultando as tabelas espaciais cruas de Starforged e exibindo campos como *Objeto Estelar*, *Observado do Espaço* e *Frota*.

---

## 5. Pontos Críticos da Auditoria Inicial (Status)

- [x] **1. Isolamento do `IndexedDB` (`src/lib/db.ts`):** Renomeado de `'StargazerDB'` para `'WasteforgedDB'` e prefixos de exportação alterados para `Wasteforged-...`.
- [x] **2. Conversão Markdown → HTML nos Ativos (`wasteforgedAssets.ts` e `store/assets.ts`):** Implementado `mdToHtml()` nos 16 ativos nativos e em ativos customizados com sintaxe Markdown.
- [ ] **3. Ícones Locais Offline (`src/lib/icons.ts`):** URL externa `raw.githubusercontent.com` foi removida (**ótimo**), **porém**:
  - 10 nomes de ícones configurados não existem no pacote `mdi-v5` instalado (renderizando vazios);
  - `Asset.vue` passa nomes em português para um mapa em inglês;
  - Os ícones do mapa (`icon.star`, `icon.planet`, `icon.starship`, `icon.sighting`) ainda carregam imagens de sóis, planetas, espaçonaves e cometas de `src/assets/space|planets|stars/`.
- [x] **4. Escala da Trilha de Contaminação (`ContaminationTrack.vue`):** Implementada com progressão `1/2/4/8/12` sobre `40 marcas`.
- [x] **5. Idioma Padrão Inicial (`src/lib/config.ts`):** `NewConfig()` inicia em `locale: 'pt-BR'` com `starfield: false`.

---

## 6. Mapeamento Técnico Arquivo por Arquivo (Checklist)

| Caminho no Repositório | Status | Observação |
| :--- | :---: | :--- |
| `scripts/build_structures_json.py` & `scripts/build_wasteforged_core.py` | [x] | Criados; compilam Estruturas, Oráculos WF, 13 Verdades e Movimentos. |
| `stargazer/src/lib/dataforged.ts` | [ ] | **Parcial:** Injetou Verdades e Movimentos, mas **não substituiu** `Oracle Categories` pelos oráculos limpos de `ironsworn-base/` nem adaptou termos dos ativos. |
| `stargazer/package.json` & `stargazer/quasar.config.js` | [x] | Nome, descrição e cores do manifesto PWA atualizados. |
| `stargazer/public/icons/*`, `favicon.ico`, `logo.png` | [ ] | **Não alterado:** ainda usam a arte espacial original do Stargazer. |
| `stargazer/src/lib/db.ts` & `src/lib/config.ts` | [x] | `WasteforgedDB`, `pt-BR`, `rustAmber`, `starfield: false`, `topoGrid: true`. *(Falta atualizar `defaultRegions` para Urbana / Terras Baldias / Desolação).* |
| `stargazer/src/lib/theme.ts`, `quasar.variables.scss`, `app.scss` | [x] | 5 temas pós-apocalípticos + CRT suave. *(Falta remover `bg-blue-grey`/`#ECEFF4` nos inputs e `.contamination` em `Move.vue`).* |
| `stargazer/src/lib/colours.ts` & `src/lib/icons.ts` | [ ] | **Parcial:** cores atualizadas, mas `icons.ts` tem 10 ícones `mdi-v5` inválidos e ainda retorna PNGs/WebPs de planetas, estrelas e naves no mapa (substituir por vetores SVG open-source locais em `src/assets/wasteland/`). |
| `stargazer/src/components/Tracks/ResourceTrack.vue` & `ContaminationTrack.vue` | [x] | Bloqueios `X` e Contaminação funcionando *(ajustar botão RadAway grátis)*. |
| `stargazer/src/components/Tracks/ScrapLedger.vue` | [ ] | **Parcial:** UI pronta, mas falta travar fração de Item Único e integrar Barra Abstrata ao `Upkeep`/compra. |
| `stargazer/src/components/Widgets/ChemsBar.vue` | [ ] | **Parcial:** precisa alinhar às regras oficiais de *Curar (+1)*, `+1 Ímpeto` ao injetar e bônus/rebote real nas rolagens. |
| `stargazer/src/components/Widgets/SojournModal.vue` | [ ] | **Parcial:** corrigir reset ao reabrir, `recalculateMomentumLimits`, trava de escolhas e alvo de `Reparar`. |
| `stargazer/src/data/wasteforgedAssets.ts`, `Assets.vue`, `Asset.vue` | [ ] | **Parcial:** catálogo e controles prontos; corrigir ícone em `Asset.vue`, atalho da Rádio em *Voz do Ermo* e `Lucky` vs `Jinx`. |
| `stargazer/src/components/Combat/*` (`useCombatUi.ts`, `CombatResultCard.vue`, `SufferMovesSection.vue`) | [ ] | **Parcial:** corrigir teto `X` de Saúde em `adjustMeter` e modais de *Ghoul/Colapso* em `triggerContaminationSuffer`. |
| `stargazer/src/lib/livingTruths.ts`, `Campaign.vue`, `Truth.vue`, `Faction.vue` | [ ] | **Parcial:** sincronizar `Truth.vue` com presets/load e importar `FactionStanding` em `Faction.vue`. |
| `stargazer/src/lib/structures.ts` & `WasteforgedStructures.vue` | [x] | Motor recursivo, Dado de Bizarrices `depth === 0`, Encontros e Rádio funcionando *(trocar ícone `mdi-clock-plus-outline`)*. |
| `stargazer/src/components/Oracles/Oracles.vue` & `O*.vue` | [ ] | **Parcial:** `OWasteforged.vue` criado, mas `OSpace`, `OPlanet`, `OStarship`, `ODerelict`, `OVault` continuam espaciais. |
| `stargazer/src/pages/Sector.vue`, `HexMap.vue`, `Cell.vue`, `S*.vue`, `sector.ts`, `generators.ts`, `names.ts` | [ ] | **Pendente (Foco Principal):** adaptar integralmente o mapa, cartões, geradores e as 3 áreas (**Urbana**, **Terras Baldias**, **Desolação**). |
| `stargazer/src/i18n/pt-BR.ts`, `reference.ts`, `QuickSearchModal.vue`, `MainLayout.vue` | [x] | Base traduzida e `Ctrl+K` indexando Estruturas *(restam ajustes de termos do Setor/Mapa)*. |
| `e2e/` & `verify-pr.sh` | [x] | Testes atualizados na Rodada 1 *(expandir na Rodada 2 para cobrir o novo Mapa do Ermo e correções de regras)*. |

---

## 7. Plano de Implementação em 6 Fases (Status da Rodada 1)

- [x] **Fase 1 — Identidade, Isolamento e Atmosfera Visual:** Concluída na base (`WasteforgedDB`, 5 paletas, boot, CRT suave) — *resta limpar inputs `bg-blue-grey` e favicons*.
- [ ] **Fase 2 — Pipeline de Dados (`dataforged`, Oráculos, Movimentos, 13 Verdades e 16 Ativos):** Movimentos, 13 Verdades, Estruturas e 16 Ativos concluídos — **falta substituir as tabelas de Oráculos espaciais do Dataforged e normalizar termos nos ativos herdados**.
- [ ] **Fase 3 — Ficha de Sobrevivência Completa:** Componentes criados — **faltam correções de regra em `ChemsBar.vue`, `ScrapLedger.vue` e ícones de `Asset.vue`**.
- [ ] **Fase 4 — Combate, Sofrimento e Recuperação (`Estadiar`):** Fluxo criado — **faltam correções de estado em `SojournModal.vue`, clamp de Saúde em `useCombatUi.ts` e modais de Colapso em Combate**.
- [x] **Fase 5 — Motor de Estruturas, Rádio do Ermo, Dado de Bizarrices e Verdades Vivas:** Concluída e funcional — *resta apenas sincronizar `Truth.vue` ao clicar nos botões de preset*.
- [ ] **Fase 6 — Mapa Hexagonal do Ermo, PWA Offline, Licenciamento e Testes E2E:** **Incompleta no Mapa do Ermo** (ainda exibe estrelas, planetas, órbitas e naves espaciais).

---

## 8. Diagnóstico Profundo: Aba Ermo Não Adaptada & As 3 Áreas do Jogo

### 8.1. O Que Ainda Está Espacial na Aba `Ermo` (`/sector`) e em `Oráculos`

Na Rodada 1, apenas os nomes superficiais em `enums.sectorItem` foram trocados (`Star → Marco & Clima`, `Planet → Sub-região & Bioma`, etc.), mas toda a mecânica interna, os campos de formulário, os ícones e as tabelas sorteadas continuaram sendo os de *Starforged*:

1. **Planetas e Gigantes Gasosos (`SPlanet.vue`, `OPlanet.vue`, `generators.ts`, `pt-BR.ts`):**
   - O seletor de tipo ainda lista classes planetárias como **`Joviano`** (gigante gasoso!), **`Fragmentado`** (planeta partido em órbita), **`Vital`** e **`Fornalha`**;
   - O cartão exibe literalmente o campo **`Observado do Espaço`** (`Observed_From_Space`, sorteando *"Anéis planetários complexos"*, *"Numerosas luas"*, *"Anomalia gravitacional orbital"*);
   - `NameInput kind="planet"` sorteia nomes alienígenas de Starforged, e `icon.planet()` renderiza imagens `.webp` de **globos planetários vistos do espaço** (`src/assets/planets/*.webp`).
2. **Estrelas, Sóis e Buracos Negros (`SStar.vue`, `OSpace.vue`, `sector.ts`, `names.ts`):**
   - Clicar em *Adicionar em branco* (`NewStar()` em `sector.ts` L199) chama `oracle.star()` (nomes de estrelas reais como *Aldebaran, Proxima*) e `Stellar_Object` (*"Anã vermelha fumegante"*, *"Estrela de nêutrons"*, *"Buraco negro"*);
   - `SStar.vue` usa `NameInput kind="star"` e `oracle-id="Starforged/Oracles/Space/Stellar_Object"`, exibindo ícones `.png` de **estrelas e buracos negros** (`src/assets/stars/*.png`);
   - O diálogo de opções do mapa (`Sector.vue` L241) ainda exibe o toggle **`Estrelas`** (`starfield`).
3. **Órbitas, Vácuo e Naves Estelares nos Outros Cartões (`SSettlement`, `SDerelict`, `SVault`, `SStarship`, `SCreature`, `SSighting`):**
   - `NewSettlement()` e `NewVault()` criam itens com localização padrão **`Orbital`**, e `NewDerelict()` cria **`Espaço Profundo`** + tipo **`Nave Estelar`**! Os seletores `enums.location` exibem **`Superfície Planetária / Orbital / Espaço Profundo`**;
   - `SStarship.vue` exibe o campo **`Frota`** (`Fleet`) e sorteia caças/couraçados espaciais com ícone `spaceship.svg`;
   - `SCreature.vue` oferece o ambiente **`Espaço`** (`EEnv.Space`), gerando formas de vida do vácuo;
   - `SSighting.vue` sorteia `Space/Sighting` com ícones `comet.svg`, `asteroid.svg` e `nebula.svg`.
4. **Terminologia e Nomes de "Setor" (`Sector.vue`, `names.ts`, `pt-BR.ts`):**
   - A interface ainda exibe *"Nome do setor"*, *"Setor: {name}"*, *"Notas do Setor"* e *"Importar NPC do Setor"*;
   - `rollSectorName()` (`names.ts` L38) combina substantivos femininos com adjetivos masculinos de Starforged, gerando nomes quebrados em português como **`"Brecha Maldito"`** ou **`"Desolação Cinzento"`**, além de termos sci-fi (*Sulaco, Cortânio, Vazio*).

---

### 8.2. Proposta Oficial: As 3 Áreas do Ermo (`Urbana`, `Terras Baldias`, `Desolação`)

Em vez da divisão espacial (*Terminus / Outlands / Expanse*) ou da renomeação anterior (*Rotas de Caravana / Ermo Disputado / Zona Zero*), o mapa do **Wasteforged** deve estruturar suas zonas geográficas nas **3 Áreas Clássicas do Pós-Apocalipse** (preservando internamente o enum `ERegion` para compatibilidade total com saves existentes):

| Chave Interna (`ERegion`) | Nome da Área na UI | Conceito & Atmosfera no Jogo | Impacto na Geração Procedural (`Explorar Hexágono`) |
| :--- | :--- | :--- | :--- |
| **`ERegion.Terminus` → `Urbana`** | **Urbana** *(Cidades & Ruínas)* | Antigas metrópoles e centros industriais densos, repletos de arranha-céus colapsados, hospitais, metrôs alagados, shopping centers, redes elétricas e alta concentração de tecnologia pré-queda. | • **Locais principais (70%):** Ruínas densas (`lugares-tabela-mestra`: hospitais, metrôs, fábricas, arranha-céus, centros comerciais).<br>• **Enclaves (30%):** Assentamentos verticais em prédios/estádios ou estações subterrâneas.<br>• **Ameaças:** Saqueadores territoriais, infectados/emboscadas em interiores, autômatos de segurança.<br>• **Saques:** Maior chance de tags `[Eletrônica/Nuclear]` e `[Química/Médica]` (`Valor 2–4`). |
| **`ERegion.Outlands` → `Terras Baldias`** | **Terras Baldias** *(Estradas & Fronteira)* | Vastas extensões abertas entre cidades: rodovias rachadas, desertos de poeira, cânions, represas secas, ferros-velhos, postos de troca, fazendas improvisadas e rotas de comboios. | • **Enclaves (45%):** Vilas muradas de sucata, entrepostos comerciais, torres de rádio.<br>• **Comboios & Veículos (30%):** Caravanas mercantes, patrulhas motorizadas, comboios de saqueadores.<br>• **Ruínas/Marcos (25%):** Pontes quebradas, postos de gasolina, bases rodoviárias, minas.<br>• **Saques:** Combustível, peças `[Mecânica]`, água e comércio (`Valor 1–3`). |
| **`ERegion.Expanse` → `Desolação`** | **Desolação** *(Epicentro do Cataclisma)* | Onde o cataclisma atingiu com força total: crateras vitrificadas, mares radioativos/tóxicos, zonas de quarentena letal, falhas tectônicas, tempestades químicas e instalações secretas intactas. Quase nenhuma civilização humana. | • **Enclaves humanos raríssimos (≤ 10%):** Apenas postos científicos blindados, cultistas da contaminação ou refúgios extremos.<br>• **Bunkers & Instalações (40%):** Silos militares, laboratórios ocultos, abrigos subterrâneos lacrados.<br>• **Anomalias & Feras Alfa (50%):** Mutantes colossais, enxames letais, fenômenos bizarros.<br>• **Regras automáticas:** Alerta de **Contaminação Ambiental (*Formidável/Extremo*)**, Dado de Bizarrices elevado e relíquias **`Valor 4–5`**. |

> **Dica de UX adicional:** Permitir que a Área (`Urbana`, `Terras Baldias`, `Desolação`) seja definida **por Região/Mapa** (padrão da região inteira) **e opcionalmente sobrescrita por Hexágono (`cell.zoneOverride`)**, para que um mesmo mapa regional possa ter um centro **Urbano**, cercado por **Terras Baldias**, e uma cratera de **Desolação** no canto!

---

### 8.3. Como Adaptar Cada Objeto do Mapa Hexagonal (Zero Vestígios Espaciais)

| Chave Interna | Antes (Espacial) | Novo em **Wasteforged** | Mudanças Obrigatórias nos Componentes (`S*.vue`), `icons.ts` e `generators.ts` |
| :--- | :--- | :--- | :--- |
| **`stars` (`SStar.vue`)** | Estrela / Objeto Estelar | **Condição Ambiental & Marco** | Remover `StarNames` e `Stellar_Object`. Gerar **Clima/Condição da Zona** (tempestade de cinzas, chuva ácida, nevoeiro tóxico, calor escaldante, noite perpétua) + **Marco Visual de Horizonte** (torre caída, viaduto partido, cratera). Ícone MDI/SVG terrestre (`mdi-weather-lightning-rainy`, `mdi-radioactive`, `mdi-bridge`). |
| **`planets` (`SPlanet.vue`)** | Planeta (`Joviano`, `Observado do Espaço`) | **Terreno / Bioma Local** | Substituir `EPClass` na UI pelos **11 Biomas do Ermo** de `biomas-planetside.md` (*Ermo Desértico, Zona Incinerada, Cemitério Urbano, Inverno de Cinzas, Tempestade Tóxica, Floresta Mutante, Costa/Pântano, Cânions, Crateras, Zona Contaminada, Vale Fértil* — removendo *Joviano*!). Renomear `Atmosfera` → **Qualidade do Ar**, `Observado do Espaço` → **Vista no Horizonte**, `Vida` → **Fauna & Vegetação**. Ícones topográficos terrestres. |
| **`settlements` (`SSettlement.vue`)** | Assentamento (`Orbital`, `Espaço Profundo`) | **Enclave** | Substituir `ESLocation` por **Implantação Terrestre**: `Superfície / Murado`, `Subterrâneo / Metrô` e `Elevado / Topo de Ruína` (padrão `Superfície`). Usar tabelas de `assentamentos-e-faccoes.md` + `ashes-inspired/enclaves-e-crises.md` (Recurso Principal, Liderança e Crise Atual). |
| **`ships` (`SStarship.vue`)** | Nave Estelar + `Frota` | **Comboio / Patrulha** | Renomear `Frota` → **Composição / Escolta** e `Classe` → **Tipo de Veículo** (caminhão de guerra, caravana de carga, buggy de batedores, trem blindado, barcaça fluvial). Ícone de veículo terrestre. |
| **`derelicts` (`SDerelict.vue`)** | Destroço (`Nave Estelar`, `Espaço Profundo`) | **Ruína Explorável** | Padrão terrestre (`Superfície` / `Subterrâneo`) e tipos de `lugares-tabela-mestra.md` (*Hospital, Fábrica, Metrô, Shopping, Prisão, Arranha-céu, Base Militar, Veículo Colossal Encalhado*). Conectar as 8 zonas diretamente a `ironsworn-base/ruinas-derelicts.md`. |
| **`vaults` (`SVault.vue`)** | Cofre Precursor Alienígena (`Orbital`) | **Bunker / Instalação Selada** | Remover vocabulário alienígena/orbital. Gerar abrigos subterrâneos numerados, laboratórios corporativos pré-queda, silos automatizados ou cofres governamentais usando `estruturas/exploracao/ruina-selada` + `lugares-tags-e-ruinas.md`. |
| **`creatures` (`SCreature.vue`)** | Criatura (`Espaço`) | **Criatura / Mutante / Máquina** | Substituir `EEnv.Space` na UI por **Zona Contaminada / Subterrâneo** (`Terra, Subterrâneo/Interior, Pântano/Água, Ar, Zona Contaminada`). Respeitar a **Verdade Viva 8** (*Natureza Selvagem Comum* vs. *Mutantes*). |
| **`sightings` (`SSighting.vue`)** | Avistamento Espacial (cometas, nebulosas) | **Sinal, Rastro ou Anomalia** | Gerar sinais de rádio, colunas de fumaça, bloqueios de estrada, rastros de horda ou anomalias físicas (`ashes-inspired/mutacoes-e-anomalias.md`). |

> **Vetores SVG prontos para o Mapa (100% Offline):** Em vez de manter os arquivos espaciais (`assets/planets/*.webp`, `assets/stars/*.png`, `assets/space/*.svg`), baixar e embutir **vetores SVG open-source** localmente em `stargazer/src/assets/wasteland/` a partir do [**game-icons.net**](https://game-icons.net/) (licença **CC BY 3.0**, já creditado na janela *Sobre* do próprio Stargazer!) — ex.: `ruined-city`, `radio-tower`, `bunker`, `desert`, `radiation`, `biohazard`, `armored-truck`, `campfire`, `skull`, `toxic-cloud`, `radar-sweep` — garantindo visual coeso, leve e 100% funcional offline no PWA.

---

## 9. Auditoria Pós-Rodada 1: Novos Bugs, Erros de Regra e Melhorias Encontradas

Durante a inspeção completa do código implementado na Rodada 1, foram identificados **14 pontos reais** (divididos entre bugs visuais/funcionais, divergências com as regras escritas em `docs/01-regras/` e melhorias de acabamento):

### 9.1. Bugs Críticos e Funcionais

- [ ] **1. Dez ícones configurados não existem no pacote `mdi-v5` (renderizam invisíveis na tela):**
  - `quasar.config.js` carrega `mdi-v5`, mas `icons.ts`, `WasteforgedStructures.vue`, `SojournModal.vue` e `livingTruths.ts` referenciam 10 ícones adicionados apenas em versões mais novas do Material Design Icons (ou com nomes incorretos):
    - `mdi-bunker` (**ativo #1 *Morador de Vault* fica sem ícone!** → usar `mdi-shield-home` ou `mdi-door-closed-lock`);
    - `mdi-clock-plus-outline` (botões **"Criar Relógio de Campanha"** e **"+1 Relógio"** → usar `mdi-clock-outline` ou `mdi-timer-outline`);
    - `mdi-truck-cargo-container` (usar `mdi-truck`), `mdi-wrench-clock` (usar `mdi-wrench`), `mdi-missile` (usar `mdi-rocket`), `mdi-bow-arrow` (usar `mdi-bullseye-arrow`), `mdi-candelabra` (usar `mdi-candle`), `mdi-hand-wave` (usar `mdi-hand`), `mdi-axe-battle` (usar `mdi-axe`), `mdi-scarf` (usar `mdi-bandage` ou `mdi-medal-outline`).
- [ ] **2. Todos os Ativos de Starforged/SI perdem o ícone na Ficha e ao serem renomeados (`src/components/Assets/Asset.vue` L16):**
  - No cabeçalho do cartão equipado na ficha, o código chama `icon.asset(data.title, false)`. Como `data.title` está em **português** (ex.: `"Nave Estelar"`, `"Franco-Atirador"`, `"Sucateiro"`) — ou foi **renomeado pelo jogador** — e `ASSET_LOCAL_ICONS` em `icons.ts` só tem chaves em **inglês** (`starship`, `sniper`, `scavenger`), 100% dos ativos herdados caem no ícone genérico `mdi-card-bulleted-outline`!
  - **Correção:** Resolver o ícone sempre a partir de `data.id` ou do nome canônico em inglês via `data.dfId` (igual já é feito na gaveta `Assets.vue` L271–275).
- [ ] **3. Crash ao salvar resultados no Diário quando não há entradas (`src/store/campaign.ts` L102):**
  - `appendToJournal(index, text)` executa `this.data.journal[index].content += text` sem verificar se `this.data.journal[index]` existe. Se o jogador apagar todas as notas do Diário e clicar em *"Salvar no Diário"* (em Estruturas, Rádio, Rolador, Combate ou Estadiar), ocorre `TypeError: Cannot read properties of undefined`.
  - **Correção:** Se `!this.data.journal.length`, criar automaticamente `NewJournal()` antes de concatenar.
- [ ] **4. Cura na aba Combate ignora os Bloqueios `X` da Contaminação (`src/components/Combat/useCombatUi.ts` L300):**
  - `adjustMeter('health', +1)` faz clamp em `tr.max` (`5`) em vez de `getEffectiveMaxHealth(campaign.data.character)`. Assim, recuperar Saúde via *Suportar Ferimentos* ou barra inferior de Combate permite ultrapassar as caixas bloqueadas com `✕`!
- [ ] **5. Quatro bugs no Assistente `Estadiar no Enclave` (`src/components/Widgets/SojournModal.vue`):**
  1. **Estado preso ao reabrir:** `upkeepPaid`, `rollOutcome`, `rollSummary`, `recoveriesLeft` e `appliedLog` não são limpos quando o modal fecha/abre (`watch(() => props.modelValue)` ausente);
  2. **`Ímpeto Máx` e `Reset` não recalculam ao limpar Impactos:** `clearImpact('Wounded' | 'Shaken' | 'Battered' | 'Unprepared')` altera `marked = false`, mas esquece de chamar `recalculateMomentumLimits(char)`;
  3. **Recuperações ilimitadas:** Os botões de recuperação continuam clicáveis mesmo quando `recoveriesLeft === 0` ou antes/depois de uma Falha;
  4. **`Reparar` recarrega trilhas que não são veículos:** `applyRecovery('repair')` soma pontos em *qualquer* `asset.track` da ficha (incluindo o *Estoque de Doses* do *Químico do Ermo* e a Saúde de Companheiros!). Deve filtrar estritamente veículos (`Command Vehicle`, `Support Vehicle`, `Power Armor`).
- [ ] **6. Predefinições das 13 Verdades não atualizam a UI interna de `Truth.vue` (`src/components/Truth.vue` L96–137):**
  - Clicar em uma das 4 Predefinições Rápidas em `Campaign.vue` (ou carregar uma campanha salva) grava o texto em `campaign.data.truths[id]`, mas `Truth.vue` não sincroniza `optSelect`, `optID` e `subOpts` a partir do valor salvo — deixando os dropdowns em branco e ocultando tanto as subtabelas condicionais quanto o *Gancho de Missão (Quest Starter)*.
- [ ] **7. Células do mapa contendo apenas `Ganchos de Propósito` (`hooks`) ficam invisíveis (`HexMap.vue` L210 & `Sector.vue` L349):**
  - Se o jogador adicionar apenas um *Gancho de Propósito* em uma célula vazia, `HexMap.vue` cria um gradiente SVG com `0` stops (sem cor e sem ícone) e `Sector.vue` não lista a célula nos resultados abaixo do mapa.

---

### 9.2. Incoerências com as Regras Oficiais de Wasteforged (`docs/01-regras/`)

- [ ] **8. Remover Fármacos (*Chems*) das Regras Gerais e da Ficha Global (`ChemsBar.vue` & `03-contaminacao-sucata-e-bizarrices.md`):**
  - Na Rodada 1, `ChemsBar.vue` e o botão *RadAway* em `ContaminationTrack.vue` foram colocados para todos os personagens (e divergiam da regra de *Curar (+1)* e rebote).
  - **Nova diretriz (Seção 10.1):** **Retirar `ChemsBar.vue` da Ficha** e **remover a Seção 4 ("Fármacos e Químicos")** de `docs/01-regras/03-contaminacao-sucata-e-bizarrices.md` (além do botão *RadAway* solto em `ContaminationTrack.vue`), concentrando toda a mecânica de uso/destilação de fármacos exclusivamente dentro do cartão do ativo **`Químico do Ermo`** (ou novos ativos dedicados). Quem não tiver o ativo cura normalmente via movimento **`Curar`**.
- [ ] **9. `ScrapLedger.vue` permite gastar frações de `Item Único` e trava na `Barra Abstrata`:**
  - Pela regra (`03-contaminacao-sucata-e-bizarrices.md` L89), um **Item Único / Indivisível** (`!entry.divisible`, ex.: protótipo de Valor `4`) **não** pode ter `1` ponto gasto diretamente em `Pagar Upkeep`, `Comprar +1 Suprimento` ou clique nos círculos — ele precisa ser gasto inteiro ou antes convertido via **Liquidar (`-1 passo` → Valor `3` divisível)**;
  - Quando o jogador alterna para o modo **`Barra Abstrata`** (`detailedMode = false`), `totalAvailableValue` continua somando apenas `ledger.entries` (que fica `0`), bloqueando os botões de `Upkeep` e compra `1×/Estadia`.
- [ ] **10. `Suportar Contaminação` na aba Combate (`useCombatUi.ts` L1035) ignora *Ghoul* e *Colapso Celular*:**
  - Ao sofrer contaminação por dentro de `CombatPanel.vue` ou `SufferMoveDialog.vue`, `triggerContaminationSuffer()` ignora `res.canChooseGhoulMetabolism` (não oferece `+1 Saúde 1×/cena` ao *Ghoul*) e, quando ocorre `cellularCollapseTriggered` (`5/5 X`), cria apenas um alerta genérico `Faça um Movimento de Sofrimento (-5)` em vez de abrir o teste de **Colapso Celular (`+corpo`/`+carisma`)** ou **Surto Feral (`+carisma`)**.

---

### 9.3. Incoerências Terminológicas, Curadoria e Polimento de UI

- [ ] **11. Reverter nomes dos Atributos para o padrão de *Starforged* (`Gume, Coração, Ferro, Sombra, Centelha`) no Site E na Documentação (`docs/`):**
  - **Decisão revisada:** Renomear os 5 atributos (*Agilidade, Carisma, Corpo, Sombra, Mente*) introduziu complexidade desnecessária e conflito com os 69+ ativos e movimentos originais de *Starforged* e *Sundered Isles*. Manter **`Gume, Coração, Ferro, Sombra, Centelha`** permite reciclar qualquer ativo original sem reescrever textos.
  - **Onde atualizar no Site (`stargazer/`):** `src/i18n/pt-BR.ts` (`stats.*`), `src/data/reference.ts`, `ChemsBar.vue`, `ContaminationTrack.vue`, `SojournModal.vue`, `Asset.vue` (*Power Armor* / *Devoto*), `src/data/wasteforged-assets.json` e recompilar `wasteforged-core.json`.
  - **Onde atualizar na Documentação (`docs/`):** **Toda a documentação também deve ser atualizada** para refletir os nomes padrão — `docs/01-regras/02-criacao-personagem.md`, `03-contaminacao-sucata-e-bizarrices.md`, `04-movimentos.md`, `docs/02-ativos/00-guia-de-ativos.md`, `01-ativos-originais-selecionados.md`, `02-ativos-criacoes-wasteforged.md`, `wasteforged-assets-stargazer.json`, `docs/03-estruturas/*` e `docs/05-web-stargazer/*`.
  - *(Opcional: manter `Ímpeto` ou padronizar `Momentum` nos ativos herdados conforme preferência, mas os 5 atributos ficam 100% no padrão `Gume / Coração / Ferro / Sombra / Centelha`.)*
- [ ] **12. Alinhamento da curadoria de Ativos (`wasteforgedAssets.ts` vs. `01-ativos-originais-selecionados.md`):**
  - `Starforged/Assets/Path/Jinx` (*Azarado*) foi incluído em `RECOMMENDED_ASSET_DF_IDS` no lugar de *Sortudo (Lucky)* (em `01-ativos-originais-selecionados.md`, *Azarado* está na Seção 7 Opcional);
  - Documentar ou adicionar os 6 ativos de *Sundered Isles* citados em `01-ativos-originais-selecionados.md` que não constam no pacote atual do `dataforged` (*Flagship, Musketeer, Scattershot, Lucky, Peddler, Scholar*).
- [ ] **13. Atalhos e conexões de UX faltantes do plano original:**
  - Adicionar botão **`📻 Sintonizar Rádio`** dentro dos controles táticos do ativo *Voz do Ermo* (`Asset.vue`);
  - Conectar `livingTruths.magicMode !== 'none'` a uma sugestão/atalho para exibir ativos sobrenaturais na aba Ativos;
  - Importar explicitamente o tipo `FactionStanding` no `<script>` de `Faction.vue` (hoje usado apenas no template `val as FactionStanding`).
- [ ] **14. Acabamento de textos residuais e PWA (`pt-BR.ts` & `public/`):**
  - Atualizar os avisos `loadCustomAssetsWarn` / `loadCustomOraclesWarn` e `aboutThanksSuffix` / `aboutPlanetTokens` em `pt-BR.ts` (ainda mencionam *"O Stargazer tenta remover..."* e *"Tokens de planetas"*);
  - Substituir `public/favicon.ico`, `public/logo.png` e `public/icons/*` por ícones com identidade visual de **Wasteforged**.

---

## 10. Filosofia Core Enxuto (Tudo Específico em Ativos) & Plano do Playkit

### 10.1. Regra de Ouro do Sistema: Núcleo Simples + Mecânicas Específicas nos Ativos

Para manter o **Wasteforged** rápido de aprender, fácil de jogar na mesa e 100% compatível com a reciclagem de ativos e movimentos de *Ironsworn: Starforged* e *Sundered Isles*, o jogo adota um **núcleo enxuto**:

1. **5 Atributos Padrão (Site + Documentação):** **`Gume, Coração, Ferro, Sombra, Centelha`** — sem renomeações artificiais que exijam traduzir cartas originais.
2. **Motor de Rolagem Único:** `1d6 + atributo + bônus` contra `2d10` (Sucesso Forte / Sucesso Fraco / Falha).
3. **Ímpeto (Momentum):** Pode ser queimado no lugar de `1d6 + atributo + bônus` para virar uma rolagem e volta ao valor de reinício (`2`, ou menor com Impactos).
4. **Jogar com Movimentos** (+ Contaminação, Sucata e Dado de Bizarrices como base do gênero pós-apocalíptico).
5. **Tudo o que for específico vai para os Ativos:**
   - **Fármacos (*Chems*):** Deixam de ser subsistema global da ficha (`ChemsBar.vue` removido) e passam a existir apenas via Ativo (ex.: *Químico do Ermo*), onde a própria carta guarda o estoque de doses e os efeitos químicos.
   - **Equipamentos, Armas Especiais e Armaduras Motorizadas:** Continuam 100% encapsulados em seus respectivos Ativos (*Power Armor*, *Armamento Pesado*, *Stealth Boy*, *V.A.T.S.*).
   - **Ativos com Trilhas de Progresso Próprias (Ideia de Expansão):** Seguindo o modelo de *Ironsworn / Starforged*, ativos podem introduzir suas próprias barras/mecânicas sem engordar o livro básico — por exemplo, um ativo **Caçador de Recompensas** com uma barra de progresso de **Renome** no nível 1 que avança a cada alvo capturado/eliminado e, ao ser completada, consagra o personagem como uma lenda e concede **+1 Ativo gratuito**.

> **Ação obrigatória na documentação (`docs/`):**
> - [ ] Reverter `Agilidade / Carisma / Corpo / Mente` para **`Gume / Coração / Ferro / Sombra / Centelha`** em todos os arquivos de `docs/01-regras/`, `docs/02-ativos/`, `docs/03-estruturas/` e `docs/05-web-stargazer/`;
> - [ ] Remover a Seção 4 (*Fármacos e Químicos*) de `docs/01-regras/03-contaminacao-sucata-e-bizarrices.md` e consolidar as regras de fármacos dentro do ativo **Químico do Ermo** em `docs/02-ativos/02-ativos-criacoes-wasteforged.md` e `wasteforged-assets-stargazer.json`.

---

### 10.2. Plano do Playkit Imprimível / PDF (Viável com o Material Atual)

O repositório `docs/` já reúne conteúdo completo (regras, 13 Verdades, Movimentos, 16 Ativos originais, Estruturas e 19 arquivos de Oráculos) para montar um **Playkit completo em PDF (A4)** pronto para mesa ou solo:

- [ ] **Pré-requisito 1:** Concluir a padronização dos atributos (`Gume, Coração, Ferro, Sombra, Centelha`) e a migração de Fármacos para Ativo na documentação (`docs/`).
- [ ] **Pré-requisito 2:** Definir se a 1ª versão do Playkit será **Playtest** (termos atuais) ou já **Open-Source CC BY 4.0** (aplicando a tabela da Seção 2.3).
- [ ] **Componentes do Playkit (PDF A4):**
  1. **Ficha do Sobrevivente (1–2 págs.):** 5 atributos padrão, Saúde com `5` caixas marcáveis de bloqueio `X`, Espírito, Suprimentos, Ímpeto, Trilha de Contaminação (`10 caixas / 40m`), Registro de Sucata (`Valor 1–5`, Tags, `Upkeep`), Impactos e Legados;
  2. **Folha de Campanha & 13 Verdades:** Checkboxes das 13 Verdades + resumo dos 4 presets (*Fallout, Dying Light, Horizon, Realismo Sombrio*);
  3. **Mapa Hexagonal do Ermo (Imprimível):** Grade hexagonal com legenda das 3 áreas (**Urbana**, **Terras Baldias**, **Desolação**) e espaços para Enclaves, Ruínas, Bunkers e Rotas;
  4. **Baralho dos 16 Ativos de Wasteforged:** Cartas diagramadas 3×3 por página A4 para imprimir e recortar (incluindo *Químico do Ermo* autocontido);
  5. **Guia de Referência Rápida:** Resumo do núcleo (`1d6 + atrib. + bônus vs 2d10`), Movimentos essenciais, tabela de Contaminação/Sucata/Bizarrices e Estruturas + Oráculos principais.
