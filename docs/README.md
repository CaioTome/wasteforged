# Wasteforged

> **Wasteforged** é um RPG de mesa pós-apocalíptico open-source em Português do Brasil (`pt-BR`), projetado para rodar em formato **web-only** no `stargazer-ptbr` adaptado — suportando desde o retrofuturismo atômico (*Fallout*) até quarentenas biológicas noturnas (*Dying Light*) e a era pós-máquinas (*Horizon*), com suporte ao **Motor de Estruturas** (fusão de fluxogramas e oráculos).

---

## Visão Geral do Sistema

- **Motor Base:** *Ironsworn: Starforged* + atualizações mecânicas de *Sundered Isles* (Shawn Tomkin).
- **Mecânicas Próprias do Ermo:**
  - **Atributos e Identidade:** *Agilidade, Carisma, Corpo (substituindo Ferro), Sombra e Mente*, utilizando **Propósitos** (sem temática de ferro), **marcas** (`4 marcas = 1 caixa`; `40 marcas = 10 caixas`) e os movimentos de descanso padronizados (**Estadiar** + **Reconfortar**).
  - **Trilha de Contaminação (`10 caixas / 40 marcas`):** Cobre radiação, vírus mutante, esporos ou toxinas, usando o espelho exato da escala de Propósitos (*Problemático = `1 marca`* até *Épico = `3 caixas`*); ao completar o ciclo, bloqueia 1 ponto na ponta direita da Saúde Máxima e reinicia. A descontaminação é integrada diretamente em **Curar**.
  - **Sucata (*Salvage*):** Baseada fielmente no *Registro de Tesouro e Riquezas* de *Sundered Isles* (lotes de Valor `1` a `5`, tags leves opcionais `[Mecânica]`, `[Eletrônica/Nuclear]`, `[Química/Médica]`, compra limitada `1×/Estadia` e Manutenção/*Upkeep*).
  - **Dado de Bizarrices:** Adaptação direta do *Cursed Die* de *Sundered Isles* (`1d10` extra nos oráculos e Estruturas, rolado apenas em `depth === 0`).
  - **6 Categorias Oficiais de Ativos:** Preserva as 6 categorias nativas de *Starforged / Sundered Isles* (**Caminho**, **Companheiro**, **Veículo de Comando**, **Veículo de Apoio**, **Módulo**, **Feito** — sem categoria separada de *Talento de Combate*), mantendo os nomes oficiais dos ativos base (com renomeação livre na ficha) + **16 criações originais de Wasteforged**.
- **Estruturas & Oráculos:** `03-estruturas/` reúne fluxogramas fundidos com oráculos reaproveitáveis em **Missões**, **Exploração** e **Interação Social** (inclusive para acionar em *Pagar o Preço*), alimentados pelas tabelas puras em `04-oraculos/`.

---

## Estrutura do Projeto

- [`01-regras/`](01-regras/) — 13 Verdades do Ermo, criação de personagem, mecânicas de Contaminação/Sucata/Bizarrices e Movimentos.
- [`02-ativos/`](02-ativos/) — Catálogo de Ativos no formato padrão `ISGAsset` do Stargazer + `wasteforged-assets-stargazer.json` (16 criações originais).
- [`03-estruturas/`](03-estruturas/) — Guia de Estruturas e módulos reaproveitáveis em `missoes/`, `exploracao/` e `interacao-social/`.
- [`04-oraculos/`](04-oraculos/) — Padrão de oráculos e tabelas puras em `ironsworn-base/` (*Starforged/Sundered Isles*) e `ashes-inspired/` (*AWN/Wasteland-inspired*).
- [`05-web-stargazer/`](05-web-stargazer/) — Especificação técnica para adaptação do `stargazer-ptbr` (ficha, Verdades Vivas, Mapa Hexagonal do Ermo, Reputação de Facções, Motor de Estruturas, Rádio do Ermo e relatório de playtest).
- [`06-playkit/`](06-playkit/) — **Kit de Jogo Universal (A4 Print-Friendly)** em PDF ([`playkit-universal-ptbr.pdf`](06-playkit/playkit-universal-ptbr.pdf)) e HTML ([`playkit-universal-ptbr.html`](06-playkit/playkit-universal-ptbr.html)), especificação e arquivo-base de referência.
- [`07-planejamento/`](07-planejamento/) — Documentos de arquitetura, guia mestre de adaptação ([`adaptações.md`](07-planejamento/adaptações.md)), plano inicial e revisões de design.

---

## Créditos e Licença (Open Source)

Este trabalho é baseado em ***Ironsworn: Starforged*** e ***Sundered Isles***, criados por **Shawn Tomkin** ([ironswornrpg.com](https://ironswornrpg.com)), e é licenciado sob a **Creative Commons Attribution 4.0 International (CC BY 4.0)**. Veja o texto completo em [`LICENSE.md`](LICENSE.md).

- Estrutura de dados e referência técnica inspiradas no projeto **Dataforged** (`rsek/dataforged`, CC BY 4.0 / MIT).
- Estruturas de geração procedural (enclaves, locais de encontro, crises e traços) inspiradas conceitualmente em *Ashes Without Number* (Kevin Crawford / Sine Nomine), com **100% de texto e tabelas originais**.
- Temática pós-apocalíptica inspirada no gênero clássico de sobrevivência (*Fallout*, *Dying Light*, *Horizon*); durante o desenvolvimento local os ativos personalizados mantêm referências de revisão, com higienização final de marcas registradas planejada para a publicação aberta na Etapa 6.
