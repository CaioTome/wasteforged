# Backlog — Wasteforged

> **Como usar este documento**
> - `- [ ]` Pendente · `- [x]` Concluído · cada item tem um ID (`F2-03`) para citar em commits e notas.
> - **Tags:** `[REMOVER]` `[AJUSTE]` `[NOVO]` `[REVISAR]` `[BUG]`
> - Trabalhe **uma fase por vez, de cima para baixo**: cada fase prepara o terreno da seguinte (remover antes de renomear, renomear antes de reconstruir).
> - Ideias soltas vão na **Caixa de Entrada**; na revisão, mova para a fase certa.
> - Investigações detalhadas: [oráculos.md](oráculos.md) · [MAPA.md](MAPA.md)

## Visão Geral

| Fase | Foco | Por que nesta ordem |
|---|---|---|
| **F0** | Decisões pendentes | Todas resolvidas para o escopo atual |
| **F1** | Remoções | Reduz a superfície de código antes de mexer em nomes |
| **F2** | Renomeações e ajustes de UI | Mudanças rápidas, baixo risco, nomes finais e ergonomia básica |
| **F3** | Mecânicas (Radiação, Reputação, Movimentos) | Regras do jogo, independentes de oráculos |
| **F4** | DATA e Rolador | Ajustes de ergonomia no Rolador, limpeza em DATA e hierarquia Missões → Progressos |
| **F5** | Mapa (Anotações) | Mapa livre: o jogador anota; sem geradores nem oráculos |
| **F6** | Cenário e Temas | Presets usam regiões e facções já prontas |
| — | **VERSÃO FUTURA** | *Fora do escopo atual (o jogo roda consultando os livros):* |
| **F7** | Oráculos | Consulta digital dentro do app |
| **F8** | Expansões | DLCs; dependem da F7 |

---

## Caixa de Entrada

*(Sem itens pendentes no momento.)*

---

## F0 — Decisões Pendentes

> Respondê-las antes de começar as fases indicadas. As decisões ligadas à Versão Futura estão na F7. Detalhes nos documentos de investigação.

- [x] **F0-02** Estratégia de dados do Mapa — *resolvido:* modelo novo (`annotations[]`), **sem migração** de campanhas antigas (conteúdo tipado do Mapa é descartado). Ver F5.
- [x] **F0-03** Modelo do card Local/Terreno — *resolvido:* o card tipado deixa de existir; vira a **Anotação** genérica (F5).
- [x] **F0-04** Zonas do preset — *resolvido:* **Centro Urbano** = `Terminus`, **Ermo** = `Outlands`, **Desolação** = `Expanse` (só renomeia rótulos; ids intactos).

---

## F1 — Remoções

*Objetivo: tirar o que foi descartado. Cada remoção deve incluir código, textos i18n e referências cruzadas. Fazer antes de renomear para não renomear o que vai sumir.*

### EST
- [x] **F1-01** `[REMOVER]` **Chems** (ideia descartada).
- [x] **F1-02** `[REMOVER]` Botões `Estadiar` e `Sofrimento`.
- [x] **F1-03** `[REMOVER]` Botões `Usar RadAway` e `Curar Contaminação`.
- [x] **F1-04** `[REMOVER]` Marcadores de contaminação `Exposto`, `Protegido` e `Blindado` (o jogador decide o nível de radiação conforme seu equipamento e cena).

### Data → Missões
- [x] **F1-05** `[REMOVER]` Botões `Estadiar` e `Sofrimento`.

### Estruturas
- [x] **F1-06** `[REMOVER]` Módulo de **Estruturas** inteiro: aba, `WasteforgedStructures.vue`, ícone da barra superior, arquivos `origem: estruturas` do JSON e documentos relacionados.
  - ⚠️ Antes: `grep` por `[estruturas/` e `resolveTag`/`structureTemplate`, que podem ser usados pelos oráculos ([oráculos.md §4 U6](oráculos.md)).

### Mapa
- [x] **F1-07** `[REMOVER]` **Explorar Hexágono**: botão, `generateStarSystem`, `generateSystem` em `Cell.vue` e textos i18n. *(O menu "Adicionar" e os cards tipados saem depois, na F5.)* — [MAPA.md §3.4](MAPA.md)

### UI
- [x] **F1-08** `[REMOVER]` Ícones redundantes **Estruturas**, **Oráculos** e **Outros** da barra superior (a aba Rádio já cumpre o papel).

**✅ Pronto quando:** o app compila, nenhuma referência a Chems, Estruturas ou Explorar Hexágono permanece, e os testes e2e existentes passam.

---

## F2 — Renomeações e Ajustes de UI

*Objetivo: nomes finais em toda a interface e melhorias pontuais de usabilidade (sem alterar ids internos).*

### Renomeações e textos
- [x] **F2-01** `[AJUSTE]` Abas principais: `Stat` → `EST`, `Map` → `MAPA`, `Radio` → `RÁDIO`. Outras abas também em **caixa alta**.
- [x] **F2-02** `[AJUSTE]` Aba `Combate` → `V.A.T.S.`
- [x] **F2-03** `[AJUSTE]` `Progresso` → `Missões` (em Data).
- [x] **F2-04** `[AJUSTE]` Sub-aba `"Rádio e Oráculo"` → `Oráculos` (a sub-aba `Estruturas` já saiu na F1-06).
- [x] **F2-05** `[AJUSTE]` Tela de carregamento do Pip-Boy: nome do personagem em **CAIXA ALTA** e apagar Commonweath, pois o jogador pode, por exemplo, jogar em New Vegas.
- [x] **F2-06** `[AJUSTE]` `Contaminação` → `Radiação` em toda a UI, incluindo o texto de *Pay the Price 42–44* (`lib/dataforged.ts`, que ainda cita "Suportar Contaminação").
- [x] **F2-07** `[AJUSTE]` Vocabulário único no Mapa: *Mapa → Região → Hexágono → Local* ([MAPA.md U1](MAPA.md)).

### Ajustes de UI e ergonomia
- [x] **F2-08** `[AJUSTE]` **Rolador** (`Roller.vue`): remover o botão `Outro`, o campo `Outro` (`otherAttr`) e o campo `Bônus` (`adds`); adicionar opções para **Saúde**, **Espírito** e **Suprimentos**, puxando automaticamente os valores atuais das trilhas do personagem.
- [x] **F2-09** `[AJUSTE]` **Diário** (`Journal.vue`): botão de ordenar por título alternando entre **decrescente natural** (padrão — ex.: `10`, `09` … `01`, `00` no final, mais recentes no topo) e crescente a cada clique.
- [x] **F2-10** `[AJUSTE]` **Relacionamentos e Facções** (`Relationship.vue`, `Faction.vue`): tornar os cards individuais colapsáveis, iniciando **recolhidos por padrão** (mostrando nome + badges/tipo no cabeçalho) e abrindo automaticamente ao criar ou importar um novo item.
- [x] **F2-11** `[AJUSTE]` **Nome da Campanha**: mover o campo de edição de `Campaign.vue` para o menu lateral de **Configurações** (`MainLayout.vue`).

### Correções nos oráculos personalizados *(funcionalidade que já existe)*
- [x] **F2-12** `[BUG]` `OCustom`: resultados presos ao índice; usar `Record<$id, string>` ([B1](oráculos.md)).
- [x] **F2-13** `[BUG]` `OEditor`: `addRow` gera faixas inválidas; bloquear **Salvar** com erro e detectar lacunas ([B2](oráculos.md)).
- [x] **F2-14** `[BUG]` Validar `Dice` no editor e validar/avisar na importação de oráculos ([B3/B4](oráculos.md)).

**✅ Pronto quando:** `scripts/verify-i18n.mjs` passa, não restam rótulos antigos na interface (conferir `pt-BR` e `en-US`) e os ajustes de Rolador, Diário, cards colapsáveis e Nome da Campanha estão funcionando.

---

## F3 — Mecânicas

*Objetivo: regras novas do jogo. Independentes dos oráculos; a F1 já limpou a Radiação.*

### Radiação
- [x] **F3-01** `[REVISAR]` Revisar `Pay the Price` e movimentos que citam cura de contaminação ou radiação (`Curar`, `Reconfortar`, `Estadiar`…).

### Reputação (Facções e NPCs)
- [x] **F3-02** `[AJUSTE]` Remover a implementação atual de Reputação.
- [x] **F3-03** `[NOVO]` Criar o título **Reputação** abaixo de `Relacionamentos`, com **2 barras por facção**: **Fama** e **Infâmia**.
  - Funciona como trilha de legado: pode-se ser amado por uma facção e odiado por outra.
  - Pontuação invertida: ação problemática = **1 marcação**; ação épica (a favor ou contra) = **3 caixas**.
  - Indicativo narrativo apenas.
  - ⚠️ Prever migração/ignorar dados da reputação antiga em campanhas salvas.

### Movimentos
- [x] **F3-04** `[REVISAR]` Conferir todos os movimentos contra as regras de **Sundered Isles**. Tradução: `supply` = **Suprimentos**, `hold` = **Sucata**. Ver [conformidade-movimentos.md](../01-regras/conformidade-movimentos.md).
- [x] **F3-05** `[AJUSTE]` Retrabalhar **Descoberta** e **Caos** para Fallout. Alinhar com as tabelas `FO4_DISCOVERY`/`FO4_CHAOS` e com a remoção de Estadiar (as linhas "bom p/ Estadiar/Reabastecer" precisam de nova redação).

### Regras Opcionais (Configurações)
- [x] **F3-06** `[NOVO]` **Radiação como regra opcional** (`config.data.radiationTrack`): seguir o mesmo padrão de *Sucata & Manutenção* (`wealthTrack`), ligado por padrão em **Configurações** (`MainLayout.vue`), ocultando a trilha de Radiação na ficha (`Character.vue`) quando desmarcado.
- [x] **F3-07** `[NOVO]` **Evolução de Atributos estilo Call of Cthulhu (regra opcional)**:
  - Toggle em **Configurações** (`MainLayout.vue`), **desligado por padrão**; retrocompatível com campanhas salvas (`unidades = 0`, marcação `false`).
  - Cada atributo (`Stats.vue`/`Stat.vue`) passa a exibir **2 campos**: **dezena** (valor efetivo do atributo, único valor usado nas rolagens do Starforged) e **unidade** (caixinha pequena ao lado, indicando o progresso acumulado).
  - **Marcador de uso:** pequena bolinha centralizada no topo de cada atributo para o jogador marcar durante a sessão.
  - **Botão discreto `"Melhorar atributos"`:** testa todos os atributos marcados de uma vez — rola `1d100`; se o resultado for **maior** que `dezena * 10 + unidade`, rola `1d10` e soma ao valor (sem teto fixo; sempre que a dezena muda, o atributo sobe `+1`). Ao final, desmarca as bolinhas e exibe/registra o resumo dos resultados.

**✅ Pronto quando:** uma campanha nova roda sem nenhum botão de cura, a Reputação nova funciona, movimentos revisados estão na lista de conformidade e as regras opcionais (`F3-06` e `F3-07`) funcionam via Configurações sem quebrar saves antigos.

---

## F4 — DATA e Rolador

*Objetivo: melhorar a ergonomia da barra de rolamentos, limpar o botão obsoleto de DATA e reestruturar Missões e Progresso com cards colapsáveis e progressos aninhados.*

### Rolador
- [x] **F4-01** `[AJUSTE]` **Barra de Rolamentos** (`Roller.vue`): reorganizar as opções em **2 linhas** — Linha 1: os 5 atributos (`Agilidade`, `Coração`, `Ferro`, `Sombra`, `Astúcia`); Linha 2: as 3 trilhas (`Saúde`, `Espírito`, `Suprimentos`) — com largura confortável no desktop e sem sobreposição de rótulos no mobile.

### Seção DATA (`Challenges.vue`)
- [x] **F4-02** `[REMOVER]` Botão **`📻 Rádio do Ermo`** na seção DATA e função morta `tuneWastelandRadio` em `src/lib/structures.ts` (sem uso no restante do app).
- [x] **F4-03** `[AJUSTE]` **Renomeação em DATA** (`pt-BR` e `en-US`, mantendo ids internos): `Propósitos` (`challenges.vows`) → **Missões**; `Missões` (`challenges.progress`) → **Progresso**.
- [x] **F4-04** `[NOVO]` **Cards colapsáveis em Missões e Progresso** (`Challenges.vue`, `ProgressTrack.vue`): tornar todos os cards de **Missões** e **Progresso** colapsáveis no padrão da F2-10 — iniciam **recolhidos por padrão**, exibindo no cabeçalho **título + badge de dificuldade + caixas preenchidas** (ex.: `4/10`, além da contagem de progressos nas Missões), e **abrem automaticamente** ao criar um novo item.
- [x] **F4-05** `[NOVO]` **Progressos aninhados em Missões** (`models.ts`, `Challenges.vue`, `ProgressTrack.vue`): adicionar `subtracks?: IProgressTrack[]` (retrocompatível com campanhas salvas) para permitir criar e gerenciar **Progressos** dentro de cada Missão (ex.: Missão Épica *"Destruir a Irmandade do Aço"* contendo o Progresso Perigoso *"Chegar até o aeroporto de Boston"*).
  - Manter a seção independente **Progresso** (`progressTracks`) para trilhas avulsas (viagens, expedições, cenas sem missão).
  - Marcação de progresso na Missão pai permanece **manual** (regra padrão de Starforged).

**✅ Pronto quando:** o Rolador exibe 2 linhas limpas sem sobreposição no desktop e no mobile; o botão Rádio do Ermo e `tuneWastelandRadio` foram removidos; `Propósitos`/`Missões` viraram `Missões`/`Progresso` (com `verify-i18n.mjs` passando); Missões e Progressos (aninhados e avulsos) são colapsáveis iniciando recolhidos e campanhas antigas abrem sem erro.

---

## F5 — Mapa (Anotações)

*Objetivo: Mapa **permissivo**, em que o jogador escreve o que importa e a automação é opcional. O hexágono mantém status (vazio / passagem / local), nome e ícone; todo o conteúdo vira **Anotações** livres. Sem geradores, sem oráculos, sem cards tipados. Não depende de oráculos. Ver [MAPA.md](MAPA.md) (§3 e §6 em grande parte obsoletos).*

### 5A — Modelo e remoções
- [x] **F5-01** `[NOVO]` Modelo de **Anotação** no hexágono: `{ id, title, icon?, text }` em `ISectorCell.annotations[]`. Ícone opcional (padrão: marcador genérico), escolhido só entre os ícones **FO4** (seletor atual com busca, cor pela paleta).
- [x] **F5-02** `[REMOVER]` Cards tipados e geradores do Mapa: `SStar`, `SPlanet`, `SSettlement`, `SStarship`, `SDerelict`, `SVault`, `SCreature`, `SSighting`, `SNPC`, menu **Adicionar**, `generate*` de `lib/generators.ts` usados só pelo Mapa, enums e coleções (`stars`, `planets`, `settlements`, `ships`, `derelicts`, `vaults`, `creatures`, `npcs`, `sightings`), Ganchos e Facções do hexágono, `inferCellMarkerId` e i18n/config mortos (`starfield`, `starTypes`, `stars`). — [MAPA.md §3](MAPA.md)
  - ⚠️ Antes: `grep` por usos fora do Mapa (ex.: importação de NPC do Mapa para **Relacionamentos** em `Campaign.vue`, geradores compartilhados com Facções/Relacionamentos). Remover/adaptar `Importar NPC`.
  - ⚠️ Sem migração: campanhas antigas **perdem** o conteúdo tipado do Mapa; o app deve abrir sem erro (ignorar campos legados). Avisar na nota de versão.

### 5B — Interface do hexágono
- [x] **F5-03** `[NOVO]` Lista de **Anotações** no card do hexágono, cada uma **colapsável**: recolhida mostra **ícone + nome**; expandida mostra o **texto livre**. Começam recolhidas; nova anotação abre expandida.
- [x] **F5-04** `[NOVO]` Ações por anotação: **editar nome/ícone**, **reordenar**, **excluir** e **Mover para…** (outro hexágono), substituindo os 9 métodos `moveX` e os *Controles de Movimento*.
- [x] **F5-05** `[AJUSTE]` Hexágono: manter status (vazio / passagem / local), nome e ícone editáveis (já existe). Rótulo (`CellLabel`) = nome do hexágono ou da primeira anotação com ícone.
- [x] **F5-06** `[AJUSTE]` Trocar marcador **descoberto/rumor** por **conhecido/desconhecido** (campo `markerDiscovered` e i18n).
- [x] **F5-07** `[AJUSTE]` Manter: **Ir para** (deslocar o personagem) e **mover Power Armor** entre hexágonos; notas do hexágono migram para a lista de Anotações.
- [x] **F5-08** `[AJUSTE]` Busca do Mapa passa a cobrir **título e texto das anotações** e o nome do hex; remover filtros por tipo (`ESectorOpts`).

### 5C — Qualidade
- [x] **F5-09** `[AJUSTE]` Tratamento de regiões: `normalizeRegion()` não forçar `Terminus` ([B5](MAPA.md)); regiões continuam só como nome/rótulo (preset **A Comunidade**, F6-02).
- [x] **F5-10** `[NOVO]` Testes e2e: criar/editar/colapsar/mover/excluir anotação, conhecido/desconhecido, abrir save antigo sem erro.

**✅ Pronto quando:** o Mapa não contém nenhum texto de planeta/espaço/nave nem geradores; o jogador cria anotações com nome, ícone FO4 e texto, move entre hexágonos, e campanhas antigas abrem sem erro (perdendo apenas o conteúdo tipado).

---

## F6 — Cenário e Temas

*Objetivo: presets e visuais finais. Depende de F3-03 (facções/reputação) e F5 (regiões).*

### Cenário (Configurações)
- [x] **F6-01** `[NOVO]` Título colapsável **Cenário**, abaixo de `Zona do Ermo`.
- [x] **F6-02** `[NOVO]` Preset **A Comunidade** (botão com **confirmação dupla**) que carrega facções, projetos e zonas:
  - **Facções e projetos:**
    - **Irmandade do Aço** — Acabar com a ameaça do Instituto e seus Sintéticos
    - **Ferrovia** — Libertar os Sintéticos
    - **Instituto** — Encontrar uma fonte de energia renovável para o Instituto
    - **Minutemen** — Ajudar as pessoas da Comunidade
    - **Invasores** — Dominar a Comunidade
  - **Zonas do Ermo:** 1. Centro Urbano (`Terminus`) · 2. Ermo (`Outlands`) · 3. Desolação (`Expanse`) *(renomear as regiões existentes, sem mexer nos ids)*

### Temas
- [x] **F6-03** `Pip-Boy` *(aprovado)*
- [x] **F6-04** `New Vegas` *(aprovado)*
- [x] **F6-05** `[REVISAR]` **Auditoria de propagação da paleta do tema**: substituir cores fixas (hex, `rgba(24, 255, 98, ...)`, classes Quasar como `amber-8`/`light-green-5`/`positive` e variáveis Sass compiladas `$primary`/`$dark`) por variáveis CSS da paleta ativa (`primary`, `secondary`, `hazard`, `text`) em toda a UI — incluindo hexágonos de ativos (`Hexbox.vue`), barra verde inferior (`app.scss`), trilha de Radiação (`ContaminationTrack.vue`), células de Passagem e Locais no Mapa (`HexMap.vue`, `colours.ts`), caixas de atributos e badges de Relacionamentos (`Relationship.vue`: *Especialista* usando `hazard`, *Vínculo* usando `primary`).
- [x] **F6-06** `[AJUSTE]` `Vault-Tec` — reforçar o contraste (azul e amarelo característicos).
- [x] **F6-07** `[NOVO]` `Instituto` — base branca com detalhes em vermelho; setores como inspiração:
  - Preto: *Synth Retention* · Azul: *Advanced Systems* · Verde: *BioScience* · Amarelo: *Engineering* · Laranja: *Robotics and Synth Workers*
- [x] **F6-08** `[NOVO]` `Irmandade do Aço`
- [x] **F6-09** `[NOVO]` `Ferrovia`
- [x] **F6-10** `[NOVO]` `Minutemen`

**✅ Pronto quando:** carregar "A Comunidade" cria as 5 facções e as 3 zonas, todos os temas listados estão selecionáveis e trocar a paleta atualiza toda a UI e o Mapa sem sobras de cores fixas.

---

# 🔮 VERSÃO FUTURA — fora do escopo atual

> As fases **F7** e **F8** não bloqueiam o jogo e só serão tratadas depois que F0–F6 estiverem concluídas.

## F7 — Oráculos

*Objetivo: 4 grupos colapsáveis. Starforged, Sundered Isles e Ashes **completos e sem alterações**; só Fallout é filtrado e editado. Ver [oráculos.md](oráculos.md).*

### Decisões pendentes (movidas da F0)
- [ ] **F0-01** Como importar **Sundered Isles** e **Ashes without Number** (PDFs): extração manual, parser/OCR ou digitação? Formato de dados e idioma (inglês original ou PT-BR). — [oráculos.md §6](oráculos.md)
- [ ] **F0-05** As facções dos oráculos de Fallout mudam conforme o cenário ativo ("A Comunidade")?

### 7A — Correção de pipeline
- [ ] **F7-01** `[AJUSTE]` Remover `SCIFI_REPLACEMENTS` do pipeline do grupo **Starforged** (deve ficar original) e parar de patchear as tabelas de `Moves`.
  - ⚠️ Isso faz os geradores do **Mapa** ainda existentes voltarem a mostrar texto Starforged cru. Fazer **depois da F5** (que remove esses geradores).

### 7B — Estrutura
- [ ] **F7-02** `[AJUSTE]` Reorganizar a tela em **4 títulos colapsáveis**:
  1. **Oráculos de Fallout** *(primeiro)* — compilação filtrada + criações próprias + subseção `Personalizado`.
  2. **Oráculos de Starforged**
  3. **Oráculos de Sundered Isles**
  4. **Oráculos de Ashes without Number**
- [ ] **F7-03** `[REMOVER]` Componente órfão `OSpace` e chaves i18n sem uso.
- [ ] **F7-04** `[AJUSTE]` Mover textos fixos de `OFallout4.vue`/`OWasteforged.vue` para o i18n.

### 7C — Conteúdo importado (depende de F0-01)
- [ ] **F7-05** `[NOVO]` Importar **Sundered Isles** completo, sem alteração (fonte: PDF).
- [ ] **F7-06** `[NOVO]` Importar **Ashes without Number** completo, sem alteração (fonte: PDF). O conteúdo atual `ashes-inspired` vira base do grupo Fallout.
- [ ] **F7-07** `[REVISAR]` Garantir que o grupo **Starforged** esteja completo e sem edição (incluindo `Character_Creation`, hoje em inglês).

### 7D — Oráculos de Fallout (filtragem e criação)
- [ ] **F7-08** `[REVISAR]` Filtrar o que serve de Starforged, Sundered Isles e Ashes e copiar para o grupo Fallout, limpando o vocabulário espacial **só na cópia** ([oráculos.md §3.1](oráculos.md)).
- [ ] **F7-09** `[AJUSTE]` Reescrever as tabelas FO4: facções (Gunners, Forjados, Atom Cats…), inimigos comuns (Radscorpions, Mirelurks, Yao Guai, cães…), eventos vagos e consolidar as linhas "Inimigos" do Caos ([§3.3](oráculos.md)).
- [ ] **F7-10** `[NOVO]` Tabelas novas com sentido para o cenário: caravanas e comboios, ruínas, abrigos e bunkers, Vault-Tec, locais e perigos ambientais.
- [ ] **F7-11** `[BUG]` Pequenos erros das tabelas FO4: hint de Eventos (20 vs 18 linhas), marcador de `Parque`, "Descoberta: role duas vezes" sem expansão ([B7/B8](oráculos.md)).
- [ ] **F7-12** `[NOVO]` Teste automatizado de cobertura 1–100 das tabelas FO4 e das subtabelas Wasteforged.

### 7E — Opcionais (qualidade de vida)
- [ ] **F7-13** `[NOVO]` Busca global entre os grupos e histórico de rolagens persistido.

**✅ Pronto quando:** os 4 grupos aparecem, Starforged/SI/Ashes são idênticos aos livros, Fallout é o primeiro e tem tabelas próprias de consulta (lugar, caravana, ruína, vault, criatura, evento). O Mapa **não** usa mais esses oráculos.

---

## F8 — Expansões Futuras

- [ ] **F8-01** `[NOVO]` **Far Harbor** e **Nuka-World**: facções, inimigos (ex.: Gatorclaw, Fog Crawler, Operators, Gunners) e oráculos desses DLCs.
- [ ] **F8-02** `[REVISAR]` Dívida técnica de baixa prioridade listada em [oráculos.md §5](oráculos.md) e [MAPA.md §6](MAPA.md) (parte do MAPA.md já é obsoleta após a F5).
- [ ] **F8-03** `[NOVO]` Avaliar ícones de **FONV** ([FONV - Icons](file:///home/caio/Documentos/github/wasteforged/FONV%20-%20Icons)) como segundo conjunto no seletor de ícones do Mapa.

---

## Concluído

- *(Mova os itens finalizados para cá ao fechar uma fase.)*
