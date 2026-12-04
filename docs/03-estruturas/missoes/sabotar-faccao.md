---
id: estrutura-missao-sabotar-faccao
origem: estruturas
categoria: missoes
tipo: estrutura-missao
dado: composto
dado_bizarrices: true
---

# Estrutura de Missão — Sabotar ou Infiltrar Facção

Uma facção armada, culto ou sindicato está construindo algo perigoso demais para ser ignorado. Um ataque frontal seria suicídio — a única saída é infiltrar, sabotar ou virar o jogo por dentro.

---

## Campos da Estrutura

| Campo | Oráculo Referenciado |
| :--- | :--- |
| **Contratante** | `[ashes-inspired/pessoas-papeis-e-problemas#papeis-e-arquetipos]` |
| **Alvo (Humano/Facção)** | `[ashes-inspired/inimigos-humanos#subtipos-humanos]` |
| **Tática do Alvo** | `[ashes-inspired/inimigos-humanos#tatica-e-equipamento-tipico]` |
| **Motivação da Facção** | `[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-especificas-humanos]` |
| **Instalação** | `[ashes-inspired/lugares-tabela-mestra]` |
| **Segurança / Tag** | `[ashes-inspired/lugares-tags-e-ruinas#tags-de-local-ruina]` |
| **Reviravolta (Ação)** | `[ironsworn-base/acao-e-tema#acao]` |
| **Reviravolta (Tema)** | `[ironsworn-base/acao-e-tema#tema]` |
| **Recompensa** | `[ashes-inspired/pessoas-papeis-e-problemas#recompensa-oferecida-pelo-patrono]` |

## Template Narrativo
> **{Contratante}** oferece **{Recompensa}** para você se infiltrar em **{Instalação}** (*{Segurança / Tag}*), controlada por **{Alvo (Humano/Facção)}** (*{Tática do Alvo}* — motivação: **{Motivação da Facção}**), e sabotar sua operação. O elemento inesperado da missão envolve: **{Reviravolta (Ação)}** + **{Reviravolta (Tema)}**.

## Dado de Bizarrices (`1d10 = 10`)
- Anexe um elemento de `[ironsworn-base/bizarrices-cursed-die]` ou `[ashes-inspired/mutacoes-e-anomalias#anomalias-ambientais]` — o projeto secreto da facção ultrapassou o limite do racional e está saindo de controle.

---

## Ganchos de Cena e Nós de Atrito Sugeridos
- **Disfarce ou Acesso:** Conseguir credenciais, uniformes ou um contato interno antes de cruzar o perímetro.
- **Relógio de Tensão — Alerta (`4` ou `6` segmentos):** Cada *Sucesso Fraco* em furtividade ou hackeamento avança o alarme da base.
- **Alvo Moralmente Cinzento:** Ao entrar na instalação, descobre-se que a operação também protege civis ou contém uma ameaça ainda pior.

## Exemplo de Saída Gerada
> *Um **Desertor de Facção** oferece **Lote de Sucata Valor 4 + códigos de acesso de um depósito militar** para você se infiltrar em **Torre de Rádio Fortificada** (torretas automáticas ativas), controlada por **Fanáticos Tecnológicos** (armas de energia e patrulhas disciplinadas — motivação: **Monopolizar tecnologia pré-guerra**), e sabotar sua operação. O elemento inesperado da missão envolve: **Revelar** + **Segredo** (a antena está transmitindo coordenadas para uma rede de drones adormecida).*
