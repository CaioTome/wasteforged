---
id: estrutura-missao-recuperar-reliquia
origem: estruturas
categoria: missoes
tipo: estrutura-missao
dado: composto
dado_bizarrices: true
---

# Estrutura de Missão — Recuperar Relíquia ou Tecnologia

Uma peça pré-guerra, módulo de dados ou equipamento raro foi localizado em uma ruína perigosa. Entrar é difícil; sair inteiro com o prêmio nas mãos é pior ainda.

---

## Campos da Estrutura

| Campo | Oráculo Referenciado |
| :--- | :--- |
| **Patrono** | `[ashes-inspired/pessoas-papeis-e-problemas#papeis-e-arquetipos]` |
| **Alvo / Relíquia** | `[ashes-inspired/saques-sucata-e-tecnologia#tecnologia-da-era-anterior-reliquias]` |
| **Local** | `[ashes-inspired/lugares-tabela-mestra]` |
| **Tag do Local** | `[ashes-inspired/lugares-tags-e-ruinas#tags-de-local-ruina]` |
| **Perigo Ambiental** | `[ashes-inspired/lugares-tags-e-ruinas#perigos-ambientais-no-local]` |
| **Guardião / Ameaça** | `[ashes-inspired/inimigos-tabela-mestra#categoria-da-ameaca]` |
| **Escala** | `[ashes-inspired/inimigos-tabela-mestra#tamanho-do-grupo-ranque-sugerido]` |
| **Complicação** | `[ironsworn-base/criaturas-e-perigos#complicacao-narrativa]` |
| **Recompensa** | `[ashes-inspired/pessoas-papeis-e-problemas#recompensa-oferecida-pelo-patrono]` |

## Template Narrativo
> **{Patrono}** contrata você oferecendo **{Recompensa}** para recuperar **{Alvo / Relíquia}** no interior de **{Local}** (*{Tag do Local}* — perigo ambiental: **{Perigo Ambiental}**). O local é guardado ou rondado por **{Guardião / Ameaça}** (*{Escala}*). Complicação inesperada: **{Complicação}**.

## Dado de Bizarrices (`1d10 = 10`)
- Anexe um elemento de `[ashes-inspired/mutacoes-e-anomalias#anomalias-ambientais]` — a própria relíquia está emitindo ou contendo uma anomalia ativa no coração da ruína.

---

## Ganchos de Cena e Nós de Atrito Sugeridos
- **Peso ou Fragilidade:** A relíquia é pesada, instável ou exige energia constante para não se destruir na extração.
- **Equipe Rival:** Outros sucateiros ou batedores de facção chegam à mesma sala no momento em que o cofre se abre.
- **Sistema de Contenção:** Retirar a peça desliga o suporte de ar, a iluminação ou rompe a vedação de contaminação do setor.

## Exemplo de Saída Gerada
> *Uma **Engenheira de Enclave** contrata você oferecendo **Manutenção gratuita de Power Armor + Lote de Sucata Valor 3** para recuperar um **Núcleo de Filtragem Atmosférica** no interior de **Hospital Subterrâneo** (energia intermitente — perigo ambiental: **vazamento de gás corrosivo**). O local é guardado por **Autômatos Médicos Danificados** (esquadrão — Perigoso). Complicação inesperada: **o equipamento está mantendo vivo o último sobrevivente criogênico do andar.***
