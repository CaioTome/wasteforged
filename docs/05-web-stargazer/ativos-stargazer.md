---
id: web-stargazer-ativos
tipo: especificacao-web
versao: 3.0
---

# Especificação de Ativos — `stargazer-ptbr` Adaptado (Wasteforged)

**Wasteforged** usa diretamente o sistema nativo de cartas de Ativos do `stargazer-ptbr` (`src/lib/assets.ts`, `src/store/assets.ts` e `src/components/Assets/`), preservando as **6 categorias oficiais** (`Command Vehicle`, `Module`, `Support Vehicle`, `Path`, `Companion`, `Deed`).

---

## 1. Schema Oficial (`ISGAsset` em `src/components/models.ts`)

Os **16 ativos originais** estão exportados em [`02-ativos/wasteforged-assets-stargazer.json`](../02-ativos/wasteforged-assets-stargazer.json), 100% compatíveis com o importador nativo de `src/store/assets.ts`:

```ts
export interface ISGAsset {
  id?: string;              // "wasteforged-<categoria>-<slug>"
  dfId?: string;            // preservado nos ativos oficiais de Starforged / Sundered Isles
  assetTypeId?: string;
  sourceTitle?: string;     // "Wasteforged" | "Starforged" | "Sundered Isles"
  icon?: string;
  title: string;            // editável livremente na ficha (reskin livre)
  subtitle?: string;
  input?: { label: string; text: string };
  type: AssetCategoryKey;   // 'Command Vehicle' | 'Module' | 'Support Vehicle' | 'Path' | 'Companion' | 'Deed' | 'Other'
  items: { text: string; marked: boolean; input?: { label: string; text: string } }[];
  track?: { value: number; max: number; min: number };
  battered?: boolean;       // Rótulo pt-BR: "Avariado"
  cursed?: boolean;         // Rótulo pt-BR: "Irreparável"
  wrecked?: boolean;        // Rótulo pt-BR: "Destruído"
  // Extensões Wasteforged (opcionais no catálogo):
  recommended?: boolean;    // true para recomendados no pós-apocalipse; false para opcionais/reskin livre
  tacticalSupplyCost?: number; // ex: 1 para Power Armor, Armamento Pesado e Stealth Boy (gera botão rápido "-1 Supr.")
}
```

---

## 2. Catálogo Unificado, Nomes Oficiais + Toggle `Somente Recomendados`

Conforme decisão consolidada em `02-ativos/00-guia-de-ativos.md`:
1. **Carregar todos os ativos disponíveis mantendo nomes oficiais:**
   - Todos os ativos oficiais de *Starforged* (mantendo seus nomes oficiais para facilitar a transição de jogadores vindos de *Starforged*);
   - Todos os ativos oficiais de *Sundered Isles* (mantendo seus nomes oficiais);
   - Os **16 ativos originais de Wasteforged** (`02-ativos/wasteforged-assets-stargazer.json`).
2. **Filtro Toggle em `Assets.vue`:**
   - Adicionar `q-toggle` no topo do seletor de ativos: **`Somente Recomendados`** (ligado por padrão).
   - **Ligado (`true`):** exibe os 16 ativos de *Wasteforged* + todos os ativos marcados como recomendados em `02-ativos/01-ativos-originais-selecionados.md`.
   - **Desligado (`false`):** libera **todos** os ativos (incluindo *Dragão*, *Kraken*, *Cinético*, *Pirocinético*, *Necromante*), permitindo qualquer estilo de campanha (conforme a Verdade *Magia e Sobrenatural*).
3. **Renomear Livre na Ficha (`Asset.vue` / `AssetEditor.vue`):**
   - Permitir editar o `title` (e opcionalmente `subtitle`) diretamente no cartão do ativo adicionado à ficha do personagem, preservando `dfId` / `id` originais para referência.

---

## 3. Controles Específicos dos 16 Ativos de Wasteforged

| Ativo | Categoria (`type`) | Controles na UI (`Asset.vue`) |
| :--- | :--- | :--- |
| **Morador de Vault** | `Path` | Campo `input`: `Número do Vault` |
| **Ghoul (Filho da Contaminação)** | `Path` | Checkbox `Metabolismo usado nesta cena` *(1×/cena)* + hook automático `ignoredBlocks = 2` em `ResourceTrack.vue` |
| **Mutante Adaptado** | `Path` | Campo `input`: `Traço Físico Visível` |
| **V.A.T.S. (Mira Assistida)** | `Path` | Padrão (`3` habilidades) |
| **Armamento Pesado (Fat Man)** | `Path` | Botão rápido **`Disparar (-1 Suprimento)`** conectado a `character.tracks.supply` |
| **Stealth Boy** | `Path` | Botão rápido **`Ativar (-1 Suprimento)`** + checkbox `Célula Auxiliar (1×/sessão)` |
| **Químico do Ermo (Chems)** | `Path` | Medidor `track` (`0–4` **Estoque de Doses**) + checkbox `Destilaria usada nesta Estadia` *(1×/Estadia)* |
| **Devoto da Contaminação** | `Path` | Badge reativo ativo quando `blocks >= 1` ou `boxes >= 5` (`+1 Carisma`) |
| **Biônico de Sucata** | `Path` | Campo `input`: `Tipo de Implante` |
| **Voz do Ermo** | `Path` | Checkbox `Sinal de Socorro usado nesta sessão` *(1×/sessão)* + atalho para **Rádio do Ermo** |
| **Power Armor** | `Support Vehicle` | Medidor `track` (`0–5` Integridade) + `input` (`Modelo`) + condições `Avariado`/`Irreparável` + botão **`Energizar (-1 Supr.)`** + toggle `Energizada` |
| **Cão do Ermo (Dogmeat)** | `Companion` | Medidor `track` (`0–4` Saúde) + `input` (`Nome`) |
| **Domador de Mutantes** | `Companion` | Medidor `track` (`0–4` Saúde) + `input` (`Nome e Espécie`) |
| **Arco de Descontaminação** | `Module` | Botão rápido **`Curar Contaminação na Base (+1)`** (remove `1X + 2 caixas` ou `2X` em Sucesso Forte) |
| **Bancada de Armeiro** | `Module` | Padrão (`3` habilidades) |
| **Líder de Assentamento** | `Deed` | Campo `input`: `Nome do Enclave` |
