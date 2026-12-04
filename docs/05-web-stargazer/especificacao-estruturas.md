---
id: web-stargazer-estruturas
tipo: especificacao-web
versao: 3.0
---

# Especificação do Motor de Estruturas — `stargazer-ptbr` Adaptado

O **Motor de Estruturas** (antigo *Hipergerador*) é o módulo TypeScript (`src/lib/structures.ts` + painel Vue em `src/components/Oracles/`) que compila e executa as **Estruturas** (`03-estruturas/missoes/`, `03-estruturas/exploracao/`, `03-estruturas/interacao-social/`) combinadas com as tabelas puras de `04-oraculos/ironsworn-base/` e `04-oraculos/ashes-inspired/`, integrando-se diretamente ao Diário de Campanha (`useCampaign().appendToJournal`), às **Verdades Vivas** e ao **Dado de Bizarrices**.

---

## 1. Pipeline de Build (`.md` → JSON Bundled)

Na Etapa 6, um script Python (`scripts/build_structures_json.py`) compilará todos os `.md` de `04-oraculos/` e `03-estruturas/` em um único JSON estático (`src/data/wasteforged-structures.json`) para carregamento instantâneo no navegador sem depender de filesystem:

```ts
export interface IWasteforgedRow {
  min: number;
  max: number;
  text: string;
  extra?: string; // 3ª coluna opcional (ex: Ranque Sugerido, Valor 1–5)
}

export interface IWasteforgedSubtable {
  slug: string;        // slug composto pela árvore de títulos (ex: "perigo-com-vida", "engenharia-perigo")
  shortSlug?: string;  // slug curto preenchido apenas quando único no arquivo
  title: string;       // título legível
  dice: string;        // "1d6" | "1d8" | "1d10" | "1d12" | "1d20" | "1d100"
  maxRoll: number;
  rows: IWasteforgedRow[];
}

export interface IWasteforgedOracleFile {
  id: string;
  path: string;        // ex: "ashes-inspired/pessoas-papeis-e-problemas" ou "estruturas/missoes/limpar-ninho"
  origem: 'ironsworn-base' | 'ashes-inspired' | 'estruturas';
  categoria?: 'missoes' | 'exploracao' | 'interacao-social';
  tipo: 'oraculo' | 'oraculo-mestre' | 'estrutura-mestre' | 'estrutura-missao' | 'estrutura-cena';
  dado: string;
  dado_bizarrices: boolean;
  subtables: IWasteforgedSubtable[];
  structureTemplate?: {
    fields: { name: string; ref: string }[];
    narrative: string;
    flowMarkdown?: string; // passos jogáveis da Estrutura (exibidos abaixo do resultado)
    weirdnessRef?: string;
  };
}
```

### Geração de Slugs Compostos (Anti-Colisão)
Para evitar colisões de subtabelas repetidas (`#### Com Vida` em *Perigo* e *Oportunidade* de `biomas-planetside.md`, ou `#### Área / Perigo / Oportunidade` em cada zona de `ruinas-derelicts.md`):
- O script mantém a pilha de cabeçalhos (`h2 → h3 → h4 → h5`) ao percorrer o Markdown e gera `slug` composto (ex.: `perigo-com-vida`, `oportunidade-com-vida`, `engenharia-perigo`, `zonas-bunker-complexo-amplo`).
- `shortSlug` só é atribuído se aquele título aparecer **exatamente uma vez** no arquivo; caso contrário, exige-se o `slug` composto.

---

## 2. Algoritmo de Resolução Recursiva (`resolveTag`)

```ts
function resolveTag(ref: string, depth = 0, ctx?: IStructureContext): IResolvedResult
```

1. **Parsing de Referência:** Regex `/\[((?:ironsworn-base|ashes-inspired|estruturas\/(?:missoes|exploracao|interacao-social))\/[a-z0-9-]+)(?:#([a-z0-9-]+))?\]/g`.
2. **Filtro de Verdades Vivas (pré-rolagem):** Se `campaign.truths` tiver *Fauna e Flora = Natureza Selvagem Comum*, redireciona chamadas de `ashes-inspired/inimigos-mutantes` para predadores comuns ou `ashes-inspired/inimigos-humanos` (com indicação discreta na UI).
3. **Localização da Subtabela:**
   - Busca `file` por `path`.
   - Se `anchor` estiver presente: busca match exato em `slug`, depois `shortSlug`, depois `slug.startsWith(anchor)` (garantindo compatibilidade com sufixos como `-1d20`).
   - Se `anchor` estiver ausente: usa a primeira subtabela não-vazia do arquivo.
4. **Rolagem Ponderada & Formatação de `row.extra`:**
   - Sorteia `r = d(subtable.maxRoll)` (`1..maxRoll`) usando `d()` de `src/lib/roll.ts`, e localiza `row` onde `row.min <= r && r <= row.max`.
   - Se `row.extra` existir e for diferente de `—`, formata como `"{row.text} ({row.extra})"`.
5. **Suporte Nativo a Shorthands Dataforged & `Role duas vezes`:**
   - `⏵Ação + Tema` → resolve `[ironsworn-base/acao-e-tema#acao] + [ironsworn-base/acao-e-tema#tema]`.
   - `⏵Descritor + Foco` → resolve `[ironsworn-base/descritor-e-foco#descritor] + [ironsworn-base/descritor-e-foco#foco]`.
   - `Role duas vezes` → executa `2×` na mesma subtabela garantindo dois índices distintos e junta com `" + "`.
6. **Recursão Segura:** Se o texto sorteado contiver outra tag `[...]`, resolve recursivamente chamando `resolveTag(innerRef, depth + 1, ctx)` até `maxDepth = 8`.
7. **Sanitização de Markdown:** Antes de interpolar um valor resolvido dentro de um **Template Narrativo** (`**{Campo}**`), remover marcadores externos de negrito (`**`), itálico isolado e setas `⏵` para evitar artefatos visuais como `****Culto Devoto****`.

---

## 3. Integração do Dado de Bizarrices *(Sem Cascata — Apenas `depth === 0`)*

Configurável no cabeçalho do Motor de Estruturas (sincronizado automaticamente com a **Verdade 13 — Bizarrices**):

| Modo | Dado | Gatilho | Probabilidade Exata |
| :--- | :---: | :---: | :---: |
| `desligado` | — | Nunca | `0%` |
| `sombrio` | `1d20` | `20` | `5%` |
| `padrao` *(Default)* | `1d10` | `10` | `10%` |
| `wild-wasteland` | `1d10` | `9–10` | `20%` |
| `anomalo` | `1d4` | `4` | `25%` |

- **Regra Crítica Anti-Cascata:** O Dado de Bizarrices é rolado **exclusivamente quando `depth === 0`** e `file.dado_bizarrices === true`. Chamadas recursivas (`depth > 0`) **nunca** rolam um segundo Dado de Bizarrices — preservando a probabilidade exata configurada (ex.: `10%` exatos por missão gerada, em vez de `52,2%` em cascata).
- Quando dispara, o Motor de Estruturas sorteia automaticamente o elemento extra de `[ironsworn-base/bizarrices-cursed-die]` ou `[ashes-inspired/mutacoes-e-anomalias]` (respeitando a `weirdnessRef` da Estrutura) e renderiza um badge destacado **`☢ BIZARRICE (Dado: X)`**.

---

## 4. Modos de Geração na UI do Stargazer

1. **Estruturas de Missão (`03-estruturas/missoes/`):** Sorteia em `estruturas/missoes/tabela-mestra`, resolve todos os campos, renderiza o parágrafo narrativo + ganchos e oferece o botão **"Assumir Propósito + Salvar no Diário"** (cria um `IProgressTrack` em `character.vows` com 1 clique).
2. **Estruturas de Exploração (`03-estruturas/exploracao/`):**
   - **Gerar Ruína Rápida (`ruina-selada`):** 3 rolagens ágeis + fluxo de 3 passos pronto para jogar.
   - **Reviravolta de Pagar o Preço (`reviravolta-pagar-o-preco`):** Botão de emergência para quando uma rolagem dá *Falha* e você quer uma mini-cena jogável imediata.
   - **Complexo Profundo:** Navegador por alas de `ironsworn-base/ruinas-derelicts` usando slugs compostos (`#engenharia-area`, `#engenharia-perigo`).
3. **Estruturas de Interação Social (`03-estruturas/interacao-social/`):**
   - **Chegada em Enclave (`chegada-em-enclave`):** Gera identidade, liderança, crise e contato nos portões + botão **"Criar Relógio de Campanha"** em `character.clocks`.
   - **Negociação e Conflito Social (`negociacao-e-conflito-social`):** Gera impasse diplomático/facção com segredo explorável e botão de ajuste de **Reputação (`-2` a `+2`)**.
4. **Gerar Encontro Combinatório:** Resolve `[ashes-inspired/inimigos-tabela-mestra#categoria-da-ameaca]` + `#tamanho-do-grupo-ranque-sugerido` (com Ranque Sugerido via `row.extra`) + `#modificador-de-perigo` + motivação específica + toggle **"Incluir Traço de Chefe/Nêmesis"**.
5. **Sintonizar Rádio do Ermo *(em `Iniciar uma Sessão`)*:** Botão dedicado de abertura de sessão que combina:
   - `1` rumor de `[ironsworn-base/assentamentos-e-faccoes#rumores]`,
   - o status atual de `1` **Relógio de Campanha** ativo da ficha (ou aviso de nova facção), e
   - `1` vinheta pré-cataclismo (música chiando, propaganda automática, alerta de tempestade ou sinal de emergência).
6. **Re-rolar Campo Individual:** Cada campo gerado exibe um botão de dado (`🎲`) para rerrolar apenas aquele trecho sem perder o restante da Estrutura.
