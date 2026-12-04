---
id: oraculos-padrao-estruturas
tipo: especificacao
versao: 3.0
---

# Padrão dos Oráculos e Motor de Estruturas

Todos os arquivos em `04-oraculos/` (tabelas puras) e `03-estruturas/` (fluxos + templates reaproveitáveis) seguem uma sintaxe única para que possam ser lidos tanto na mesa quanto compilados automaticamente pelo **Motor de Estruturas** no `stargazer-ptbr` (veja [`05-web-stargazer/especificacao-estruturas.md`](../05-web-stargazer/especificacao-estruturas.md)).

---

## 1. Estrutura de Frontmatter (YAML Mínimo)

Cada arquivo `.md` de oráculo ou Estrutura começa com um bloco YAML contendo:
- `id`: identificador único em `kebab-case` (ex.: `ashes-inimigos-mutantes`)
- `origem`: `ironsworn-base` | `ashes-inspired` | `estruturas`
- `categoria` *(apenas em `03-estruturas/`)*: `missoes` | `exploracao` | `interacao-social`
- `tipo`: `oraculo` | `oraculo-mestre` | `estrutura-mestre` | `estrutura-missao` | `estrutura-cena`
- `dado`: dado padrão das tabelas internas (`1d6`, `1d8`, `1d10`, `1d12`, `1d20`, `1d100`, `composto`)
- `dado_bizarrices`: `true` ou `false` (indica se o Motor de Estruturas rola `1d10` extra de Bizarrices — **sempre apenas uma vez na chamada raiz `depth === 0`**)

---

## 2. Formato das Tabelas e Slugs Compostos

Cada seção (`##`, `###`, `####`) que representa uma tabela rolável segue o formato Markdown padrão:

```markdown
## Nome da Tabela (`1d6`)

| Rolagem | Resultado | Extra *(opcional)* |
| :---: | :--- | :--- |
| `1–3` | `[ashes-inspired/inimigos-humanos]` | — |
| `4–5` | `[ashes-inspired/inimigos-mutantes]` | — |
| `6` | `[ashes-inspired/inimigos-robos]` | — |
```

- **Slugs Compostos:** Quando um arquivo possui subtabelas repetidas sob cabeçalhos diferentes (como `biomas-planetside.md` com `Perigo → Com Vida` e `Oportunidade → Com Vida`, ou `ruinas-derelicts.md` com `Engenharia → Perigo` e `Médica → Perigo`), o compilador gera um slug composto pela hierarquia (`#perigo-com-vida`, `#oportunidade-com-vida`, `#engenharia-perigo`), mantendo o slug curto apenas quando único no arquivo.
- **Coluna Extra (`row.extra`):** Quando uma tabela possui 3ª coluna (como *Ranque Sugerido* ou *Valor `1–5`*), o Motor de Estruturas formata a saída automaticamente como `"{row.text} ({row.extra})"`.

---

## 3. Sintaxe de Referências Cruzadas (`[...]`) e Shorthands

Quando uma célula de tabela ou template de Estrutura contém uma tag entre colchetes, o Motor de Estruturas resolve recursivamente (até `maxDepth = 8`):

- `[pasta/arquivo]` → Sorteia na primeira tabela do arquivo indicado (ex.: `[ashes-inspired/inimigos-tabela-mestra]` ou `[estruturas/missoes/limpar-ninho]`).
- `[pasta/arquivo#subsecao]` → Sorteia na subtabela específica (ex.: `[ashes-inspired/inimigos-modificadores-e-motivacoes#motivacoes-especificas-mutantes]`).
- `[ironsworn-base/acao-e-tema#acao]` + `[ironsworn-base/acao-e-tema#tema]` → Combina dois oráculos na mesma linha.
- **Shorthands Dataforged suportados nativamente:**
  - `⏵Ação + Tema` → resolve `[ironsworn-base/acao-e-tema#acao] + [ironsworn-base/acao-e-tema#tema]`
  - `⏵Descritor + Foco` → resolve `[ironsworn-base/descritor-e-foco#descritor] + [ironsworn-base/descritor-e-foco#foco]`
  - `Role duas vezes` → executa `2×` na mesma subtabela garantindo resultados distintos
- **`{bizarrice}` / `dado_bizarrices: true`:** Rolado **exclusivamente em `depth === 0`**; ao disparar, anexa um elemento de `[ironsworn-base/bizarrices-cursed-die]` ou `[ashes-inspired/mutacoes-e-anomalias]`.
