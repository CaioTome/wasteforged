---
id: estrutura-missoes-loop
origem: estruturas
tipo: estrutura-mestre
---

# Estrutura de Missões em 3 Camadas

Em **Wasteforged**, qualquer contrato ou missão pode ser gerado em segundos usando [`tabela-mestra.md`](tabela-mestra.md) (manualmente ou pelo **Motor de Estruturas** no `stargazer-ptbr`) e conduzido por um loop direto em **3 camadas**, integrado à trilha de progresso de **Propósitos**, aos 5 resultados de rolagem e ao **Dado de Bizarrices**.

```mermaid
flowchart TD
    A["Camada 1: O Contrato<br/>(03-estruturas/missoes/tabela-mestra)"] --> B["Assumir um Propósito<br/>Definir Ranque e Trilha (10 caixas / 40 marcas)"]
    B --> C["Camada 2: Cena / Obstáculo"]
    C -->|Sucesso Crítico| D1["Supera com Vantagem (+Marco se etapa-chave)"]
    C -->|Sucesso Forte| D2["Supera Limpo (+Marco se etapa-chave)"]
    C -->|Sucesso Fraco| E["Avança com Nó de Atrito"]
    C -->|Falha| F1["Sem Marco + Evento de Escalada"]
    C -->|Falha Crítica| F2["Reverso Grave + Escalada / Dado de Bizarrices"]
    E --> G["Camada 3: Encontros Combinatórios<br/>(Inimigo + Modificador + Escala)"]
    F1 --> G
    F2 --> G
    D1 --> H{"Trilha suficiente para<br/>Cumprir seu Propósito?"}
    D2 --> H
    G --> H
    H -->|Não| C
    H -->|Sim| I["Cumprir seu Propósito<br/>(XP + Recompensa em Sucata + Relógios)"]
```

---

## Camada 1 — O Contrato (Geração e Propósito)

1. **Sorteie o Arquétipo:** Role `1d6` em [`tabela-mestra.md`](tabela-mestra.md) (ou acione as **Estruturas** no `stargazer-ptbr`) para gerar **Patrono, Objetivo, Alvo/Ameaça, Motivação, Local, Tag Ambiental, Recompensa e Complicação**.
2. **Role o Dado de Bizarrices (`1d10` — 1× na chamada principal):** Em resultado `10` (ou conforme a Verdade *Bizarrices* do cenário), adicione um elemento estranho de `[ironsworn-base/bizarrices-cursed-die]` ou `[ashes-inspired/mutacoes-e-anomalias]`.
3. **Formalize o Propósito:** Acione o movimento **Assumir um Propósito** e defina o **Ranque do Contrato** (veja tabela abaixo).

### Ranques de Contrato, Ritmo de Marcos e XP Real

Pelas regras centrais (`01-regras/04-movimentos.md`), cada caixa completa na Trilha de Legado (`4 marcas`) concede **`2 XP`**:

| Ranque | Progresso por Marco | Duração Esperada | Recompensa Real de Legado e XP + Sucata |
| :--- | :---: | :--- | :--- |
| **Problemático** | `3 caixas` | 1 cena longa / bico rápido | `1 marca` (**`0,5 XP`**) · Lote de Sucata Valor `1` |
| **Perigoso** | `2 caixas` | 1 sessão curta (3–5 cenas) | `2 marcas` (**`1 XP`**) · Lote de Sucata Valor `2` |
| **Formidável** | `1 caixa` | 1–2 sessões / contrato principal | `1 caixa` (**`2 XP`**) · Lote de Sucata Valor `3` |
| **Extremo** | `2 marcas` | Arco regional / guerra de facções | `2 caixas` (**`4 XP`**) · Lote de Sucata Valor `4` |
| **Épico** | `1 marca` | Campanha inteira / destino do Ermo | `3 caixas` (**`6 XP`**) · Lote de Sucata Valor `5` |

---

## Camada 2 — Ramificação de Cena por Desfecho

> **Regra de Ritmo de Marcos (Anti-Inflação):** Nem toda rolagem ou obstáculo menor dispara **`Alcançar um Marco`**. Cenas de transição (arrombar uma porta comum, conversar com um vigia, desviar de destroços) resolvem apenas o obstáculo imediato. Acione **`Alcançar um Marco`** somente ao concluir uma **etapa-chave** do contrato (chegar ao local após expedição, descobrir a verdade central, superar o guardião principal, obter o recurso crucial ou extrair o alvo).

Cada cena relevante da missão (investigação, infiltração, travessia, negociação ou combate) ramifica conforme o resultado dos movimentos:

- **Sucesso Crítico** *(pares)*: Você supera o obstáculo com folga (marque **`Alcançar um Marco`** se concluir uma etapa-chave) e ganha uma **vantagem narrativa imediata** — descobre um atalho seguro, evita uma patrulha inteira, encontra um lote extra de `[ashes-inspired/saques-sucata-e-tecnologia]` ou recebe `+1` na próxima rolagem relacionada.
- **Sucesso Forte:** Você supera o obstáculo de forma limpa (marque **`Alcançar um Marco`** se concluir uma etapa-chave) e segue direto para o próximo nó da missão sem pagar custos extras.
- **Sucesso Fraco:** Você avança na cena (e marca o Marco apenas se concluir a etapa-chave), mas ativa um **Nó de Atrito** (`1d6` ou escolha o que fizer mais sentido na ficção):
  1. **Desgaste de Recursos:** Sofre `-1 Suprimento` (munição, filtros de ar, baterias ou combustível).
  2. **Exposição à Contaminação:** Ativa **Suportar Contaminação** em ranque *Problemático* ou *Perigoso*.
  3. **Rota Bloqueada:** O caminho direto desabou, inundou ou está selado — exige desvio por uma zona mais perigosa (`[ashes-inspired/lugares-tags-e-ruinas#perigos-ambientais-no-local]`).
  4. **Pressão de Tempo:** Avance `1` segmento em um **Relógio de Tensão** da missão.
  5. **Atenção Indesejada:** Deixa rastros, barulho ou testemunhas — o próximo encontro começa **em apuros**.
  6. **Custo Pessoal ou Social:** Sofre `-1 Espírito` (tensão, culpa, horror) ou `-1 Saúde` (arranhões, exaustão, estilhaços).
- **Falha:** Você não conclui a etapa (sem Marco) e dispara um **Evento de Escalada** (`1d6`, ou acione a Estrutura [`../exploracao/reviravolta-pagar-o-preco.md`](../exploracao/reviravolta-pagar-o-preco.md)):
  1. **Emboscada / Patrulha:** Um grupo entra em cena (vá à **Camada 3**).
  2. **Alarme ou Armadilha:** Defesa pré-guerra ativada, mina improvisada ou vigia dispara sinalizador.
  3. **Falha Crítica de Equipamento:** Arma trava, filtro estoura ou veículo/armadura exige reparo sob fogo (`-2 Suprimentos` ou perda de vantagem).
  4. **Ameaça Secundária:** O perigo ambiental do local (`[ashes-inspired/lugares-tags-e-ruinas#perigos-ambientais-no-local]`) agrava drasticamente.
  5. **Complicação Narrativa:** Role `[ironsworn-base/criaturas-e-perigos#complicacao-narrativa]` — um terceiro partido ou segredo muda o objetivo.
  6. **Traição ou Mudança de Plano:** O patrono mentiu, o alvo mudou de mãos ou o relógio de tensão avança `2` segmentos.
- **Falha Crítica** *(pares)*: Além do **Evento de Escalada**, a situação sofre uma **reviravolta severa**:
  - Role obrigatoriamente o **Dado de Bizarrices** (`[ironsworn-base/bizarrices-cursed-die]` ou `[ashes-inspired/mutacoes-e-anomalias]`), **ou**
  - A ameaça revela um **Chefe / Nêmesis** (`[ashes-inspired/inimigos-modificadores-e-motivacoes#tracos-de-chefe-nemesis]`), **ou**
  - Um aliado/veículo fica em perigo imediato (*Avariado*, capturado ou encurralado).

---

## Camada 3 — Encontros Combinatórios

Para montar qualquer encontro hostil ou tenso na hora — sem precisar consultar um bestiário rígido:

1. **Categoria e Tipo:** Role `[ashes-inspired/inimigos-tabela-mestra#categoria-da-ameaca]` (que encadeia para `inimigos-humanos`, `inimigos-mutantes` ou `inimigos-robos`).
2. **Escala e Ranque de Combate:** Role `[ashes-inspired/inimigos-tabela-mestra#tamanho-do-grupo-ranque-sugerido]` para saber quantos são e o ranque da trilha de combate (*Problemático* a *Extremo*).
3. **Modificador de Perigo:** Role `[ashes-inspired/inimigos-modificadores-e-motivacoes#modificador-de-perigo]` para dar uma característica tática imediata (*Contaminado, Blindado, Emboscador, Frenético...*).
4. **Motivação em Cena:** Role `[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-gerais]` — ou a sub-tabela específica (`#motivacoes-especificas-humanos`, `#motivacoes-especificas-mutantes`, `#motivacoes-especificas-robos`) — para saber o que eles querem além de apenas "atacar".
5. **Chefe / Nêmesis *(opcional — Formidável+ ou Falha Crítica)*:** Acrescente um traço de `[ashes-inspired/inimigos-modificadores-e-motivacoes#tracos-de-chefe-nemesis]`.

---

## Encerramento do Contrato

Quando a trilha de progresso do Propósito estiver suficientemente preenchida (geralmente `7–10` caixas) e você resolver o clímax da missão:

1. Role **Cumprir Seu Propósito** (movimento de progresso).
2. **Sucesso Crítico / Sucesso Forte:** Marque a recompensa de legado correspondente ao ranque, colete o pagamento acordado (`[ashes-inspired/pessoas-papeis-e-problemas#recompensa-oferecida-pelo-patrono]`) e registre o lote de **Sucata** (Valor `1–5` + tag opcional) no seu Registro.
3. **Sucesso Fraco:** O contrato foi cumprido, mas com sequela — o patrono paga apenas parte, outra facção guarda rancor ou a solução gera um novo problema (possível gancho para o próximo Propósito).
4. **Falha / Falha Crítica:** O desfecho deu errado ou o objetivo era falso. Decida se você **Abandona Seu Propósito** ou se **Recompromete** com uma nova verdade revelada.
5. **Consequência no Mundo:** Atualize a **Reputação de Facção** (`-2` a `+2`) e os **Relógios de Campanha** do setor (veja [`../interacao-social/00-estrutura-interacao-social.md`](../interacao-social/00-estrutura-interacao-social.md)).
