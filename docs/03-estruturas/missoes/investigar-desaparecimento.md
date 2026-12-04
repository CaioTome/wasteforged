---
id: estrutura-missao-investigar-desaparecimento
origem: estruturas
categoria: missoes
tipo: estrutura-missao
dado: composto
dado_bizarrices: true
---

# Estrutura de Missão — Investigar Desaparecimento

Um morador, batedor ou especialista sumiu sem deixar aviso. Cabe a você seguir os rastros, descobrir o que realmente aconteceu e decidir como agir quando encontrar a verdade.

---

## Campos da Estrutura

| Campo | Oráculo Referenciado |
| :--- | :--- |
| **Patrono** | `[ashes-inspired/pessoas-papeis-e-problemas#papeis-e-arquetipos]` |
| **Desaparecido** | `[ashes-inspired/pessoas-papeis-e-problemas#papeis-e-arquetipos]` |
| **Relação** | `[ashes-inspired/pessoas-papeis-e-problemas#relacoes-rapidas]` |
| **Quem (Culpado)** | `[ashes-inspired/inimigos-tabela-mestra#categoria-da-ameaca]` |
| **Escala** | `[ashes-inspired/inimigos-tabela-mestra#tamanho-do-grupo-ranque-sugerido]` |
| **Modificador** | `[ashes-inspired/inimigos-modificadores-e-motivacoes#modificador-de-perigo]` |
| **Motivação** | `[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-gerais]` |
| **Local** | `[ashes-inspired/lugares-tabela-mestra]` |
| **Tag do Local** | `[ashes-inspired/lugares-tags-e-ruinas#tags-de-local-ruina]` |
| **Recompensa** | `[ashes-inspired/pessoas-papeis-e-problemas#recompensa-oferecida-pelo-patrono]` |

## Template Narrativo
> **{Patrono}** relata que **{Desaparecido}** (*{Relação}*) desapareceu recentemente e oferece **{Recompensa}** por pistas ou resgate. Os rastros apontam para **{Quem (Culpado)}** (*{Escala}*, **{Modificador}** — motivação: **{Motivação}**), vistos nos arredores de **{Local}** (*{Tag do Local}*).

## Dado de Bizarrices (`1d10 = 10`)
- Anexe um elemento de `[ironsworn-base/bizarrices-cursed-die]` — o desaparecido deixou um sinal impossível, foi trocado ou está ligado a um fenômeno inexplicável no local.

---

## Ganchos de Cena e Nós de Atrito Sugeridos
- **Pista Falsa ou Contraditória:** O desaparecido não foi sequestrado — fugiu por vontade própria levando algo que pertencia ao Patrono.
- **Rastro sob Contaminação:** A trilha cruza um bolsão quente; seguir rápido exige **Suportar Contaminação** ou perder tempo contornando.
- **Testemunha Assustada:** Alguém viu o ocorrido, mas exige proteção ou Sucata antes de falar.

## Exemplo de Saída Gerada
> *Um **Médico de Campo** relata que um **Batedor de Rotas** (irmão/irmã) desapareceu recentemente e oferece **1 lote de Fármacos Raros + mapa de um depósito selado** por pistas ou resgate. Os rastros apontam para **Crustáceos Mutantes** (bando pequeno — Perigoso, **Territoriais e Camuflados** — motivação: **Proteger o ninho / território**), vistos nos arredores de **Estação de Tratamento de Água** (inundada e escura).*
