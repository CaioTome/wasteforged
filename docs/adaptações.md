---
id: guia-mestre-adaptacoes-stargazer-wasteforged
tipo: documento-arquitetura-e-design
versao: 1.0
---

# Guia Mestre de Adaptação: Transformando o Stargazer no Site Ideal de Wasteforged

> **Objetivo deste documento:** Consolidar em um único lugar **tudo o que precisa ser criado, alterado, renomeado e reestilizado** no repositório atual (`stargazer/` + `dataforged/` + `e2e/`) para transformar o *Stargazer* (originalmente um app de exploração espacial para *Starforged*) na plataforma web definitiva para jogar **Wasteforged** — cobrindo identidade, sugestões de nomes (branding, UI e higienização CC BY 4.0), paletas de cores, UX ideal de sobrevivência, arquitetura de dados e roteiro técnico arquivo por arquivo.

---

## Sumário

1. [Visão Geral e Princípios de Arquitetura](#1-visão-geral-e-princípios-de-arquitetura)
2. [Sugestões de Nomes (Site, Interface e Higienização CC BY 4.0)](#2-sugestões-de-nomes-site-interface-e-higienização-cc-by-40)
3. [Identidade Visual, Paletas de Cores, Tipografia e Atmosfera](#3-identidade-visual-paletas-de-cores-tipografia-e-atmosfera)
4. [O Que Mudar e Criar em Cada Área do Site (Funcionalidades & UX)](#4-o-que-mudar-e-criar-em-cada-área-do-site-funcionalidades--ux)
5. [Pontos Críticos Descobertos na Auditoria do Código Atual](#5-pontos-críticos-descobertos-na-auditoria-do-código-atual)
6. [Mapeamento Técnico Arquivo por Arquivo](#6-mapeamento-técnico-arquivo-por-arquivo)
7. [Plano de Implementação em 6 Fases](#7-plano-de-implementação-em-6-fases)

---

## 1. Visão Geral e Princípios de Arquitetura

O *Stargazer* atual já possui uma fundação excelente em **Vue 3 + Quasar + Pinia + Dexie (`IndexedDB`) + `vue-i18n`**, incluindo ficha reativa, painel completo de combate, mapa hexagonal SVG, relógios, diário rico e suporte a temas dinâmicos. Porém, sua estética (azul-gelo espacial `Nord`), sua taxonomia (*Estrelas, Planetas, Naves, Votos de Ferro*) e seus geradores ainda respiram *space opera*.

Para que ele se torne **o site ideal para jogar Wasteforged**, a adaptação seguirá **4 princípios técnicos**:

1. **Preservar chaves internas canônicas, transformar a camada semântica e visual:** Manter chaves TypeScript internas como `edge | heart | iron | shadow | wits`, `Terminus | Outlands | Expanse`, `vows` e os 6 tipos de `ISGAsset` (`Path`, `Companion`, `Command Vehicle`, `Support Vehicle`, `Module`, `Deed`). Isso evita refatorações frágeis e reaproveita 100% da lógica validada de salvamento, combate e relógios.
2. **Zero configuração manual para o jogador (*Batteries Included*):** O jogador **não** deve precisar baixar e importar JSONs manualmente para ter os 16 ativos de Wasteforged, os novos oráculos ou as Estruturas. Tudo deve vir pré-carregado no bundle da aplicação, pronto no primeiro clique.
3. **100% Offline-First real (PWA independente):** Remover chamadas externas de ícones em tempo real (`raw.githubusercontent.com`) e isolar o banco `IndexedDB` (`WasteforgedDB`) para não conflitar com campanhas do *Stargazer* hospedadas no mesmo domínio (`github.io` ou `localhost`).
4. **Automação das mecânicas exclusivas do Ermo:** A interface deve calcular sozinha aquilo que daria trabalho em papel — bloqueios `X` na Saúde Máxima (respeitando o ativo *Ghoul*), avanço e limpeza parcial de Contaminação, *Upkeep* e tags de Sucata, trava `1×/Estadia`, rebote de *Chems*, filtro de **Verdades Vivas**, **Dado de Bizarrices** sem cascata (`depth === 0`) e **Rádio do Ermo**.

```mermaid
flowchart LR
  subgraph Docs["Fonte Canônica (docs/)"]
    R["01-regras/\nVerdades, Atributos, Movimentos"]
    A["02-ativos/\nCuradoria + 16 Criações"]
    E["03-estruturas/\nMissões, Exploração, Social"]
    O["04-oraculos/\nironsworn-base + ashes-inspired"]
  end

  subgraph Build["Pipeline de Dados (Build)"]
    DF["dataforged/ adaptado\nMovimentos, 13 Verdades, Oráculos"]
    SJ["scripts/build_structures_json.py\nwasteforged-structures.json"]
    AJ["Bundle Nativo de Ativos\nmdToHtml + flag recommended"]
  end

  subgraph App["Aplicação Web (stargazer/ adaptado)"]
    UI["Ficha Pós-Apocalíptica\nContaminação + Sucata + Chems"]
    ST["Motor de Estruturas + Rádio\nDado de Bizarrices (depth===0)"]
    LT["Verdades Vivas\nFiltra Encontros e Regras"]
    HM["Mapa Hexagonal do Ermo\nRotas, Ruínas, Zona Zero"]
  end

  R --> DF
  O --> DF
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

### 2.1. Sugestões de Nome para o Site / Aplicativo Web

No projeto original, o sistema é *Starforged* e o site chama-se **Stargazer** (exibindo no topo `IRON JOURNAL | STARFORGED` em inglês e `DIÁRIO ESTELAR` em português). Abaixo estão **6 propostas de identidade** para batizar a plataforma web do **Wasteforged**:

| Opção | Nome do App / Site | Título na Barra Superior (`MainLayout.vue`) | Conceito e Vibe | Slug / PWA Sugerido |
| :--- | :--- | :--- | :--- | :--- |
| **1 (Recomendada — Irmão Direto)** | **Rustgazer** *(ou Ashgazer)* | `RUSTGAZER \| WASTEFORGED` *(ou `DIÁRIO DO ERMO \| WASTEFORGED`)* | Homenagem direta à sonoridade de *Stargazer*: em vez de olhar para as estrelas, o sobrevivente observa o horizonte de ferrugem e cinzas. Forte para quem já conhece a comunidade *Ironsworn*. | `rustgazer` / `wasteforged` |
| **2 (Recomendada — Imersiva PT-BR)** | **Terminal do Ermo** | `TERMINAL DO ERMO \| WASTEFORGED` | Transforma o próprio navegador/celular em um dispositivo diegético do cenário (como um computador de pulso ou terminal de abrigo). Combina perfeitamente com a tela de boot e o modo CRT. | `terminal-wasteforged` |
| **3 (Curta e Icônica)** | **Geiger** | `GEIGER \| WASTEFORGED` | Nome curto, sonoro, memorável e imediatamente associado a sobrevivência, zonas contaminadas e medição de risco em campo. | `geiger-rpg` |
| **4 (Foco em Solo/Journaling)** | **Diário das Cinzas** *(ou Diário do Ermo)* | `DIÁRIO DAS CINZAS \| WASTEFORGED` | Traduz diretamente a proposta de *Iron Journal / Diário Estelar* para o pós-apocalipse, valorizando o registro narrativo de campanhas solo. | `diario-wasteforged` |
| **5 (Foco na Rádio e Exploração)** | **Sinal do Ermo** *(Beacon)* | `SINAL DO ERMO \| WASTEFORGED` | Evoca torres de transmissão, pedidos de socorro e a mecânica exclusiva da **Rádio do Ermo**, funcionando para *Fallout*, *Dying Light* e *Horizon*. | `sinal-do-ermo` |
| **6 (Marca Unificada)** | **Wasteforged Web** | `WASTEFORGED \| CRÔNICAS DO ERMO` | Elimina a separação entre nome do RPG e nome do site: o aplicativo **é** o Wasteforged oficial. Mais simples para divulgação. | `wasteforged` |

> **Sugestão prática de combinação:** Usar **Wasteforged** como marca principal na aba do navegador/PWA (`Wasteforged — Terminal do Ermo`) e exibir na barra superior **`TERMINAL DO ERMO | WASTEFORGED`** (ou **`RUSTGAZER | WASTEFORGED`** se quiser manter o paralelo direto com o *Stargazer*).

---

### 2.2. Dicionário Completo de Renomeação da Interface (`Stargazer` → `Wasteforged`)

Tabela consolidada de todos os termos visíveis na UI (`src/i18n/pt-BR.ts` e `src/data/reference.ts`) que devem ser substituídos:

| Área da UI | Hoje no `stargazer` (`pt-BR.ts`) | Novo em **Wasteforged** | Observação Técnica |
| :--- | :--- | :--- | :--- |
| **Cabeçalho** | `DIÁRIO ESTELAR` | `TERMINAL DO ERMO \| WASTEFORGED` *(ou escolha da 2.1)* | `nav.appTitle` em `MainLayout.vue` |
| **Atributo `edge`** | `Gume` | **Agilidade** | `stats.edge` (chave `edge` mantida) |
| **Atributo `heart`** | `Coração` | **Carisma** | `stats.heart` (chave `heart` mantida) |
| **Atributo `iron`** | `Ferro` | **Corpo** | `stats.iron` (chave `iron` mantida) |
| **Atributo `shadow`** | `Sombra` | **Sombra** | Mantido |
| **Atributo `wits`** | `Centelha` | **Mente** | `stats.wits` (chave `wits` mantida) |
| **Trilha `momentum`** | `Momentum` | **Ímpeto** | Padronizar `character.momentum` e `roller.*` (hoje mistura *Momentum* e *Ímpeto*) |
| **Trilha `wealth`** | `Riquezas` | **Sucata & Manutenção** | `character.wealth` / novo `ScrapLedger.vue` |
| **Desafios (`vows`)** | `Juramentos` / `Voto` | **Propósitos** / **Propósito** | `challenges.vows`, `sector.convertToVow`, `combat.vows.*` |
| **Impacto Veicular** | `Amaldiçoado` (`Cursed`) | **Irreparável** | `impacts.items.Cursed` e `assets.conditions.cursed` |
| **Posição de Combate** | `Em Controle` / `Em Maus Lençóis` | **No Controle** / **Em Apuros** | Alinhado a `01-regras/04-movimentos.md` |
| **Movimentos Combate** | `Entrar na Briga` / `Investir / Atacar` / `Suportar Dano` | **Entrar em Combate** / **Atacar** / **Suportar Ferimentos** | Alinhar `combat.moves.*` e `combat.moveTitles.*` ao texto oficial de `04-movimentos.md` |
| **Aba `Sector`** | `Setor` / `Regiões do Espaço` | **Ermo** *(ou **Mapa**)* / **Zonas do Ermo** | Rota `/sector` pode ser mantida por compatibilidade |
| **`ERegion.Terminus`** | `Término` | **Rotas de Caravana** *(Fronteira Segura)* | `enums.region.Terminus` |
| **`ERegion.Outlands`** | `Terras Externas` | **Ermo Disputado** *(Ruínas e Fronteira)* | `enums.region.Outlands` |
| **`ERegion.Expanse`** | `Vastidão` | **Zona Zero** *(Terras Contaminadas)* | `enums.region.Expanse` |
| **Objetos do Mapa** | `Estrelas` / `Planetas` / `Assentamentos` / `Naves` / `Destroços` / `Cofres` / `Avistamentos` | **Marcos & Clima** / **Sub-regiões & Biomas** / **Enclaves** / **Comboios & Veículos** / **Ruínas** / **Bunkers Selados** / **Anomalias & Sinais** | `enums.sectorItem.*` e `enums.sectorOpts.*` |
| **Botão Gerador Mapa** | `Gerar Sistema Estelar` | **Explorar Hexágono** *(Gerar Região)* | `sector.generateStarSystem` |
| **Oráculos (Categorias)** | `Espaço`, `Planeta`, `Nave Estelar`, `Destroço`, `Cofre Precursor` | **Estradas & Ermo**, **Biomas & Terreno**, **Comboios & Veículos**, **Ruínas & Complexos**, **Bunkers & Instalações** + **Tabelas do Ermo (Wasteforged)** | `oracles.categories.*` |

---

### 2.3. Sugestões de Nomes Open-Source para Higienização (Etapa 6 — CC BY 4.0)

Conforme previsto no [`plano.md`](plano.md), os textos das Etapas 1–5 usaram termos famosos de *Fallout* para facilitar revisão e playtest, mas a publicação aberta sob **CC BY 4.0** exige substituir marcas registradas da Bethesda/ZeniMax por termos originais que também vistam bem cenários estilo *Dying Light* e *Horizon*. Abaixo estão as melhores sugestões de substituição:

| Termo Atual (Rascunho) | Opção A *(Clássica / Retrofuturista)* | Opção B *(Universal: Nuclear + Bio + Máquinas)* | Opção C *(Sabor Brasileiro / Cru)* | Recomendação |
| :--- | :--- | :--- | :--- | :--- |
| **Vault / Vault-Tec** | **Arca** / *Projeto Arca* | **Bunker** *(ou Refúgio Subterrâneo)* / *Consórcio Abrigo* | **Casamata** / *Fundação Subsolo* | **Bunker** *(no sistema geral)* e **Nascido em Bunker** *(ou **Filho da Arca**)* no ativo #1 |
| **Pip-Boy** | **Cronocom** | **Terminal de Pulso** *(ou **Biomonitor**)* | **Rádio-Pulso** | **Terminal de Pulso** |
| **Power Armor** | **Armadura Motorizada** | **Exotraje Pesado** *(ou **Blindagem Servoassistida**)* | **Carapaça Hidráulica** | **Armadura Motorizada** *(claro, descritivo e zero marca registrada)* |
| **Fusion Core** | **Núcleo de Fusão** | **Célula de Reator** *(ou **Bateria de Alta Densidade**)* | **Cilindro Energético** | **Núcleo de Fusão** *(termo físico genérico)* ou **Célula de Energia** |
| **Ghoul** | **Necrótico** | **Irradiado** *(ou **Degenerado / Remanescente**)* | **Carniçal** *(termo clássico de RPG aberto)* | **Carniçal (Filho da Contaminação)** ou **Remanescente** |
| **Glowing One** | **Incandescente** | **Portador Luminescente** *(ou **Vetor Alfa**)* | **Brilhante** | **Incandescente** |
| **Glowing Sea** | **Mar Incandescente** | **Zona Zero** *(ou **Cratera Vitrificada**)* | **Mar de Cinzas** | **Mar Incandescente** / **Zona Zero** |
| **V.A.T.S.** | ** S.A.M. (Sistema de Assistência de Mira)** | **Mira Assistida** *(ou **Visor Balístico**)* | **Olho Frio** | **Mira Assistida (Visor Tático)** |
| **Fat Man / Mini-Nuke** | **Catapulta Atômica** / **Micro-Ogiva** | **Artilharia Portátil** / **Carga Tática** | **Demolidor Pesado** / **Ogiva de Bolso** | **Armamento Pesado** + **Micro-Ogiva / Carga Pesada** |
| **Stealth Boy** | **Manto Óptico** | **Camuflagem Refrativa** *(ou **Disruptor Óptico**)* | **Véu Fantasma** | **Camuflagem Óptica** |
| **Stimpak** | **Auto-Injetor** | **Estimulante Médico** *(ou **Ampola Regenerativa**)* | **Injeção Rápida** | **Estimulante (Auto-Injetor)** |
| **RadAway** | **Purgador Celular** | **Soro Descontaminante** *(cobre radiação e vírus!)* | **Limpa-Sangue** | **Soro Descontaminante** *(perfeito para Contaminação ampla!)* |
| **Rad-X** | **Quelante Tático** | **Bloqueador Biológico** | **Selo Químico** | **Bloqueador** |
| **Chems (Jet/Psycho/Buffout/Mentats)** | **Fármacos (Adrenalina / Fúria / Titã / Clareza)** | **Compostos de Combate** *(Inalador, Neuro-Estimulante, Anabólico)* | **Químicos de Rua** | **Fármacos do Ermo** *(Adrenalina, Fúria, Vigor, Foco)* |
| **Dogmeat** | *(remover subtítulo fechado)* | **Cão do Ermo** *(Fiel Farejador)* | **Vira-Lata de Guerra** | **Cão do Ermo** |
| **Caps (Tampinhas)** | **Chapas** / **Fichas** | **Trocados / Fichas de Água** | **Tampinhas** *(termo comum em português, sem "Nuka")* | **Tampinhas / Fichas** |
| **Wild Wasteland** | **Ermo Insólito** | **Sinais Anômalos** | **Bizarrices do Ermo** | **Ermo Insólito** |

---

## 3. Identidade Visual, Paletas de Cores, Tipografia e Atmosfera

### 3.1. Cinco Paletas Predefinidas para `src/lib/theme.ts`

Hoje, `src/lib/theme.ts` traz `nord` (azul frio espacial) como padrão. Para o **Wasteforged**, devemos substituir os presets por **5 temas pensados especificamente para o pós-apocalipse** — um tema padrão quente e legível para longas sessões + temas dedicados a cada estilo das Verdades do Ermo:

| ID do Preset | Nome na UI | Inspiração | Fundo (`dark`) | Cartões (`card`) | Primária (`primary`) | Secundária (`secondary`) | Texto (`text`) | Destaque Contaminação |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`rustAmber`** *(Padrão)* | **Ferrugem & Âmbar** | Ermo clássico, couro, poeira, *New Vegas* e válvulas quentes | `#181411` | `#241E19` | `#E69F38` | `#4A3325` | `#F2EADF` | `#8BC34A` |
| **`pipPhosphor`** | **Fósforo de Bunker** | Visor monocromático CRT de abrigo subterrâneo (*Fallout 3/4*) | `#0C140E` | `#132217` | `#4AF626` | `#1E3A26` | `#D7F9DF` | `#C6FF00` |
| **`uvQuarantine`** | **Quarentena Noturna** | Concreto urbano, sinalizadores laranja e luz UV de zona segura (*Dying Light*) | `#12131A` | `#1C1F2B` | `#FF7043` | `#39325A` | `#ECEFF4` | `#B388FF` |
| **`chippedEarth`** | **Terra Renascida** | Ruínas cobertas por mata, barro/bronze tribal e ciano de máquinas antigas (*Horizon*) | `#121C19` | `#1D2B27` | `#26C6DA` | `#6D4230` | `#E8F3EE` | `#FF5252` |
| **`ashContrast`** | **Cinzas & Alerta (Alto Contraste)** | Realismo sombrio, asfalto queimado e sinalização industrial amarela (WCAG AAA) | `#0F0F0F` | `#1B1B1B` | `#FFD54F` | `#33383E` | `#FFFFFF` | `#76FF03` |

#### Como implementar em `src/lib/theme.ts` e `src/css/app.scss`:
Estender `IThemeConfig` com um campo opcional `hazard?: string` (exposto como variável CSS `--wf-hazard-color`) para colorir dinamicamente a **Trilha de Contaminação**, os bloqueios `X` da Saúde e o badge **`☢ BIZARRICE`**:

```ts
// Sugestão direta para src/lib/theme.ts
export const THEME_PRESETS: Record<string, Omit<IThemeConfig, 'preset'>> = {
  rustAmber: {
    primary: '#e69f38',
    secondary: '#4a3325',
    dark: '#181411',
    card: '#241e19',
    text: '#f2eadf',
  },
  pipPhosphor: {
    primary: '#3ddc84', // verde fósforo calibrado para não cansar a leitura
    secondary: '#1e3a26',
    dark: '#0c140e',
    card: '#132217',
    text: '#d7f9df',
  },
  uvQuarantine: {
    primary: '#ff7043',
    secondary: '#39325a',
    dark: '#12131a',
    card: '#1c1f2b',
    text: '#eceff4',
  },
  chippedEarth: {
    primary: '#26c6da',
    secondary: '#6d4230',
    dark: '#121c19',
    card: '#1d2b27',
    text: '#e8f3ee',
  },
  ashContrast: {
    primary: '#ffd54f',
    secondary: '#33383e',
    dark: '#0f0f0f',
    card: '#1b1b1b',
    text: '#ffffff',
  },
};
```

---

### 3.2. Cores Semânticas de Movimentos e Mapa (`quasar.variables.scss` & `colours.ts`)

No arquivo `src/css/quasar.variables.scss` e em `src/lib/colours.ts`, as cores atuais dos cabeçalhos de movimentos, oráculos (`.oracles { background: #604d6966 }`) e células do mapa usam tons de lilás e roxo espacial (`#9d5a9f`, `#7368b0`, `#ad6398`). Como reestilizar:

1. **Categorias de Movimentos (`quasar.variables.scss`):**
   - `$session`: `#8d6e6380` *(Cobre / Rádio)*
   - `$adventure`: `#b8733380` *(Bronze / Poeira de Estrada)*
   - `$quest`: `#d49b2780` *(Âmbar de Propósito)*
   - `$connection`: `#4e7d6380` *(Verde-Oliva de Comunidade)*
   - `$exploration`: `#3d6b7d80` *(Azul-Aço de Ruína)*
   - `$combat`: `#b73e2880` *(Vermelho-Ferrugem Agressivo)*
   - `$suffer`: `#8f1d1d99` *(Sangue Escuro)*
   - `$contamination` *(novo)*: `#689f3880` *(Verde-Biohazard)*
   - `$recover`: `#2e6b4080` *(Verde Médico de Abrigo)*
   - `$fate`: `#5d403780` *(Sépia / Cinza Escuro)*
2. **Marcadores do Mapa Hexagonal (`src/lib/colours.ts`):**
   - `Enclaves (Settlements)`: `#d49b27ff` *(Âmbar de Fogueira/Luz)*
   - `Ruínas (Derelicts)`: `#78909cff` *(Concreto / Aço Oxidado)*
   - `Bunkers (Vaults)`: `#29b6f6ff` *(Azul de Porta Blindada)*
   - `Comboios/Veículos (Ships)`: `#ff7043ff` *(Laranja Diesel)*
   - `Criaturas/Mutantes (Creatures)`: `#8bc34aff` *(Verde Mutagênico)*
   - `Biomas/Sub-regiões (Planets)`: `#8d6e63ff` *(Ocre Topográfico)*
   - `Marcos/Clima (Stars)`: `#ffd54fff` *(Amarelo de Sinalização)*
   - `Anomalias/Sinais (Sightings)`: `#ab47bcff` *(Violeta Anômalo)*
   - `Rota Explorada (Passage)`: `#3e3227` *(Trilha de Terra Batida)*

---

### 3.3. Tipografia, Modo CRT Oficial, Tela de Boot e Texturas Táticas

1. **Tipografia Industrial + Monoespaçada:**
   - **Títulos (`.sf-header`):** A fonte **`Teko`** já embutida em `src/fonts/` tem visual condensado militar/industrial excelente para Wasteforged (basta aumentar levemente o `letter-spacing: 0.04em` para aspecto de estêncil de bunker).
   - **Corpo do Diário e Regras:** Manter **`OpenSans`** pela legibilidade impecável em textos longos.
   - **Adição recomendada (`Share Tech Mono` ou `JetBrains Mono` em `src/fonts/`):** Usar nos contadores numéricos, na **Rádio do Ermo**, nos badges de dados (`1d6 vs 2d10`), nos códigos de hexágono (`h-4-7`) e na animação de inicialização.
2. **Transformar o Easter Egg `.crt` em Recurso Oficial (`App.vue` + `MainLayout.vue`):**
   - **Descoberta no código:** `MainLayout.vue` já possui `:class="{ crt: crt }"` ligado apenas quando o setor tem `"bebop"` no nome, e `App.vue` já possui `.crt::before` (scanlines) e `.crt::after` (`flicker 0.15s infinite`).
   - **Como melhorar:** Adicionar em *Aparência & Cores* um toggle **`Efeito Monitor CRT (Scanlines)`** (`config.data.crtMode: boolean`), **remover ou suavizar drasticamente o `@keyframes flicker` de `0.15s`** (que causa fadiga ocular) e manter apenas as scanlines sutis (`opacity: 0.18`) + leve brilho no texto primário quando o tema `pipPhosphor` estiver ativo.
3. **Tela de Boot Temática (`App.vue`):**
   - Trocar as linhas atuais de `app.boot` por mensagens com atmosfera do Ermo:
     - `::energizando terminal de campo v4.0...`
     - `::calibrando sensores de contaminação...`
     - `::carregando mapas topográficos e frequências de rádio...`
     - `::sinal estável. boa sorte lá fora, {name}.`
4. **Linguagem de Forma (Chanfros e Placas Gastas):**
   - O Stargazer já usa `clip-path` hexagonal em `ResourceTrack.vue` e `Hexbox.vue`. Aplicar cantos chanfrados leves (`clip-path` de 6px nos cantos ou `border-left: 3px solid var(--q-primary)`) nos cards de Ativos, Estruturas e Alertas de Combate para dar sensação de **painel tático de metal/sucata**, longe de cartões genéricos de app corporativo.

---

## 4. O Que Mudar e Criar em Cada Área do Site (Funcionalidades & UX)

### 4.1. Ficha do Personagem (`src/pages/Character.vue`)

Para que o jogador nunca precise fazer contas de cabeça:

1. **Trilha de Saúde com Bloqueios `X` à Direita (`ResourceTrack.vue`):**
   - Nova prop `blockedRight?: number` (`0..5`).
   - Cálculo automático respeitando o ativo **Ghoul**:
     - Sem *Ghoul*: `effectiveBlocked = contamination.blocks`.
     - Com *Ghoul* (`wasteforged-path-ghoul-filho-da-radiacao`): `effectiveBlocked = Math.max(0, contamination.blocks - 2)`.
   - Os botões bloqueados na ponta direita (`5`, `4`, ...) exibem rótulo `☢` ou `✕`, cor verde-tóxico/vermelho, ficam `disable: true` e travam automaticamente `health.value <= 5 - effectiveBlocked`.
2. **Novo Componente: `ContaminationTrack.vue` (sempre visível na Ficha):**
   - Baseado em `WealthTrack.vue`, com 10 caixas (`40 marcas`), seletor de ranque (*Problemático = `1m`*, *Perigoso = `2m`*, *Formidável = `1c`*, *Extremo = `2c`*, *Épico = `3c`*) e contador de **Bloqueios Ativos (`0/5 X`)**.
   - **Toggle rápido `Protegido (-2 ranques)`** (e opção `-3` para múltiplas proteções, respeitando mínimo de `1 marca` em fontes Épicas).
   - **Overflow automático ao atingir `40 marcas`:**
     - Soma `+1 Bloqueio (X)` e reinicia a barra preservando as marcas excedentes (`total - 40`);
     - Se o personagem tiver **Ghoul** e não tiver usado *Metabolismo Irradiado* na cena, abre escolha imediata: *"Recuperar +1 Saúde (1×/cena)"* vs. *"Marcar +1 Bloqueio"*;
     - Se já estiver com `5 Bloqueios`, dispara imediatamente o modal de **Colapso Celular** (`+corpo` ou `+carisma`) ou **Surto Feral** (`+carisma`, se *Ghoul*).
   - **Botões de Tratamento Direto:** `Curar Contaminação (-1X ou -1 caixa, sem zerar resto)` e `Usar Soro / RadAway (-1 caixa extra)`.
3. **Evolução de `WealthTrack.vue` para `ScrapLedger.vue` (Registro de Sucata & Manutenção):**
   - Permitir alternar entre **Modo Detalhado (Lotes de Sucata)** e **Modo Simplificado (Barra Abstrata)**:
     - **Lotes (`IScrapEntry`):** Nome do achado, Valor `1–5` com 5 círculos clicáveis (`○`), flag `Divisível / Item Único` (com botão **Liquidar `-1 passo`**) e seletor de **Tag Opcional** (`[Mecânica]`, `[Eletrônica/Nuclear]`, `[Química/Médica]`). Quando riscar um lote com tag, oferecer 1 clique para **`+1 Ímpeto (Tag compatível)`**.
     - **Cabeçalho Logístico:** Campo de **Manutenção (`Upkeep 0–5`)** + botão **`Comprar Suprimento (1 Valor → +1 Supr., 1×/Estadia)`** com indicador visual se já foi usado desde a última Estadia.
4. **Painel Rápido de Fármacos (*Chems*) / Kit Médico:**
   - Pequena faixa colapsável na Ficha e na aba Combate com atalhos para **Estimulante (*Stimpak*)**, **Descontaminante (*RadAway*)**, **Bloqueador (*Rad-X*)** e **Fármaco de Combate**:
     - Permite escolher como pagar: debitar `-1 Dose` (se tiver o ativo *Químico do Ermo*), `Sacrificar Recursos (-1)` ou rolar `Conferir Equipamento (+suprimentos)` na hora!
     - Quando um **Fármaco de Combate** está ativo, exibe um chip pulsante **`⚡ Sob Efeito Químico (+1 Atributo)`** com botão de encerrar cena / 1ª Falha que aciona automaticamente `Suportar Estresse (-1)`.

---

### 4.2. Aba de Ativos (`src/pages/Assets.vue` e `src/components/Assets/`)

1. **Catálogo Embutido + Toggle `Somente Recomendados` (Ativo por Padrão):**
   - Carregar nativamente os **16 ativos originais de Wasteforged** junto aos ativos de *Starforged* e *Sundered Isles*.
   - Adicionar um mapa `RECOMMENDED_ASSET_DF_IDS: Set<string>` gerado a partir de [`01-ativos-originais-selecionados.md`](02-ativos/01-ativos-originais-selecionados.md) e um `q-toggle` no topo da gaveta de seleção:
     - **Ligado:** mostra apenas os 16 de Wasteforged + os selecionados para pós-apocalipse;
     - **Desligado:** mostra 100% do catálogo (incluindo *Cinético*, *Pirocinético*, *Dragão*, *Kraken* etc. para campanhas com a Verdade *Magia* ativa).
   - Adicionar filtro de origem **`WF`** ao lado de `Todos | WF | SF | SI | Pers.`.
2. **Renomear Livre Direto na Ficha (`Asset.vue`):**
   - Ícone discreto de lápis no cabeçalho do ativo equipado permitindo renomear `title` e `subtitle` na ficha do personagem (ex.: renomear *Nave Estelar* para *"Comboio Blindado Trovão"* ou *Hoverbike* para *"Moto Cross 250cc"*) sem perder o `dfId` original.
3. **Botões de Ação Tática nos Cartões dos 16 Ativos (`Asset.vue`):**
   - **Consumo Tático (`Power Armor`, `Armamento Pesado`, `Stealth Boy`):** botão rápido `-1 Suprimento` direto no cartão (com toggle `Energizada / Sem Carga` na *Power Armor* e checkbox `Célula Auxiliar 1×/sessão` no *Stealth Boy*).
   - **Controles de Cena/Estadia:** checkbox `1×/cena` no *Ghoul*, contador `Estoque de Doses (0–4)` + checkbox `1×/Estadia` no *Químico do Ermo*, badge reativo ativo em `Devoto da Contaminação` quando `blocks >= 1` ou `caixas >= 5`, e atalho para abrir a **Rádio do Ermo** em *Voz do Ermo*.

---

### 4.3. Aba de Combate, Sofrimento e Assistente de `Estadiar` (`src/components/Combat/`)

1. **Integrar `Suportar Contaminação` no Motor de Sofrimento (`Combat/rules.ts` & `SufferMovesSection.vue`):**
   - O `stargazer` atual já tem um excelente diálogo `Sofrer...` acessível tanto na Ficha quanto em Combate. Adicionar **`Suportar Contaminação`** como 7º movimento ao lado de *Suportar Ferimentos* e *Suportar Estresse*, permitindo escolher o ranque da exposição (`Problemático` a `Épico`), marcar se está `Protegido (-2 ranques)` e registrar tudo no Diário!
2. **Integrar `Pagar o Preço` com Contaminação e Estruturas (`CombatResultCard.vue`):**
   - Atualizar a tabela interna de *Pagar o Preço* para incluir a faixa `42–44` (*Exposição à Contaminação*) com botão de 1 clique para `Suportar Contaminação`.
   - Adicionar ao lado de *"Rolar Pagar o Preço (d100)"* o botão **`⚡ Gerar Reviravolta Jogável (Estrutura)`**, executando `exploracao/reviravolta-pagar-o-preco` na hora!
3. **Novo Recurso Ideal: Modal / Assistente de `Estadiar` (Recuperação em Enclave):**
   - Em Wasteforged, **Estadiar** conecta várias pontas da economia: rolar `+carisma`, pagar **Manutenção (*Upkeep*)** em Sucata, liberar a compra `1×/Estadia` de `+1 Suprimento`, liberar a `Destilaria 1×/Estadia` do *Químico*, avançar opcionalmente **Relógios de Campanha** se passar vários dias parado e aplicar 1 ou 2 movimentos automáticos (*Curar Ferimentos*, *Curar Contaminação*, *Reconfortar +3*, *Reparar 7 pts*, *Reabastecer +2*).
   - Um botão **`🏕 Estadiar no Enclave`** na Ficha/Desafios resolve esse ritual inteiro em 15 segundos sem esquecer nenhuma regra!

---

### 4.4. Aba Campanha: 13 Verdades Vivas, Facções e Relacionamentos (`src/pages/Campaign.vue`)

1. **As 13 Verdades do Ermo + 4 Predefinições de 1 Clique (`Campaign.vue` + `Truth.vue`):**
   - Substituir as 14 tags `<truth>` fixas de *Starforged* pelas **13 Verdades de Wasteforged** (`Como Era Antes`, `O Que Aconteceu`, `Perigos`, `Refúgios`, `Tecnologia`, `Governos`, `Religião`, `Fauna e Flora`, `Civilizações`, `Magia`, `Militar`, `Recursos`, `Bizarrices`).
   - Adicionar no topo da seção Verdades **4 botões de Predefinição Rápida**:
     - `☢ Ermo Retrofuturista (Fallout)`
     - `🔦 Quarentena Noturna (Dying Light)`
     - `🏹 Pedras Chipadas (Horizon)`
     - `🩸 Realismo Sombrio`
   - Garantir que `Truth.vue` exiba subtabelas condicionais apenas nas opções corretas (ex.: subtabela de *Monstros Irracionais* apenas em `2B — Vírus Mutante`; subtabela de *Forma de Poder* apenas em `6C — Uma Facção Dominante`).
2. **Motor de "Verdades Vivas" (`src/lib/livingTruths.ts`):**
   - `campaign.truths` deixa de ser texto passivo e passa a configurar o app automaticamente:
     - **Verdade 13 (*Bizarrices*):** ajusta o modo padrão do **Dado de Bizarrices** (`desligado`, `10%` em `10`, ou `20%` em `9–10`);
     - **Verdade 8 (*Natureza Selvagem Comum*):** intercepta tags `[ashes-inspired/inimigos-mutantes]` no Motor de Estruturas e redireciona para fauna natural ou ameaças humanas;
     - **Verdade 2 (*Predadores da Escuridão*):** habilita um **Indicador Dia / Noite (`☀ Dia` ↔ `🌙 Noite`)** opcional na barra superior e adiciona alertas de caça noturna nos encontros gerados;
     - **Verdade 3 (*A Ameaça Ainda Existe*):** exibe lembrete de *Suportar Contaminação (Problemático)* nas expedições ao ar livre;
     - **Verdade 10 (*Sem Magia* vs. *Com Magia*):** sugere automaticamente ligar/desligar o filtro de ativos sobrenaturais.
3. **Reputação de Facções (`Faction.vue`):**
   - Adicionar ao `IFaction` o campo `standing?: -2 | -1 | 0 | 1 | 2` renderizado como barra/seletor colorido de 5 níveis:
     - `-2 Caçado` (vermelho) · `-1 Hostil` (laranja) · `0 Neutro` (cinza) · `+1 Aliado` (verde) · `+2 Idolizado` (âmbar).
   - Conectar o botão `Gerar Facção` também às tabelas de Enclaves, Liderança e Crises de `04-oraculos/ashes-inspired/enclaves-e-crises.md`.

---

### 4.5. Aba Mapa Hexagonal do Ermo (`src/pages/Sector.vue` e `src/components/Sector/`)

1. **Estética Topográfica / Radar Terrestre (`HexMap.vue`):**
   - Desativar `starfield` por padrão (`map.starfield = false` em `NewConfig()`).
   - No lugar do fundo de estrelas piscando, oferecer no menu de opções do mapa (`mdi-cog`) um toggle **`Grade Topográfica / Radar`** (linhas de contorno sutis ou retícula de coordenadas no fundo do SVG).
   - Trocar o ícone da nave do jogador (`player-ship.svg`) por um marcador de **Sobrevivente / Caravana / Pino de Rádio**.
2. **Adaptação Semântica das Células e Geradores (`S*.vue` e `generators.ts`):**
   - Reaproveitar as estruturas existentes de `ISectorCell` com novos rótulos, ícones locais e geradores conectados aos oráculos limpos do Ermo:
     - **Enclaves (`SSettlement.vue`):** nome do enclave, população, liderança, recurso/projeto, crise atual (`ashes-inspired/enclaves-e-crises`);
     - **Ruínas (`SDerelict.vue`):** ruína urbana/industrial com navegador pelas zonas de `ironsworn-base/ruinas-derelicts`;
     - **Bunkers (`SVault.vue`):** abrigos subterrâneos, laboratórios selados ou instalações pré-cataclismo;
     - **Comboios & Patrulhas (`SStarship.vue`):** caravanas, patrulhas motorizadas, trens blindados;
     - **Criaturas & Bandos (`SCreature.vue`):** mutantes, infectados, máquinas ou predadores;
     - **Sub-regiões & Biomas (`SPlanet.vue`):** deserto tóxico, selva retomada, cratera vitrificada, metrópole alagada (`ironsworn-base/biomas-planetside` + `ashes-inspired/lugares-tabela-mestra`);
     - **Marcos & Clima (`SStar.vue`) / Anomalias (`SSighting.vue`):** tempestade radioativa, torre de rádio, bloqueio de rodovia, anomalia.
   - Substituir o botão *"Gerar Sistema Estelar"* em `Cell.vue` por **`Explorar Hexágono do Ermo`** (gera automaticamente Terreno + Local/Ruína + Facção/NPC + Gancho de Propósito calibrado pela zona: *Rotas de Caravana*, *Ermo Disputado* ou *Zona Zero*).

---

### 4.6. Gaveta Direita: Motor de Estruturas, Rádio do Ermo, Oráculos e Rolador (`MainLayout.vue`, `Oracles/`, `Roller.vue`)

1. **Nova Seção Principal na Gaveta Direita: `ESTRUTURAS` (`Alt+E`):**
   - Colocar **`ESTRUTURAS`** no topo da gaveta lateral direita (`MainLayout.vue`: `Estruturas | Oráculos | Movimentos | Referência | Diário`), alimentada por `src/lib/structures.ts` e `src/data/wasteforged-structures.json`:
     - **Aba Missões:** botão *"Gerar Contrato Aleatório"* ou escolher entre os 6 arquétipos (`investigar-desaparecimento`, `recuperar-reliquia`, `limpar-ninho`, `escoltar-comboio`, `defender-assentamento`, `sabotar-faccao`), com botão `🎲` para rerrolar qualquer campo individual, fluxograma de 3 camadas expansível abaixo e botão **`Assumir Propósito + Registrar no Diário`** (cria o `IProgressTrack` na aba Desafios na hora!).
     - **Aba Exploração:** *Ruína Selada Rápida*, *Reviravolta de Pagar o Preço* e *Explorador de Complexos por Zona*.
     - **Aba Social:** *Chegada em Enclave* (com botão **`Criar Relógio de Campanha`**) e *Negociação / Conflito Social*.
     - **Aba Encontros:** *Gerador Combinatório de Ameaças* (Categoria + Tamanho/Ranque Sugerido + Modificador + Motivação + toggle *Traço de Chefe/Nêmesis*).
     - **Widget Rádio do Ermo (`📻 Sintonizar Rádio`):** gera uma transmissão imersiva combinando 1 rumor do Ermo + status real de 1 Relógio de Campanha ativo do jogador + 1 eco/música/propaganda pré-queda, pronta para colar na abertura da sessão no Diário!
2. **Dado de Bizarrices no Motor de Estruturas e no `Roller.vue`:**
   - No **Motor de Estruturas**: rolado estritamente em `depth === 0` conforme a configuração da campanha (`0%`, `5%`, `10%`, `20%`, `25%`), exibindo um card especial **`☢ BIZARRICE DO ERMO`** quando ativado.
   - No **Rolador de Dados (`Roller.vue`)**: adicionar um pequeno toggle `☢` ao lado do botão `d100` para rolar **`d100 + Dado de Bizarrices (1d10)`** juntos ao usar *Consultar o Oráculo*!

---

## 5. Pontos Críticos Descobertos na Auditoria do Código Atual

Ao cruzar a documentação de `docs/` com o código-fonte real de `stargazer/` e `dataforged/`, identificamos **5 armadilhas técnicas importantes** que devem ser resolvidas logo no início da implementação:

1. **Colisão de Banco de Dados `IndexedDB` (`src/lib/db.ts`):**
   - Hoje o Dexie instancia `new Dexie('StargazerDB')`. Como o `IndexedDB` no navegador é isolado por *domínio* (ex.: `usuario.github.io`) e **não** por subpasta (`/starforged` vs. `/wasteforged`), abrir os dois sites no mesmo navegador corromperia ou misturaria campanhas e configurações!
   - **Solução obrigatória:** Renomear para `'WasteforgedDB'` em `src/lib/db.ts` e atualizar os nomes de arquivos exportados (`Wasteforged-campaign-...json`).
2. **Markdown Cru vs. `v-html` nos Ativos (`wasteforged-assets-stargazer.json` e `Asset.vue`):**
   - Os cartões do Stargazer (`Asset.vue` linha 35 e `Assets.vue` linha 118) renderizam habilidades usando `v-html="item.text"`, porque `convertDFAsset` (`src/lib/assets.ts`) converte o Markdown do Dataforged usando `mdToHtml()` (Showdown). Já `src/store/assets.ts` apenas remove `<script>` e **não** converte Markdown!
   - Como `docs/02-ativos/wasteforged-assets-stargazer.json` está escrito em Markdown (`**Educação de Vault-Tec:**`, `*Pip-Boy*`, `` `+mente` ``), exibi-lo sem passar por `mdToHtml()` mostrará asteriscos e crases literais na tela.
   - **Solução obrigatória:** Passar `mdToHtml()` ao carregar os 16 ativos nativos (ou já gerar HTML limpo no script de build) e aplicar `mdToHtml()` em `store/assets.ts` caso o texto contenha sintaxe Markdown.
3. **Dependência Externa de Ícones em Runtime (`src/lib/icons.ts`):**
   - `icons.ts` aponta `baseUrl` para `https://raw.githubusercontent.com/aureyia/roll20-character-sheets/...` para buscar SVGs de ativos e verdades pelo nome em inglês. Para os 16 novos ativos de Wasteforged e as 13 novas Verdades do Ermo, essa URL retornaria erro `404` (além de falhar offline).
   - **Solução obrigatória:** Mapear todos os 16 ativos de Wasteforged e as 13 Verdades em um dicionário local de ícones `@quasar/extras` (`mdi-radioactive`, `mdi-shield-car`, `mdi-dog-side`, `mdi-flask`, `mdi-radio-tower`, `mdi-CrosshairsGps`, `mdi-robot-industrial`, etc.) ou SVGs locais em `src/assets/wasteland/`.
4. **Inversão de Escala entre `WealthTrack.vue` e `ProgressTrack.vue`:**
   - Boa notícia: `WealthTrack.vue` (linhas 48–54) **já usa** exatamente a progressão `{ 1: 1, 2: 2, 3: 4, 4: 8, 5: 12 }`! Isso significa que `ContaminationTrack.vue` pode derivar diretamente de `WealthTrack.vue` com pouquíssimo retrabalho, adicionando apenas a lógica de ciclo (`>= 40`), `blocks` (`0..5`), proteção (`-2 ranques`) e hooks do *Ghoul*.
5. **Idioma Padrão Inicial (`src/lib/config.ts`) e Escopo de Idiomas:**
   - Hoje `NewConfig()` inicia com `locale: 'en-US'` e `map.starfield: true`. Como todo o conteúdo original de **Wasteforged** (`01-regras` a `04-oraculos`) foi escrito nativamente em **`pt-BR`**, `NewConfig()` deve iniciar com **`locale: 'pt-BR'`** e **`map.starfield: false`**, ocultando o botão `EN / PT-BR` na v1.0 (mantendo a infraestrutura `vue-i18n` intacta no código caso deseje traduzir o Wasteforged para inglês no futuro).

---

## 6. Mapeamento Técnico Arquivo por Arquivo

| Caminho no Repositório | Ação | O Que Deverá Ser Feito | Esforço |
| :--- | :---: | :--- | :---: |
| `scripts/build_structures_json.py` | **Criar** | Compilar `.md` de `docs/03-estruturas/` e `docs/04-oraculos/` em `stargazer/src/data/wasteforged-structures.json` com slugs compostos anti-colisão (`h2→h5`), `row.extra` e templates narrativos. | Médio |
| `dataforged/src/starforged/dataforged.pt-br.json` *(ou camada `wasteforged`)* | **Alterar** | Atualizar **Movimentos** (`01-regras/04-movimentos.md`), substituir **Setting Truths** pelas **13 Verdades do Ermo** (`01-regras/01-introducao-e-verdades.md`) e aplicar os **Oráculos Base limpos** (`04-oraculos/ironsworn-base/`). | Alto |
| `stargazer/package.json` & `stargazer/quasar.config.js` | **Alterar** | Atualizar `name`, `productName`, `description`, cores do `manifest.json` PWA e título HTML. | Baixo |
| `stargazer/public/icons/*` & `src/assets/wasteland/*` | **Alterar / Criar** | Substituir favicons/logo espaciais por identidade de Wasteforged e adicionar marcador terrestre de jogador/comboio para o mapa hexagonal. | Baixo |
| `stargazer/src/lib/db.ts` | **Alterar** | Renomear `'StargazerDB'` para `'WasteforgedDB'` para isolamento total de dados no navegador. | Baixo |
| `stargazer/src/lib/config.ts` | **Alterar** | Definir `locale: 'pt-BR'`, `theme: defaultTheme()` (`rustAmber`), `map.starfield: false`, `crtMode: false` e regiões iniciais do Ermo. | Baixo |
| `stargazer/src/lib/theme.ts` & `src/css/quasar.variables.scss` & `src/css/app.scss` | **Alterar** | Implementar os **5 presets pós-apocalípticos** (`rustAmber`, `pipPhosphor`, `uvQuarantine`, `chippedEarth`, `ashContrast`), reestilizar cores de movimentos/oráculos, adicionar fonte mono e refinar `.crt` sem flicker agressivo. | Médio |
| `stargazer/src/lib/colours.ts` & `src/lib/icons.ts` | **Alterar** | Atualizar paleta das células do mapa para tons terrosos/industriais e adicionar ícones locais para os 16 ativos, 13 Verdades e objetos do Ermo (zero `404` offline). | Médio |
| `stargazer/src/components/models.ts` | **Alterar** | Adicionar `IContaminationTrack`, `IScrapEntry`, `IScrapLedger`, `FactionStanding`, `IChemState`, `WeirdnessMode` e campos opcionais em `ICharacter`, `ICampaign`, `IFaction`, `ISGAsset` e `IConfig`. | Baixo |
| `stargazer/src/lib/campaign.ts` | **Alterar** | Inicializar `contamination`, `scrapLedger`, nomes iniciais sem artefatos espaciais e prefixos de exportação `Wasteforged-...`. | Baixo |
| `stargazer/src/components/Tracks/ResourceTrack.vue` | **Alterar** | Suportar prop `blockedRight` (`0..5`) com renderização bloqueada `✕ / ☢` e clamp automático do teto de Saúde (respeitando `ignoredBlocks = 2` do *Ghoul*). | Médio |
| `stargazer/src/components/Tracks/ContaminationTrack.vue` | **Criar** | Barra de Contaminação (`10 caixas / 40 marcas`), escala `1/2/4/8/12`, overflow para `blocks`, modal *Ghoul* `1×/cena`, alerta *Colapso Celular / Surto Feral*, toggle `Protegido` e atalhos de cura. | Médio |
| `stargazer/src/components/Tracks/ScrapLedger.vue` | **Criar** | Registro de Sucata (`Valor 1–5` em círculos, tags `[Mecânica]`/`[Eletrônica]`/`[Química]` com `+1 Ímpeto`, `Upkeep`, compra `1×/Estadia` e liquidação `-1 passo`). | Médio |
| `stargazer/src/pages/Character.vue` | **Alterar** | Integrar `ContaminationTrack`, Saúde com bloqueio, `ScrapLedger`, barra rápida de *Chems* e botão **`🏕 Estadiar no Enclave`**. | Médio |
| `stargazer/src/data/wasteforgedAssets.ts` & `src/lib/assets.ts` | **Criar / Alterar** | Embutir os 16 ativos de Wasteforged já convertidos via `mdToHtml()`, mapear a lista `RECOMMENDED_ASSET_DF_IDS` e suportar edição livre de nome na ficha. | Médio |
| `stargazer/src/components/Assets/Assets.vue` & `Asset.vue` | **Alterar** | Adicionar toggle `Somente Recomendados` (padrão `true`), aba `WF`, renomeação in-place na ficha e controles táticos (`-1 Suprimento`, `Energizada`, `Doses`, badges). | Médio |
| `stargazer/src/components/Combat/rules.ts`, `types.ts`, `SufferMovesSection.vue`, `CombatResultCard.vue` | **Alterar** | Incluir `Suportar Contaminação` nos movimentos de sofrimento, atualizar `Pagar o Preço` (`42–44`) e adicionar botão de *Reviravolta (Estrutura)* nas falhas. | Médio |
| `stargazer/src/components/Widgets/SojournModal.vue` *(Assistente de Estadiar)* | **Criar** | Fluxo guiado para `Estadiar`: paga `Upkeep`, reseta travas `1×/Estadia`, rola `+carisma` e aplica os benefícios de recuperação escolhidos. | Médio |
| `stargazer/src/lib/livingTruths.ts`, `src/pages/Campaign.vue`, `src/components/Truth.vue`, `src/components/Faction.vue` | **Criar / Alterar** | Renderizar as 13 Verdades com subtabelas condicionais, **4 Predefinições Rápidas**, motor reativo de **Verdades Vivas** e termômetro de **Reputação (`-2` a `+2`)** nas Facções. | Médio |
| `stargazer/src/lib/structures.ts` & `src/components/Oracles/WasteforgedStructures.vue` | **Criar** | Resolver recursivamente tags `[pasta/arquivo#slug]`, aplicar Verdades Vivas, rolar **Dado de Bizarrices** apenas em `depth === 0`, renderizar Missões/Exploração/Social/Encontros e **Rádio do Ermo**. | Alto |
| `stargazer/src/components/Oracles/Oracles.vue` & `src/components/Widgets/Roller.vue` | **Alterar** | Reorganizar categorias de oráculos para o Ermo + incluir tabelas `ashes-inspired` + adicionar toggle do Dado de Bizarrices junto ao `d100` no Rolador. | Médio |
| `stargazer/src/pages/Sector.vue`, `HexMap.vue`, `Cell.vue`, `S*.vue` | **Alterar** | Adaptar mapa hexagonal para hexcrawl terrestre (grade topográfica opcional, novas cores/ícones e botão *"Explorar Hexágono do Ermo"*). | Médio |
| `stargazer/src/i18n/pt-BR.ts`, `src/data/reference.ts`, `QuickSearchModal.vue`, `App.vue`, `MainLayout.vue` | **Alterar** | Renomear toda a terminologia da UI, reescrever o Dicionário de Referência Rápida para Wasteforged, indexar Estruturas no `Ctrl+K`, adicionar aba `ESTRUTURAS` na gaveta direita e toggle CRT em Aparência. | Médio |
| `e2e/` & `verify-pr.sh` | **Alterar** | Atualizar testes Playwright e scripts de verificação para validar o fluxo de Wasteforged (Contaminação, Ativos, Estruturas, Verdades e paridade de dados). | Médio |

---

## 7. Plano de Implementação em 6 Fases

Para executar essa transformação com segurança, mantendo o aplicativo sempre compilando e testável a cada entrega:

### Fase 1 — Identidade, Isolamento e Atmosfera Visual
- Decidir o **nome oficial do app** (Seção 2.1) e se a **higienização de termos CC BY 4.0** (Seção 2.3) já entra agora ou na revisão final.
- Trocar `StargazerDB` por `WasteforgedDB`, ajustar `NewConfig()` (`pt-BR`, `starfield: false`, tema `rustAmber`), implementar as **5 paletas de cores**, o **toggle CRT suave**, a nova tela de boot e revisar toda a terminologia de `src/i18n/pt-BR.ts`.

### Fase 2 — Pipeline de Dados (`dataforged`, Oráculos, Movimentos, 13 Verdades e 16 Ativos)
- Criar `scripts/build_structures_json.py` gerando `wasteforged-structures.json` validado (0 referências quebradas).
- Embutir os **16 ativos de Wasteforged** convertidos com `mdToHtml()` + mapa de ativos recomendados de *Starforged / Sundered Isles* + ícones locais em `icons.ts`.
- Atualizar Movimentos, as **13 Verdades do Ermo** e os Oráculos limpos na camada de dados consumida pelo app, além do `reference.ts` (Dicionário de Referência).

### Fase 3 — Ficha de Sobrevivência Completa
- Implementar bloqueios `X` na `ResourceTrack.vue` (com suporte automático ao *Ghoul*), criar `ContaminationTrack.vue`, criar `ScrapLedger.vue` (lotes, tags `+1 Ímpeto`, `Upkeep`, trava `1×/Estadia`), adicionar o painel rápido de *Chems* e os controles táticos nos cartões de Ativos (`Assets.vue` + `Asset.vue`).

### Fase 4 — Combate, Sofrimento e Recuperação (`Estadiar`)
- Integrar `Suportar Contaminação` e *Colapso Celular / Surto Feral* em `Combat/rules.ts` e `SufferMoveDialog.vue`.
- Atualizar `Pagar o Preço` (`42–44`) e criar o modal assistente **`Estadiar no Enclave`**.

### Fase 5 — Motor de Estruturas, Rádio do Ermo, Dado de Bizarrices e Verdades Vivas
- Construir `src/lib/structures.ts` + `WasteforgedStructures.vue` na gaveta lateral direita (`Alt+E`) com criação de Propósitos e Relógios em 1 clique, **Rádio do Ermo** e **Dado de Bizarrices** (`depth === 0` + toggle no `Roller.vue`).
- Conectar `livingTruths.ts`, os **4 botões de Predefinição de Cenário** (*Fallout*, *Dying Light*, *Horizon*, *Realismo Sombrio*), o indicador opcional Dia/Noite e a **Reputação de Facções (`-2` a `+2`)**.

### Fase 6 — Mapa Hexagonal do Ermo, PWA Offline, Licenciamento e Testes E2E
- Reestilizar `HexMap.vue` e os cartões de célula para o hexcrawl pós-apocalíptico com o gerador *"Explorar Hexágono do Ermo"*.
- Garantir funcionamento 100% offline (PWA), revisar créditos CC BY 4.0 na janela *Sobre* e no `README.md`, e atualizar a suíte `e2e/` e `./verify-pr.sh`.
