---
id: estrutura-social-negociacao-conflito
origem: estruturas
categoria: interacao-social
tipo: estrutura-cena
dado: composto
dado_bizarrices: true
---

# Estrutura de Interação Social — Negociação e Conflito Social

Uma Estrutura modular reaproveitável para impasses diplomáticos, cobranças de facções, interrogatórios, julgamentos em enclaves ou encontros tensos na estrada onde conversar pode ser tão letal quanto atirar.

---

## Campos da Estrutura

| Campo | Oráculo Referenciado |
| :--- | :--- |
| **Interlocutor / Facção** | `[ashes-inspired/pessoas-papeis-e-problemas#papeis-e-arquetipos]` |
| **Facção / Afiliação** | `[ironsworn-base/assentamentos-e-faccoes#tipo]` |
| **O Que Eles Querem** | `[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-especificas-humanos]` |
| **Segredo ou Fraqueza** | `[ashes-inspired/pessoas-papeis-e-problemas#problemas-pessoais]` |
| **Exigência / Preço** | `[ashes-inspired/pessoas-papeis-e-problemas#recompensa-oferecida-pelo-patrono]` |
| **Fator de Pressão (Ação)** | `[ironsworn-base/acao-e-tema#acao]` |
| **Fator de Pressão (Tema)** | `[ironsworn-base/acao-e-tema#tema]` |

## Template Narrativo
> Você se vê frente a frente com **{Interlocutor / Facção}** (ligado a **{Facção / Afiliação}**), cujo objetivo imediato é **{O Que Eles Querem}**. A conversa gira em torno de **{Exigência / Preço}** — mas há uma brecha oculta: o interlocutor esconde ou sofre com **{Segredo ou Fraqueza}**. Uma pressão externa ligada a **{Fator de Pressão (Ação)}** + **{Fator de Pressão (Tema)}** impede que o impasse dure muito tempo.

## Fluxo de Resolução (Desafio Social ou Troca Direta)
- **Leitura da Sala:** Use **Coletar Informações** (`+mente`) ou **Garantir uma Vantagem** (`+carisma`/`+sombra`) para descobrir **{Segredo ou Fraqueza}** antes de fazer sua proposta.
- **A Oferta ou Ameaça:** Acione **Compelir** (`+carisma` negociando, `+corpo` intimidando, `+sombra` blefando):
  - *Sucesso Forte:* Fecham acordo favorável; suba **+1** na Reputação da facção (ou ganhe uma **Conexão**).
  - *Sucesso Fraco:* Exigem um lote de **Sucata**, um favor futuro ou uma concessão ligada a **{Fator de Pressão}**.
  - *Falha:* A negociação rompe; caia **-1** na Reputação e escolha: **Entrar em Combate**, recuar perdendo o objetivo ou acionar [`../exploracao/reviravolta-pagar-o-preco.md`](../exploracao/reviravolta-pagar-o-preco.md).

## Dado de Bizarrices (`1d10 = 10`)
- O impasse envolve uma cláusula absurda, um protocolo pré-cataclismo levado ao pé da letra ou uma intervenção insólita de `[ironsworn-base/bizarrices-cursed-die]`.
