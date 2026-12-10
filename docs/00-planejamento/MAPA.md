# Investigação — Módulo Mapa

> Itens do [backlog](backlog.md) relacionados: seção **Mapa**, **Configurações → Cenário** e **UI** (aba `Map` → `MAPA`).
> Código analisado: `pages/Sector.vue`, `components/Sector/*` (HexMap, Cell, SPlanet, SSettlement, SStar, SStarship, SDerelict, SVault, SCreature, SSighting, SNPC), `lib/sector.ts`, `lib/generators.ts`, `lib/config.ts`, `components/models.ts`, `i18n/pt-BR.ts`.
> Data da análise: 2026-12-09 · Método: leitura de código + amostragem do dataset pt-BR. O app **não foi executado**; itens de comportamento visual devem ser confirmados em tela.

**Legenda:** 🔴 Bug · 🟠 Problema de conteúdo/design · 🟡 Melhoria · Prioridade **P1** / **P2** / **P3**

---

## 1. Resumo Executivo

O Mapa é um **mapa hexagonal funcional (HexMap + marcadores Fallout 4)** com uma camada de dados que ainda é **a estrutura do Starforged "pintada" com rótulos de Fallout**. O padrão se repete em todo o módulo:

> o **identificador interno** continua Starforged (`Planet`, `Orbital`, `Deep Space`, `Jovian`, `Starship`, `Terminus/Outlands/Expanse`…) e só o **rótulo em português** foi trocado (`Local / Terreno`, `Elevado / Viaduto`, `Subterrâneo / Profundo`…). Os oráculos por baixo continuam sendo os do Starforged (`Starforged/Oracles/Planets/…`).

Consequências:
1. Os rótulos prometem Fallout, mas os **campos e tabelas** (Atmosfera, "Observado do Espaço", Vida, Diversidade, Biomas, classes de mundo) não fazem sentido.
2. Há **bugs reais** nos geradores.
3. **Renomear os identificadores quebra campanhas salvas** (os valores dos enums são gravados nos dados do usuário), então a limpeza precisa de uma estratégia de migração (§5).

**O que funciona bem:** hexágonos com zoom/pan, status do hex (vazio/passagem/local), marcadores FO4 com busca e "descoberto/rumor", Power Armor no hex, ganchos de propósito → Desafios, busca e filtros por tipo, mover itens entre hexágonos.

> [!IMPORTANT]
> Diretriz do autor para os oráculos: o grupo **Starforged ficará completo e sem alterações**. Portanto o Mapa **não pode continuar dependendo** das tabelas `Starforged/Oracles/*` com patches; deve passar a usar as tabelas do grupo **Fallout** (ver [oráculos.md](oráculos.md)). Isso é um **pré-requisito** para reformular os cartões do Mapa.

---

## 2. Bugs

### 🔴 B1 — Gerador de "Local" preenche *Observado do Espaço* com o oráculo de *Característica* (P1)
`lib/generators.ts → generatePlanet`:
```ts
observed: cleanOracleLabel(oracle.roll(`${base}/Feature`)),   // deveria ser /Observed_From_Space
feature:  cleanOracleLabel(oracle.roll(`${base}/Feature`)),
```
Os dois campos recebem a mesma tabela (podem repetir ou duplicar o resultado). *Ao remover o campo, o bug desaparece; se for mantido, corrigir.*

### 🔴 B2 — Descrição do Local vem em texto de planeta (P1)
`generatePlanet` usa `oracle.description('Starforged/Oracles/Planets/<Classe>')`, que devolve a descrição original da categoria, por exemplo: *"Um planeta implacável de calor escaldante, areia soprada pelo vento…"* (confirmado no dataset). A sanitização (`SCIFI_REPLACEMENTS`) só roda sobre os oráculos, **não sobre a `Description` da categoria**. Aparece ao usar **Adicionar → Local / Terreno → 🎲** ou **Rerrolar cartão**; o "Explorar Hexágono" mascara o problema sobrescrevendo a descrição.
Os dropdowns de descrição (`SPlanet → descriptionOpts`) listam as 11 descrições de planeta.

### 🔴 B3 — Seletor de tipo oculta classes que podem estar salvas (P2)
`SPlanet.vue` filtra `Jovian` e `Shattered` do `<q-select>` de tipo, mas esses valores ainda existem em `EPClass`. Um card com esse tipo (save antigo) mostra o select sem opção correspondente e continua usando os oráculos daquela classe.

### 🔴 B4 — "Rerrolar cartão" sobrescreve campos editados (P2)
`SPlanet → rerollCard` faz `Object.assign(data, generatePlanet(...), { notes })`: preserva só as *notas*; **nome, descrição e demais campos editados à mão são substituídos** sem confirmação. Os outros cartões (Clima, Assentamento, Caravana…) têm botão equivalente (a confirmar se o comportamento é igual).

### 🔴 B5 — Região tratada de forma inconsistente (P2)
- `normalizeRegion()` (`generators.ts`) força qualquer valor desconhecido para `Terminus`; `resolveBaseRegion()` (`config.ts`) faz algo parecido por outro caminho. Se um id de região personalizada chegar aos geradores sem ser resolvido, vira **Terminus silenciosamente**.
- Oráculos como `Planets/<classe>/Settlements/<região>` e `Starships/Mission/<região>` só existem para as 3 regiões originais.

### 🔴 B6 — `generateStarSystem` depende do locale e de slugs fixos (P3)
`if (getActiveLocale() === 'pt-BR') { … resolveTag('[ironsworn-base/biomas-planetside#classe]') … }`. Em `en-US` o card sai com a descrição Starforged crua e **sem** perigo ambiental / bizarrice de Zona Irradiada. Os slugs (`biomas-planetside#classe`, `lugares-tags-e-ruinas#perigos-ambientais-no-local`) estão hardcoded: se o JSON mudar, o `resolveTag` falha sem aviso. *(Some junto com a remoção do gerador, §3.4.)*

### 🔴 B7 — Localização e tipo de ruína/vault sempre iguais (P3)
`generateDerelict` e `generateVault` forçam `ESLocation.Planetside` (e `EDerelictType.Settlement` nas ruínas). Os campos *Localização* e *Tipo* existem na UI, mas o gerador nunca produz "Elevado" nem "Subterrâneo", apesar de o rótulo prometer isso.

### 🔴 B8 — Configurações e textos mortos (P3)
`config.map.starfield` está declarado em `models.ts`, `lib/config.ts` e `store/config.ts`, mas **nenhum componente usa**. As chaves i18n `sector.starTypes.*` (Estrela Vermelha, Buraco Negro, Hipergigante…) e `sector.stars: 'Estrelas'` também estão sem uso.

---

## 3. Conteúdo e Coerência com Fallout

### 3.1 🟠 "Local / Terreno" ainda é a classificação de mundos do Starforged (P1) — *item do backlog*
O card **Local / Terreno** (`SPlanet`, enum `EPClass`) usa a lista de classes de planeta:

| Valor interno | Rótulo exibido hoje | Observação |
|---|---|---|
| `Desert` | Desértico | funciona como bioma |
| `Furnace` | Fornalha | planeta de lava |
| `Grave` | Túmulo | mundo-cemitério de naves |
| `Ice` | Gelado | |
| `Jovian` | Joviano | gigante gasoso (oculto no select) |
| `Jungle` | Selva | |
| `Ocean` | Oceânico | |
| `Rocky` | Rochoso | |
| `Shattered` | Fragmentado | oculto no select |
| `Tainted` | Contaminado | |
| `Vital` | Vital | |

Os campos do card derivam dessa classe: **Atmosfera, Assentamentos, Vida, Diversidade e Biomas (só Vital), Observado do Espaço, Característica**. Amostra para `Desert`: Atmosfera → "Nenhuma/rarefeita", "Tóxica", "Corrosiva"; Observado do Espaço → "Leitos marinhos secos", "Luz do dia perpétua"; Característica → "Sumidouros cavernosos". São tabelas de **exploração planetária**, não de ermo pós-apocalíptico.

**Proposta de modelo Fallout para o card** (a decidir):
- **Tipo de terreno:** Ruínas urbanas · Subúrbio · Industrial · Militar · Rodovia/Ponte · Pântano · Floresta mutante · Costa/Mar Brilhante · Cratera/Zona Zero · Subterrâneo (metrô/caverna) · Fazenda.
- **Campos:** Marco/Descrição · Clima & Radiação · Perigo do local · Oportunidade · Presença (facção/assentamento) · Inimigos · Característica · Notas.
- **Reaproveitar o que já existe:** `FO4_PLACES` (20 tipos de lugar, com ícone), `ashes-inspired/lugares-*` e `FO4_CLIMATE_CONDITIONS`.

### 3.2 🟠 Terminologia espacial nos identificadores e nas tabelas (P2)

| Onde | Hoje | Problema |
|---|---|---|
| `ESLocation` (localização de assentamento/ruína/vault) | `Planetside / Orbital / Deep Space` exibidos como "Superfície/Murado", "Elevado/Viaduto", "Subterrâneo/Profundo" | Mapeamento forçado; o oráculo `Settlements/Location` devolve "Em Planeta / Orbital / Espaço Profundo" |
| `EEnv` (ambiente de criatura) | inclui `Space` → "Espaço" | O oráculo `Creatures/Environment` ainda devolve "Espaço" |
| `EDerelictType` e zonas | `Starship / Settlement`; zonas *Engenharia, Operações, Produção, Pesquisa…* | Zonas de nave/estação |
| `ERegion` | `Terminus / Outlands / Expanse` | Nomes do Starforged (rótulos: "Zona Urbana", "Terras Baldias", "Zona Irradiada") |
| `ISectorCell.stars/planets/ships` | `stars`, `planets`, `ships` | Nomes de coleção gravados em saves; a UI mostra "clima / locais / caravanas" |
| `ESectorItem`, `ESighting` | `Star`, `Planet`, `Starship`, `Precursor Vault`… | idem |
| Card **Caravana/Veículo** (`SStarship`) | Classe via `Starships/Type`, Frota via `Starships/Fleet`, Primeiro Olhar via `Starships/First_Look` | Tabelas de naves/frotas; só o **nome** e a **classe** vêm de FO4 no gerador |
| Card **Ruína** (`SDerelict`) | Zonas/áreas do Starforged | ver [oráculos.md §3.2](oráculos.md) |
| Card **Refúgio Vault-Tec** (`SVault`) | Forma/Material/Escala/Santuário de "cofre precursor" | Só `Vault N` e o experimento vêm de FO4 |

### 3.3 🟠 Regiões ≠ cenário "A Comunidade" (P2) — *item do backlog*
O backlog define as **Zonas do Ermo** como **Boston · Ermos · Mar Brilhante**, mas o código usa `Terminus / Outlands / Expanse`. Além disso, a região **muda a probabilidade** do que o gerador cria:

| Região | Assentamento | Caravana | Ruína | Vault | Evento |
|---|---|---|---|---|---|
| Terminus | 50% | 25% | 15% | 0% | 10% |
| Outlands | 35% | 0% | 25% | 20% | 20% |
| Expanse | 15% | 0% | 30% | 30% | 25% |

Mapeamento natural: **Boston = Terminus**, **Ermos = Outlands**, **Mar Brilhante = Expanse**. O preset "A Comunidade" pode **renomear** os `IRegionConfig` existentes (nome/rótulo) sem mexer nos ids, evitando migração para este item. As probabilidades acima desaparecem junto com o gerador (§3.4).

### 3.4 🟠 "Explorar Hexágono" (P1) — *item do backlog: deletar*
O botão (`sector.generateStarSystem`) cria de uma vez: Clima + Local + Sobrevivente + Gancho + (Assentamento | Caravana | Ruína | Vault | Evento). O que sai junto:
- `generateStarSystem` e `IGeneratedStarSystem` (`lib/generators.ts`), `generateSystem` em `Cell.vue`, e as chaves i18n `generateStarSystem` / `generateStarSystemTip`.
- **Não afeta** o menu "Adicionar", que usa `generateStar/Planet/Settlement/…` individualmente.
- **Efeito colateral aceitável:** `generateStarSystem` é o único lugar do app que chama `resolveTag('[ironsworn-base/biomas-planetside#classe]')` e a bizarrice da Zona Irradiada.
- **Conferir depois da remoção:** `ECellStatus` (o hex é promovido a `Location` ao gerar), `markerId` automático (`inferCellMarkerId`) e o comportamento de `Cell.vue` quando o hex está sem conteúdo.

### 3.5 🟠 Marcadores automáticos baseados em texto (P3)
`inferCellMarkerId` (`lib/sector.ts`) escolhe o ícone por **regex sobre nomes**, só em português e na ordem de uma lista fixa. Riscos:
- Regras amplas capturam errado (ex.: `posto` → `red-rocket` vem antes de `posto avancado` → `military-base`; `predio` → `suburb`; `radia|tempestade` → `radiation`).
- Sem padrão, o fallback é por contagem de tipos (`planets > 0 → city-ruins`, `stars > 0 → radiation`), sem relação com o conteúdo.
- O jogador pode escolher manualmente em *Trocar Marcador* (isso funciona bem).

---

## 4. Interface e Usabilidade

### 🟡 U1 — Nomenclatura mistura conceitos (P2)
- A página aparece como **"Ermo"** no menu, **"Mapa / Região"** no cabeçalho, **"Local:"** no card do hex e **"Hexágono"** no tooltip. Escolher um vocabulário único: *Mapa → Região → Hexágono → Local*.
- Backlog: renomear aba `Map` → `MAPA` (caixa alta junto com `EST` e `RÁDIO`).

### 🟡 U2 — Fluxo de criação de conteúdo (P2)
- Adicionar item exige escolher o tipo no select e depois clicar `+` (em branco) ou 🎲 (gerar). Ao remover o "Explorar Hexágono", falta um atalho. Proposta: botões rápidos `+ Local` e `+ Evento` no hexágono, mantendo o select para os demais.
- O toggle **Controles de Movimento** só serve para mover itens entre hexágonos; o texto é pouco claro.
- O status do hex vira `Location` automaticamente em vários caminhos (adicionar, mover, power armor, marcador). Funciona, mas a regra está espalhada (`ensureLocationStatus` em `Cell.vue`, `ensureCellLocation` na store, lógica em `HexMap.vue`).

### 🟡 U3 — Rótulo do hexágono (P2)
`CellLabel` decide o nome por prioridade fixa (clima → locais → caravana → …), então um hex que tem clima e local pode exibir o nome do **clima** em vez do local, a menos que o nome tenha sido editado.

### 🟡 U4 — Busca e filtros (P3)
Existem busca de texto e filtro por tipo (`ESectorOpts`). Faltam: filtro por **facção**, por **status** (vazio/passagem/local) e por **marcador**. Confirmar se a busca cobre `hooks` e `notes`.

### 🟡 U5 — Tamanho do mapa (P3)
`config.map` (`width 800 × height 400`, `hexSize 20`) é fixo para o usuário; o diálogo de opções só tem 3 toggles. Em telas pequenas o aspect ratio fixo reduz muito o hexágono. Sem tela de configuração de tamanho.

### 🟡 U6 — Facções no mapa (P3)
`ISectorCell.factions` existe, mas a UI só mostra o **Controle da Região** como texto livre. Com o novo sistema de Fama/Infâmia por facção (backlog), vale ligar facção ↔ região ↔ hexágono (cor/território no mapa).

---

## 5. Migração de Dados (ponto crítico)

Renomear `Planet`, `Starship`, `Orbital`, `Deep Space`, `Terminus` etc. **invalida campanhas já salvas**. Duas estratégias:

| Opção | Prós | Contras |
|---|---|---|
| **A. Manter ids internos; trocar só rótulos e comportamento** (como já é feito) | Zero risco para saves; rápido | O código continua confuso; exige glossário/comentários |
| **B. Renomear ids + migração versionada** (`planets → locais`, `EPClass → ETerreno`…) | Modelo limpo | Precisa de migração em `db.ts`/campaign store, backup/exportação antes |

**Recomendação:** **A** agora, com um glossário no código; **B** só se o modelo de dados for revisto a fundo (tipos de terreno novos, por exemplo).

---

## 6. Dívida Técnica

| # | Item | Local | Prio |
|---|---|---|---|
| T1 | `HexMap.vue` (687 linhas) mistura renderização SVG, interações e regras de status | `components/Sector/HexMap.vue` | P3 |
| T2 | Padrão de `watch` duplo (`modelValue ↔ data`) repetido em cada card `S*` | `components/Sector/S*.vue` | P3 |
| T3 | 9 métodos `moveX` quase idênticos (`JSON.parse(JSON.stringify(...))`) | `store/campaign.ts` | P3 |
| T4 | Config morta (`starfield`) e i18n sem uso (`starTypes`) | `lib/config.ts`, `i18n` | P3 |
| T5 | Sem testes para `generate*` (regiões, locale, tabelas inexistentes) | `e2e/tests` | P2 |

---

## 7. Decisões em Aberto (precisam de você)

1. **Modelo do card "Local / Terreno":** concorda com a proposta de §3.1? Quais tipos de terreno quer na lista?
2. **Dados:** estratégia **A** (manter ids, trocar rótulos) ou **B** (migração)? (§5)
3. **Caravana, Ruína, Vault e Criatura:** reescrever os campos agora ou depois de criar as tabelas do grupo "Oráculos de Fallout"? (recomendo depois)
4. **Sem "Explorar Hexágono":** quer algum atalho substituto (`+ Local` / `+ Evento`) ou basta o menu "Adicionar"?
5. **Regiões:** confirma **Boston = Terminus**, **Ermos = Outlands**, **Mar Brilhante = Expanse**?

---

## 8. Plano Sugerido

**Fase 1 — Itens diretos do backlog (P1)**
- [ ] Remover **Explorar Hexágono** (botão, `generateStarSystem`, textos i18n) — §3.4
- [ ] Renomear aba para `MAPA`
- [ ] Preset **A Comunidade**: renomear regiões Boston / Ermos / Mar Brilhante — §3.3
- [ ] Corrigir B1/B2 ou eliminar o gerador de Local antes da reformulação

**Fase 2 — Reformulação do Local (P1/P2)** *(depende dos oráculos Fallout)*
- [ ] Definir o modelo do card (§3.1) e criar as tabelas no grupo Fallout
- [ ] Trocar Atmosfera / Observado do Espaço / Vida / Diversidade / Biomas
- [ ] B3/B4 (tipos ocultos, rerrolar sem perder edição)

**Fase 3 — Demais cartões e limpeza (P2/P3)**
- [ ] Caravana, Ruína, Vault e Criatura com tabelas Fallout (§3.2)
- [ ] Revisar `inferCellMarkerId` (§3.5) e usar os ícones de `FONV - Icons`
- [ ] B6–B8, T1–T5, U1–U6

---

## 9. Anexos

- Rótulos × identificadores: `i18n/pt-BR.ts`, seção `enums`.
- Probabilidades por região: `lib/generators.ts → generateStarSystem`.
- Oráculos usados pelo Mapa: `Starforged/Oracles/{Planets, Settlements, Starships, Derelicts, Vaults, Creatures, Characters, Factions, Misc}` + `FO4_*` em `lib/fallout4Oracles.ts`.
