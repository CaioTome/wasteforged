---
id: estrutura-exploracao-ruina-selada
origem: estruturas
categoria: exploracao
tipo: estrutura-cena
dado: composto
dado_bizarrices: true
---

# Estrutura de Exploração — Ruína Selada

Uma mini-aventura pronta e reaproveitável para quando você avista um prédio, bunker ou instalação fechada durante uma viagem e decide entrar para vasculhar.

---

## Campos da Estrutura

| Campo | Oráculo Referenciado |
| :--- | :--- |
| **Estrutura** | `[ashes-inspired/lugares-tabela-mestra]` |
| **Tag Principal** | `[ashes-inspired/lugares-tags-e-ruinas#tags-de-local-ruina]` |
| **Passado do Local** | `[ashes-inspired/lugares-tags-e-ruinas#passado-do-local]` |
| **Perigo Ambiental** | `[ashes-inspired/lugares-tags-e-ruinas#perigos-ambientais-no-local]` |
| **Ameaça Interna** | `[ashes-inspired/inimigos-tabela-mestra#categoria-da-ameaca]` |
| **Escala** | `[ashes-inspired/inimigos-tabela-mestra#tamanho-do-grupo-ranque-sugerido]` |
| **Prêmio / Saque** | `[ashes-inspired/saques-sucata-e-tecnologia#lotes-de-sucata-achados]` |

## Template Narrativo
> Diante de você ergue-se **{Estrutura}** (*{Tag Principal}*). Sinais espalhados revelam seu passado: **{Passado do Local}**. Lá dentro, o ambiente cobra um preço imediato (**{Perigo Ambiental}**), enquanto **{Ameaça Interna}** (*{Escala}*) ocupa as salas centrais — guardando o acesso a **{Prêmio / Saque}**.

## Fluxo Rápido em 3 Passos
1. **Abertura (Entrada):** Role **Enfrentar o Perigo** ou **Garantir uma Vantagem** para forçar o acesso, desarmar a vedação ou entrar sem chamar atenção.
   - *Sucesso Forte:* Entra em posição favorável (*No Controle*) e identifica o **{Perigo Ambiental}** antes de ativá-lo.
   - *Sucesso Fraco:* Entra, mas sofre **Suportar Contaminação** (*Problemático*) ou alerta **{Ameaça Interna}**.
   - *Falha:* A entrada trava, dispara alarme ou faz você cair direto diante de **{Ameaça Interna}**.
2. **Núcleo (Confronto ou Desvio):** Resolva **{Ameaça Interna}** por furtividade (`+sombra`), combate (**Entrar em Combate**) ou engenhosidade (`+mente`) aproveitando o **{Perigo Ambiental}** contra eles.
3. **Extração (Saque):** Com o acesso livre, colete **{Prêmio / Saque}** (marque Valor e Tag de Componente no Registro de Sucata) e role `1d6`: em `1–2`, o barulho atraiu uma complicação na saída (`reviravolta-pagar-o-preco.md`).

## Dado de Bizarrices (`1d10 = 10`)
- Anexe um elemento de `[ashes-inspired/mutacoes-e-anomalias#anomalias-ambientais]` ou `[ironsworn-base/bizarrices-cursed-die]` — algo dentro da ruína desafia a lógica ou ainda executa um protocolo absurdo da era pré-cataclismo.
