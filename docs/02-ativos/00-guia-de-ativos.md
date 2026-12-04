---
id: ativos-guia-stargazer
tipo: guia-ativos
versao: 3.0
---

# Guia de Ativos — Formato Nativo Stargazer (`ISGAsset`)

Em **Wasteforged**, o gerenciamento de Ativos acontece diretamente no **`stargazer-ptbr`** adaptado, preservando as **6 categorias oficiais** de *Ironsworn: Starforged* e *Sundered Isles* (sem categoria separada de *Talento de Combate*, pois estilos de combate pertencem a **Caminhos**).

---

## 1. Categorias Oficiais no `stargazer-ptbr`

| Categoria (`type` no JSON) | `assetTypeId` | Nome em `pt-BR` | O que entra em Wasteforged |
| :--- | :--- | :--- | :--- |
| `Path` | `Starforged/Assets/Path` | **Caminho** | Origens, mutações, profissões, perícias e estilos de combate. |
| `Companion` | `Starforged/Assets/Companion` | **Companheiro** | Cão do Ermo, fera mutada, parceiros humanos/sintéticos, robôs (Saúde `0–4`). |
| `Command Vehicle` | `Starforged/Assets/Command_Vehicle` | **Veículo de Comando** | Comboio blindado, caminhão-oficina ou base móvel (Integridade `0–5`, impactos *Avariado* / *Irreparável*). |
| `Support Vehicle` | `Starforged/Assets/Support_Vehicle` | **Veículo de Apoio** | *Power Armor* (Exotraje), moto do ermo, buggy explorador (Integridade `0–4` ou `0–5`). |
| `Module` | `Starforged/Assets/Module` | **Módulo** | Upgrades de veículo/base (*Arco de Descontaminação*, *Bancada de Armeiro*, *Enfermaria*, *Oficina*). |
| `Deed` | `Starforged/Assets/Deed` | **Feito** | Conquistas de campanha (*Colono*, *Líder de Assentamento*, *Sobrevivente*, *Coorte*). |

---

## 2. Schema JSON (`ISGAsset`) para Importação Direta

O arquivo [`wasteforged-assets-stargazer.json`](wasteforged-assets-stargazer.json) segue exatamente a interface `ISGAsset` de `stargazer-ptbr/stargazer/src/components/models.ts` e pode ser carregado imediatamente pelo menu **Carregar Ativos Personalizados** no aplicativo:

```json
{
  "id": "wasteforged-path-morador-de-vault",
  "assetTypeId": "Starforged/Assets/Path",
  "sourceTitle": "Wasteforged",
  "recommended": true,
  "title": "Morador de Vault (Vault Dweller)",
  "subtitle": "Caminho de Origem",
  "type": "Path",
  "input": { "label": "Número do Vault", "text": "" },
  "items": [
    { "text": "Habilidade 1...", "marked": true },
    { "text": "Habilidade 2...", "marked": false },
    { "text": "Habilidade 3...", "marked": false }
  ],
  "track": { "value": 5, "max": 5, "min": 0 }
}
```

---

## 3. Filtro "Recomendados vs. Todos" e Nomes no Site

Na adaptação do `stargazer-ptbr`, **todos** os ativos oficiais de *Starforged* e *Sundered Isles* são importados mantendo seus **nomes oficiais** (facilitando a transição para quem vem de *Starforged*), junto com as **16 criações originais de Wasteforged**, controlados por um **botão de alternância (*toggle*)**:
- **Modo Recomendados (Ativo por padrão):** Mostra os ativos que encaixam diretamente no pós-apocalipse clássico + todas as **16 criações originais de Wasteforged**.
- **Modo Todos (Livre / Reskin):** Libera também ativos sobrenaturais, psíquicos, náuticos ou espaciais (ex.: *Dragão*, *Kraken*, *Cinético*, *Pirocinético*).
- **Renomear Livre na Ficha:** O jogador pode **renomear qualquer ativo** diretamente na sua ficha (ex.: *Dragão → Fera Alada Mutante*, *Cinético → Psíquico Mutante*) caso deseje adaptar o nome à sua campanha.

## 4. Organização das Duas Listas

1. **[`01-ativos-originais-selecionados.md`](01-ativos-originais-selecionados.md):** Catálogo **completo** dos ativos de *Starforged* e *Sundered Isles*, classificados entre **`Recomendado`** e **`Opcional (Reskin Livre)`** para alimentar o filtro do site.
2. **[`02-ativos-criacoes-wasteforged.md`](02-ativos-criacoes-wasteforged.md):** Lista das **16 criações originais** de **Wasteforged** (também exportadas em [`wasteforged-assets-stargazer.json`](wasteforged-assets-stargazer.json)).
