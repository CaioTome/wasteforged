---
id: estrutura-missao-tabela-mestra
origem: estruturas
categoria: missoes
tipo: estrutura-mestre
dado: 1d6
dado_bizarrices: true
---

# Missões — Tabela Mestra de Estruturas

> **Como usar:** Role `1d6` para sortear o arquétipo de missão e abra a **Estrutura** correspondente. No **Motor de Estruturas** (`stargazer-ptbr`), este arquivo encadeia automaticamente o template sorteado, resolve todas as tags `[pasta/arquivo#subsecao]` e rola o **Dado de Bizarrices (`1d10`)** uma única vez na chamada principal (`depth === 0`).

---

## Tipo de Missão (`1d6`)

| Rolagem | Estrutura de Missão | Foco Principal |
| :---: | :--- | :--- |
| `1` | `[estruturas/missoes/investigar-desaparecimento]` | Investigação, rastreamento e resgate |
| `2` | `[estruturas/missoes/recuperar-reliquia]` | Exploração de ruínas, saque e extração |
| `3` | `[estruturas/missoes/limpar-ninho]` | Combate tático, extermínio e sobrevivência |
| `4` | `[estruturas/missoes/escoltar-comboio]` | Viagem no Ermo, proteção e emboscadas |
| `5` | `[estruturas/missoes/defender-assentamento]` | Cerco, diplomacia de crise e preparação |
| `6` | `[estruturas/missoes/sabotar-faccao]` | Furtividade, infiltração e intriga política |

---

## Como o Contrato Chega até Você (`1d6`)

| Rolagem | Gancho de Entrada |
| :---: | :--- |
| `1` | Pedido desesperado pessoalmente na praça ou bar do assentamento |
| `2` | Transmissão de rádio entrecortada em frequência de emergência |
| `3` | Bilhete pregado no mural de recompensas com selo de facção ou enclave |
| `4` | Mensageiro ferido cai diante do acampamento com coordenadas e uma prova |
| `5` | Dívida antiga, favor devido a um Vínculo ou cobrança de Manutenção |
| `6` | Você tropeça no problema já em andamento durante uma expedição |

---

## Ranque Sugerido do Propósito (`1d6`)

| Rolagem | Ranque | Escopo Típico |
| :---: | :--- | :--- |
| `1–2` | **Problemático** | Trabalho rápido, alvo próximo, 1–2 cenas intensas (`0,5 XP`) |
| `3–4` | **Perigoso** | Contrato padrão de 1 sessão, viagem curta e perigo real (`1 XP`) |
| `5` | **Formidável** | Operação complexa, múltiplos obstáculos ou chefe no clímax (`2 XP`) |
| `6` | **Extremo** | Conflito regional com impacto duradouro em facções e enclaves (`4 XP`) |

---

## Regra do Dado de Bizarrices nas Missões

Sempre que o Motor de Estruturas (ou o jogador) gerar uma missão, role `1d10` extra **uma única vez**:
- **`1–9`:** O contrato segue sua estrutura normal (ainda sujeito a complicações naturais).
- **`10` *(ou conforme a Verdade Bizarrices)*:** Um elemento estranho, inexplicável ou mutante contamina a missão — role em `[ironsworn-base/bizarrices-cursed-die]` ou `[ashes-inspired/mutacoes-e-anomalias]` e integre ao local, ao alvo ou à reviravolta.
