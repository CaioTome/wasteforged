---
id: estrutura-missao-escoltar-comboio
origem: estruturas
categoria: missoes
tipo: estrutura-missao
dado: composto
dado_bizarrices: true
---

# Estrutura de Missão — Escoltar Comboio

Uma caravana de mercadores, refugiados ou técnicos precisa atravessar um trecho hostil do Ermo. Manter a carga — e o contratante — inteiros até o destino exige vigilância constante.

---

## Campos da Estrutura

| Campo | Oráculo Referenciado |
| :--- | :--- |
| **Patrono** | `[ashes-inspired/pessoas-papeis-e-problemas#papeis-e-arquetipos]` |
| **Carga Valiosa** | `[ashes-inspired/saques-sucata-e-tecnologia#lotes-de-sucata-achados]` |
| **Bioma da Rota** | `[ironsworn-base/biomas-planetside#classe]` |
| **Quem Embosca** | `[ashes-inspired/inimigos-tabela-mestra#categoria-da-ameaca]` |
| **Escala** | `[ashes-inspired/inimigos-tabela-mestra#tamanho-do-grupo-ranque-sugerido]` |
| **Modificador** | `[ashes-inspired/inimigos-modificadores-e-motivacoes#modificador-de-perigo]` |
| **Complicação da Carga** | `[ashes-inspired/pessoas-papeis-e-problemas#problemas-pessoais]` |
| **Recompensa** | `[ashes-inspired/pessoas-papeis-e-problemas#recompensa-oferecida-pelo-patrono]` |

## Template Narrativo
> **{Patrono}** oferece **{Recompensa}** para escoltar um comboio carregando **{Carga Valiosa}** através de um trecho de **{Bioma da Rota}**. A rota está sob ameaça de emboscada por **{Quem Embosca}** (*{Escala}*, **{Modificador}**). Complicação oculta do contratante: **{Complicação da Carga}**

## Dado de Bizarrices (`1d10 = 10`)
- Anexe um evento de `[ironsworn-base/bizarrices-cursed-die]` ou `[ashes-inspired/mutacoes-e-anomalias#anomalias-ambientais]` — a estrada muda, uma miragem ou fenômeno estranho desvia o comboio ou algo dentro das caixas começa a reagir.

---

## Ganchos de Cena e Nós de Atrito Sugeridos
- **Ponte ou Gargalo:** Um ponto obrigatório da rota está bloqueado por destroços ou pedágio armado de saqueadores.
- **Quebra Mecânica:** Um veículo da caravana sofre avaria ou fica sem combustível longe de qualquer abrigo.
- **Carga Oculta:** Os caixotes não contêm apenas o que foi declarado — há contrabando, material contaminado ou um passageiro clandestino.

## Exemplo de Saída Gerada
> *Um **Mercador de Caravana** oferece **Lote de Sucata Valor 3 + acesso prioritário a peças de veículo** para escoltar um comboio carregando **Componentes Eletrônicos Militares (Valor 3)** através de um trecho de **Zona de Tempestade Tóxica**. A rota está sob ameaça de emboscada por **Saqueadores Motorizados** (bando médio — Perigoso, **Bem Armados / Explosivos**). Complicação oculta do contratante: **Uma dívida de sangue com a facção que controla o destino.***
