---
id: estrutura-exploracao-pagar-o-preco
origem: estruturas
categoria: exploracao
tipo: estrutura-cena
dado: composto
dado_bizarrices: true
---

# Estrutura de Exploração — Reviravolta de Pagar o Preço

Uma Estrutura modular opcional para quando você aciona **Pagar o Preço** em campo, numa estrada ou dentro de uma ruína e quer transformar a falha em uma mini-cena jogável imediata — em vez de apenas descontar um ponto de recurso.

---

## Campos da Estrutura

| Campo | Oráculo Referenciado |
| :--- | :--- |
| **Gatilho / Complicação** | `[ironsworn-base/criaturas-e-perigos#complicacao-narrativa]` |
| **Perigo do Ambiente** | `[ashes-inspired/lugares-tags-e-ruinas#perigos-ambientais-no-local]` |
| **Quem Surge / Interfere** | `[ashes-inspired/inimigos-tabela-mestra#categoria-da-ameaca]` |
| **Escala** | `[ashes-inspired/inimigos-tabela-mestra#tamanho-do-grupo-ranque-sugerido]` |
| **Motivação Imediata** | `[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-gerais]` |
| **Saída / Oportunidade Oculta** | `[ironsworn-base/acao-e-tema#acao]` |

## Template Narrativo
> Sua falha desencadeia uma reviravolta imediata: **{Gatilho / Complicação}**. O terreno agrava a situação com **{Perigo do Ambiente}**, justamente quando **{Quem Surge / Interfere}** (*{Escala}* — motivação: **{Motivação Imediata}**) surge aproveitando sua vulnerabilidade. Uma saída arriscada pode existir se você tentar: **{Saída / Oportunidade Oculta}**.

## Fluxo de Resolução Imediata
Ative um **Relógio de Tensão de 4 segmentos** *(ou resolva em 1–2 movimentos)*:
- **Se encarar a ameaça de frente:** Acione **Entrar em Combate** (começando *em apuros* se foi uma Falha Crítica) ou **Enfrentar o Perigo** (`+corpo` / `+agilidade`).
- **Se buscar uma saída tática ou negociação:** Use **{Motivação Imediata}** ou **{Saída / Oportunidade Oculta}** como alavanca em **Compelir** (`+carisma`/`+sombra`) ou **Garantir uma Vantagem** (`+mente`).
- **Se recuar rápido:** Use **Sacrificar Recursos (-1)** ou **Perder Ímpeto (-2)** para escapar da cena, deixando a complicação ativa para cobrar seu preço mais tarde.

## Dado de Bizarrices (`1d10 = 10`)
- A reviravolta carrega um elemento de `[ironsworn-base/bizarrices-cursed-die]` — o perigo inesperado é insólito, anômalo ou ironicamente vantajoso se você souber usá-lo.
