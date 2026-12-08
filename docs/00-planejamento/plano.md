# Plano de Desenvolvimento — Wasteforged

> **Objetivo:** Criar um conjunto completo, modular e padronizado de arquivos `.md` para o RPG pós-apocalíptico/retrofuturista **Wasteforged** — inspirado em *Fallout* e nas ferramentas de geração de *Ashes Without Number*, construído sobre a espinha dorsal open-source de *Ironsworn: Starforged* e *Sundered Isles* (Shawn Tomkin — CC BY 4.0) e projetado para rodar **web-only** em uma adaptação do repositório `CaioTome/stargazer-ptbr`.

---

## 1. Inventário do Ponto de Partida

- **`wasteforged-ideia-inicial.pdf`**: Pilares de design do sistema:
  - **Cartas de Ativos padrão Stargazer** (descartada a Grade 3×3 para impressão; o sistema rodará diretamente no `stargazer-ptbr` adaptado).
  - **Fluxograma de Missões em 3 camadas** (Contrato → Ramificação de Cena por desfecho → Encontros Combinatórios).
  - **Espírito preservado + Trilha de Radiação (10 caixas / 40 marcas)** usando os 5 ranques (*Problemático* a *Épico*), bloqueando a Saúde Máxima da direita para a esquerda ao fechar ciclos.
  - **Suprimentos como combustível tático** para equipamentos icônicos (*Exotraje*, *Armamento Pesado*, *Camuflagem*).
- **`starforged-playkit-revisado.md`** *(em `../starforged/`, 72 KB)*: Base completa dos Movimentos de *Starforged* + atualizações de *Sundered Isles* em `pt-BR`.
- **Ecossistema `dataforged` + `CaioTome/stargazer-ptbr`**:
  - Dados estruturados de *Starforged* (*Core Oracles*, *Planetside*, *Derelicts*, *Settlements*, *Characters*, *Creatures*) e *Sundered Isles* (*Factions*, *Ships/Veículos*, *Treasure Ledger*, *Cursed Die*, *Events*).
  - Base web em `pt-BR` do `stargazer-ptbr` que será adaptada para rodar o **Wasteforged** (incluindo o **Hipergerador**).
- **`awn-livro-base-free.pdf`** *(em `../../without-number/ashes-without-number/`)*: Referência estrutural (sem copiar texto protegido) para criar tabelas originais de *Enclaves*, *Encounter Sites*, *Crises/Adventures*, *Mutations*, *Scrap/Gear Mods* e *Nemesis Traits*.

---

## 2. Decisões Consolidadas

| Tema | Decisão Fechada |
| :--- | :--- |
| **Nome do Sistema** | **Wasteforged** |
| **Licença & IP** | **Open Source (CC BY 4.0)** com créditos a Shawn Tomkin e `dataforged`. **Durante o desenvolvimento (Etapas 1–5):** usar nomes oficiais de *Fallout* (*Power Armor, Vault, Stimpak, RadAway, Rad-X, Stealth Boy, Ghoul, V.A.T.S., Pip-Boy, Fat Man, Caps*) para facilitar revisão e fluidez; **na Etapa 6 (antes da publicação):** substituir/higienizar marcas registradas por termos abertos (e manter 0 texto literal de *Ashes Without Number*). |
| **Escopo Inicial** | 100% focado em **Pós-Apocalipse** (ideia de cartuchos universais fica para o futuro). |
| **Onde Trabalhar** | Todos os `.md`s criados em `ironsworn-family/wasteforged/` primeiro; repositório Git dedicado será criado apenas ao final. |
| **Foco de Uso** | **Web-only** via adaptação do `CaioTome/stargazer-ptbr`. Os `.md`s são a fonte estruturada de suporte para codificar/importar no app web (sem foco em PDF/playkit A4 agora). |
| **Atributos** | **Agilidade** *(Edge)*, **Carisma** *(Heart)*, **Corpo** *(Iron — substitui Ferro)*, **Sombra** *(Shadow)*, **Mente** *(Wits)*. Sem temática de "Ferro": apenas **Propósitos**. |
| **Resultados de Rolagem** | **Sucesso Crítico** *(par)*, **Sucesso Forte**, **Sucesso Fraco**, **Falha**, **Falha Crítica** *(par)*. |
| **Ativos** | Todos os ativos de *Starforged* e *Sundered Isles* (mantendo nomes oficiais + **renomear livre** na ficha) + **16 criações de Wasteforged** no formato `ISGAsset` (6 categorias oficiais, sem *Talento de Combate*), com **botão toggle (`Somente Recomendados` / `Mostrar Todos`)** no `stargazer-ptbr`. |
| **Contaminação** | **Espírito mantido** + **Barra de Progresso de Contaminação (`10 caixas / 40 marcas`)** para radiação, vírus mutante, esporos ou toxinas, usando o espelho exato da escala de Propósitos (`1m / 2m / 1c / 2c / 3c`); ao encher, bloqueia 1 ponto da ponta direita da Saúde Máxima e reinicia. Descontaminação mesclada diretamente em **Curar** (remove 1 caixa/bloqueio sem zerar progresso restante; clínica rola `+carisma`). |
| **Impactos** | Apenas impactos nativos de *Starforged* (sequelas/mutações severas em **Permanentemente Ferido**; dependência química em **Atormentado**). Veículos: *Battered* = **Avariado**; *Cursed* = **Irreparável**. |
| **Verdades do Ermo** | **13 Verdades independentes** (incluindo *Perigos*, *Religião*, subtabela de monstros irracionais em *Vírus Mutante* e tecnologia reinventada) suportando **Fallout**, **Dying Light** e **Horizon**, com **Verdades Vivas** integradas ao Stargazer. |
| **Sucata (Junk)** | Segue o modelo de **Registro de Tesouro (*Treasure Ledger*) de *Sundered Isles*** (Valor `1–5` + tags opcionais `[Mecânica]` / `[Eletrônica/Nuclear]` / `[Química/Médica]` dando `+1` ímpeto + compra limitada `1×/Estadia` + *Upkeep*). |
| **Cursed Die** | Mantido o mais fiel possível a *Sundered Isles*, rebatizado como **Dado de Bizarrices** (`1d10` extra rolado apenas em `depth === 0` nas Estruturas/oráculos). |
| **Movimentos** | Base direta no `playkit-revisado.md` (*Starforged* + *Sundered Isles* em `pt-BR`), com **Estadiar + Reconfortar**, **Curar** com descontaminação integrada, **Suportar Contaminação**, **Pagar o Preço** com Contaminação (`42–44`) e opção de acionar **Estruturas**. |
| **Estruturas & Oráculos** | `03-estruturas/` funde fluxogramas + oráculos em cenas/aventuras reaproveitáveis (`missoes/`, `exploracao/`, `interacao-social/`); `04-oraculos/` guarda as tabelas puras (`ironsworn-base/` e `ashes-inspired/`). |
| **Formato dos `.md`s** | **YAML frontmatter mínimo** (`id`, `dado`, `tipo`) + **tabelas Markdown** + **referências `[categoria/subcategoria]`** para facilitar leitura humana e conversão via Python para JSON/Stargazer. |

---

## 3. Padrão de Oráculos Hierárquicos e Missões (Hipergerador)

Os oráculos combinam **tabelas-mestra genéricas** com **sub-tabelas específicas**, permitindo gerar variações ricas automaticamente no app web:

### Exemplo de Hierarquia (`04-oraculos/inimigos/`)
- `tabela-mestra.md` (1d6): `1–3 [inimigos/humanos]` | `4–5 [inimigos/mutantes]` | `6 [inimigos/robos]`
- `humanos.md`: Bandidos, Facção, Mercenários, Cientistas, Cultistas, Saqueadores...
- `mutantes.md`: Crustáceos, Humanoides, Insetos, Répteis, Flora, Caninos, Felinos, Mamíferos...
- `motivacoes.md`: Motivações gerais e específicas por tipo (ex.: `[inimigos/motivacoes/mutantes]` → *"sempre famintos"*, *"protegendo o ninho"*).

### Exemplo de Template em `04-oraculos/missoes/investigar-desaparecimento.md`
```markdown
---
id: missao-investigar-desaparecimento
tipo: gerador-missao
---
- **Patrono:** `[pessoas/arquetipos-e-papeis]`
- **Desaparecido:** `[pessoas/arquetipos-e-papeis]`
- **Quem (Culpado):** `[inimigos/tabela-mestra]`
- **Motivação:** `[inimigos/motivacoes]`
- **Local:** `[lugares/tabela-mestra]`
```
> **Resultado possível:** *"Uma mãe relata que seu filho desapareceu; segundo ela, os culpados são crustáceos marinhos mutantes sempre famintos, vistos perto de uma fábrica de conservas abandonada."*

---

## 4. Arquitetura dos Arquivos `.md`

```text
wasteforged/
├── README.md                                   # Visão geral, licença CC BY 4.0 e créditos
├── LICENSE.md                                  # Texto da licença CC BY 4.0
├── 01-regras/
│   ├── 01-introducao-e-verdades.md             # 13 Verdades do Ermo (Fallout, Dying Light, Horizon)
│   ├── 02-criacao-personagem.md                # Atributos (Carisma/Corpo/Mente), Trilhas, 6 categorias, Impactos
│   ├── 03-contaminacao-sucata-e-bizarrices.md  # Contaminação (1m–3c), Sucata + Tags, Bizarrices e Chems
│   └── 04-movimentos.md                        # Movimentos (Estadiar, Reconfortar, Curar c/ Contaminação, Propósitos)
├── 02-ativos/
│   ├── 00-guia-de-ativos.md                   # Schema ISGAsset do stargazer-ptbr e 6 categorias oficiais
│   ├── 01-ativos-originais-selecionados.md    # Lista 1: Curadoria de Starforged e Sundered Isles
│   ├── 02-ativos-criacoes-wasteforged.md      # Lista 2: 16 Criações originais de Wasteforged
│   └── wasteforged-assets-stargazer.json      # JSON pronto para importar no stargazer-ptbr (16 ativos)
├── 03-estruturas/                              # Fusão de fluxogramas + oráculos reaproveitáveis
│   ├── 00-guia-de-estruturas.md
│   ├── missoes/                                # 00-estrutura-missoes, tabela-mestra + 6 estruturas de missão
│   ├── exploracao/                             # 00-estrutura-exploracao, ruina-selada, reviravolta-pagar-o-preco
│   └── interacao-social/                       # 00-estrutura-interacao-social, chegada-em-enclave, negociacao-e-conflito-social
├── 04-oraculos/
│   ├── 00-padrao-e-estruturas.md              # Convenção de frontmatter, slugs compostos e referências [...]
│   ├── ironsworn-base/                         # Base Starforged / Sundered Isles limpa (zero artefatos espaciais)
│   └── ashes-inspired/                         # 11 tabelas originais inspiradas em AWN + Wasteland
└── 05-web-stargazer/
    ├── ficha.md                                # Ficha, Contaminação, Verdades Vivas, Mapa Hexagonal, Reputação
    ├── ativos-stargazer.md                     # Especificação dos 16 Ativos + toggle Recomendados + renomear livre
    ├── especificacao-estruturas.md             # Motor de Estruturas (depth===0, slugs compostos, Rádio do Ermo)
    └── relatorio-playtest.md                   # Validação matemática + Adendo da Revisão Pós-Etapa 5
```

---

## 5. Etapas do Projeto

### - [x] Etapa 0 — Fundação e Estrutura *(Concluída)*
- [x] Consolidar decisões neste `plano.md` e criar toda a árvore de pastas e `.md`s em `wasteforged/`.
- [x] Clonar `CaioTome/stargazer-ptbr` em `00.repos/stargazer-ptbr` para alinhamento técnico e terminológico.
- [x] Definir no `04-oraculos/00-padrao-e-hipergerador.md` a convenção de frontmatter e sintaxe `[caminho/oraculo]`.

### - [x] Etapa 1 — Núcleo de Regras e Movimentos (`01-regras/`) *(Concluída)*
- [x] Escrever as **Verdades do Ermo** completas em 3 níveis (*Não há / Há pouco / Muito*) + 3 variedades de Cataclismo + Predefinição *Ermo Retrofuturista Clássico*.
- [x] Escrever Criação de Personagem (*Agilidade, Coração, Resistência, Sombra, Astúcia*; Juramentos; marcas; categorias oficiais de Ativos; impacto *Irreparável*).
- [x] Escrever regras completas de **Radiação (10 caixas / 40 marcas)**, **Sucata (*Wealth & Treasure / Upkeep* de *Sundered Isles*)**, **Dado de Bizarrices (*Cursed Die*)** e Fármacos.
- [x] Adaptar o conjunto completo de Movimentos (`04-movimentos.md`) + **Suportar Radiação**, **Descontaminar** e **Vasculhar & Negociar Sucata**.

### - [x] Etapa 2 — Catálogo de Ativos no Formato Stargazer (`02-ativos/`) *(Concluída)*
- [x] Adotar o schema nativo `ISGAsset` do `stargazer-ptbr` (permitindo navegação, edição e importação direta via JSON no app web, descartando a Grade 3×3).
- [x] **Lista 1 — Ativos dos Materiais Originais:** Catálogo completo de *Starforged* e *Sundered Isles* classificados entre *Recomendados* e *Opcionais / Reskin Livre* (para toggle no site).
- [x] **Lista 2 — Criações Originais de Wasteforged:** 12 ativos exclusivos do cenário (sem *Sintético Desperto*, usando ativos oficiais para sintéticos antigos).
- [x] Gerar arquivo `wasteforged-assets-stargazer.json` pronto para importação direta em **Carregar Ativos Personalizados** no `stargazer-ptbr`.

### - [x] Etapa 3 — Oráculos Base + Hierárquicos (`04-oraculos/`) *(Concluída)*
- [x] Limpar e reextrair `04-oraculos/ironsworn-base/` (*Starforged* + *Sundered Isles* em `pt-BR`) com substituições seguras por palavra inteira (zero palavras corrompidas e zero artefatos espaciais).
- [x] Expandir `04-oraculos/ashes-inspired/` (11 arquivos originais inspirados na metodologia de *Ashes Without Number* + estética de *Fallout*: Pessoas/Recompensas, Inimigos hierárquicos com 8 clados mutantes + Traços de Chefe/Nêmesis, Lugares/Tags/Perigos, Enclaves/Liderança/Crises, Saques/Sucata Valor `1–5` e Mutações/Anomalias).
- [x] Validar 100% das tabelas e 61 referências cruzadas `[pasta/arquivo#subsecao]` (`0` quebradas).

### - [x] Etapa 4 — Fluxogramas e Geradores de Missão (`03-fluxogramas/` e `04-oraculos/missoes/`) *(Concluída)*
- [x] Reescrever os 3 fluxogramas (`01-fluxograma-de-missoes.md`, `02-exploracao-e-ruinas.md`, `03-assentamentos-e-faccoes.md`) integrando os 5 resultados de rolagem, Radiação, Sucata (*Upkeep*), Dado de Bizarrices e Relógios de Tensão.
- [x] Reconstruir e enriquecer `04-oraculos/missoes/` (`tabela-mestra.md` + 6 arquétipos de missão) com campos padronizados para o Hipergerador, Templates Narrativos, ganchos de cena e exemplos.
- [x] Auditar 131 referências cruzadas (`0` quebradas), `0` termos legados/proibidos e validar os 6 arquétipos em simulação real do Hipergerador.

### - [x] Etapa 5 — Especificação Web (`05-web-stargazer/`) e Validação Matemática *(Concluída)*
- [x] Alinhar `ficha.md`, `ativos-stargazer.md` e `especificacao-hipergerador.md` às interfaces e componentes reais de `00.repos/stargazer-ptbr` (`models.ts`, `ResourceTrack.vue`, `WealthTrack.vue`, `Assets.vue`, `oracles.ts`).
- [x] Validar matematicamente **exclusivamente as adições de Wasteforged** (Radiação, Economia de Sucata/Power Armor, Chems, Dado de Bizarrices e ativo *Ghoul*).
- [x] Corrigir o bug crítico da escala invertida de Radiação (`2/4/8/12/16` marcas em ordem crescente), adicionar compra limitada `1×/Escala` para sustentar *Power Armor* e travar *Metabolismo Irradiado* do *Ghoul* em `1×/cena`.
- [x] Registrar os termos oficiais de *Fallout* nas regras/ativos/especificações para revisão (remoção planejada na Etapa 6).

### - [x] Revisão Completa do Autor + Auditoria Crítica — Gate Pré-Etapa 6 *(Concluída)*
- [x] Consolidar todas as revisões de `review-humano.md` e `review-carbon-high.md` (correções `[1.1]`–`[2.4]` e melhorias `4.1`–`4.6`).
- [x] Reformular Verdades (13 Verdades + presets Fallout/Dying Light/Horizon), atributos (`Carisma/Corpo/Mente`), `Propósitos`, `Contaminação` (`1m–3c`), `Curar` com descontaminação, `Estadiar + Reconfortar`, remoção dos impactos órfãos e migração para `03-estruturas/`.
- [x] Balancear ativos + adicionar 4 novos arquétipos (16 criações no `.md` e no JSON), limpar artefatos espaciais dos oráculos e atualizar especificações web (`Mapa Hexagonal`, `Verdades Vivas`, `Rádio do Ermo`, `Reputação de Facções`, `Tags de Sucata`).

### - [ ] Etapa 6 — Repositório Git, Higienização CC BY 4.0 e Integração no Stargazer
- [ ] Criar o repositório Git dedicado de **Wasteforged**.
- [ ] Remover/substituir marcas registradas de *Fallout* (caso desejado na versão pública), auditar créditos (Shawn Tomkin — CC BY 4.0 + Dataforged) e revisar licença.
- [ ] Integrar os dados finais (JSON + Hipergerador + `RadiationTrack.vue` + toggle de Ativos) no `stargazer-ptbr` adaptado.

---

## 6. Cronograma Sugerido

| Sprint | Foco Principal | Duração Estimada | Entregável Concreto |
| :--- | :--- | :---: | :--- |
| **Sprint 0** | Alinhamento, árvore de pastas e convenção do Hipergerador | 1 dia | `wasteforged/` criado + `00-padrao-e-hipergerador.md` |
| **Sprint 1** | Regras base, Radiação, Sucata, Dado de Bizarrices e Movimentos | 3–4 dias | `01-regras/` completo |
| **Sprint 2** | Catálogo de Ativos (Grade 3×3) + consumo tático | 3–4 dias | `02-ativos/` completo |
| **Sprint 3** | Oráculos Dataforged + tabelas hierárquicas originais | 4–5 dias | `04-oraculos/` (exceto missões) completo |
| **Sprint 4** | Fluxogramas + pasta `04-oraculos/missoes/` | 3–4 dias | `03-fluxogramas/` + `04-oraculos/missoes/` completos |
| **Sprint 5** | Especificação `05-web-stargazer/` + Playtest + Ajustes | 3–4 dias | `05-web-stargazer/` pronto + balanceamento validado |
| **Sprint 6** | Novo repo Git, auditoria CC BY 4.0 e importação no Stargazer | 2–3 dias | **Wasteforged v1.0** rodando no Stargazer adaptado |

---

## 7. Cuidados de Licença e Open Source

1. **Shawn Tomkin (*Ironsworn: Starforged* / *Sundered Isles*)**: Licenciado sob **CC BY 4.0**. Incluir crédito oficial no `README.md` e `LICENSE.md`, link para a licença e indicação das alterações feitas.
2. **Dataforged (`rsek/dataforged`)**: Licenciado sob CC BY 4.0 / MIT. Creditar no `README.md`.
3. **Fallout (Bethesda / ZeniMax)**: IP fechada — usamos os termos oficiais (*Power Armor, Vault, Stimpak, RadAway, Rad-X, Stealth Boy, Ghoul, V.A.T.S., Pip-Boy, Fat Man, Caps*) durante o rascunho/revisão (Etapas 1–5) e faremos a higienização para termos abertos/genéricos antes da publicação pública na **Etapa 6**.
4. **Ashes Without Number (Kevin Crawford / Sine Nomine)**: Texto não é CC — usar apenas como inspiração estrutural/metodológica, com 100% de conteúdo original.

---

## 8. Estratégia de Modelos e Esforço (Regra de Execução)

- **Produção dos `.md`s (Sprints 0 a 4 — Regras, Ativos, Fluxogramas e Oráculos):** Usar **Gemini 4 Neon (Medium)** como padrão (melhor equilíbrio entre velocidade, criatividade em `pt-BR` e coesão de sistema).
- **Tarefas puramente mecânicas/repetitivas (opcional):** **Hydrogen (Low/Medium)** pode ser usado para formatação em lote ou tradução direta de listas já prontas do `dataforged`.
- **Revisão final, balanceamento e implementação (Sprints 5 e 6 — Auditoria, Hipergerador e código no `stargazer-ptbr`):** Subir para **modelo mais pesado / esforço High**.
- **Regra obrigatória para o agente:** Se o usuário iniciar ou continuar uma etapa usando um modelo diferente do recomendado para aquela fase, **pedir confirmação explícita do usuário antes de executar a tarefa**.
