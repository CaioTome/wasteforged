---
id: web-stargazer-ficha
tipo: especificacao-web
versao: 3.0
---

# Especificação da Ficha — `stargazer-ptbr` Adaptado (Wasteforged)

Este documento mapeia **exatamente** quais interfaces TypeScript, stores Pinia e componentes Vue de `00.repos/stargazer-ptbr/stargazer/src/` precisam ser ajustados para rodar **Wasteforged** (usando os nomes próprios das criações personalizadas nesta fase; a higienização CC BY 4.0 de marcas registradas fica para a Etapa 6).

---

## 1. Atributos e Cabeçalho (`src/components/models.ts` & `src/i18n/`)

- **Interface existente:** `IStats` (`edge`, `heart`, `iron`, `shadow`, `wits`) — **não alterar as chaves internas** para preservar compatibilidade de save/importação com campanhas existentes.
- **Alteração apenas de rótulo (`src/i18n/pt-BR`):**
  - `edge` → **Agilidade**
  - `heart` → **Carisma** *(substitui "Coração")*
  - `iron` → **Corpo** *(substitui "Ferro")*
  - `shadow` → **Sombra**
  - `wits` → **Mente** *(substitui "Centelha / Astúcia")*
- **Propósitos (`ICharacter.vows`):** Renomear rótulos de UI de *"Votos de Ferro"* para **Propósitos**.

---

## 2. Saúde com Bloqueio de Contaminação (`ResourceTrack.vue` & `ITracks`)

Em `src/components/models.ts`, estender `ITracks` (ou `ICharacter`) com os campos de contaminação (radiação, vírus mutante, esporos ou toxinas):

```ts
export interface IContaminationTrack {
  difficulty: 1 | 2 | 3 | 4 | 5; // 1=Problemático(1m) .. 5=Épico(12m)
  boxes: number[];               // 10 caixas (0..4 marcas cada; total 40)
  blocks: number;                // 0..5 bloqueios 'X' na ponta direita da Saúde
  notes?: string;
}
```

### Comportamento da UI na Trilha de Saúde (`ResourceTrack.vue`) — Com Suporte ao Ativo `Ghoul`
- Calcular bloqueios efetivos respeitando o ativo **Ghoul** (*os 2 primeiros Bloqueios `X` não reduzem a Saúde Máxima*):
  ```ts
  const ignoredBlocks = hasActiveAsset(character, 'wasteforged-path-ghoul-filho-da-radiacao') ? 2 : 0;
  const effectiveBlocked = Math.max(0, character.contamination.blocks - ignoredBlocks);
  const effectiveMax = Math.max(0, health.max - effectiveBlocked);
  ```
- Adicionar prop opcional `blockedRight?: number` (`0..5`, vinda de `effectiveBlocked`).
- As últimas `blockedRight` caixas da direita (`5`, `4`, ...) renderizam com estilo bloqueado (`X` / ícone de biohazard/radiação) e ficam desabilitadas (`disable: true`), travando o teto efetivo em `effectiveMax`.
- Sempre que `effectiveBlocked` aumentar e `health.value > effectiveMax`, reduzir automaticamente `health.value = effectiveMax`.
- Botões de cura (`+1 Saúde`) nunca ultrapassam `effectiveMax`.

### Componente Novo: `ContaminationTrack.vue` *(baseado em `WealthTrack.vue`)*
Espelha a estrutura visual já pronta de `src/components/Tracks/WealthTrack.vue` (10 caixas + seletor de 5 ranques + botões `-` / `+` + notas), com a **escala crescente espelhada** dos Propósitos:

```ts
const CONTAMINATION_TICKS: Record<number, number> = {
  1: 1,  // Problemático (¼ caixa — água/comida contaminada)
  2: 2,  // Perigoso (½ caixa — chuva ácida / ruína úmida / arranhão)
  3: 4,  // Formidável (1 caixa — tempestade / mordida de infectado)
  4: 8,  // Extremo (2 caixas — Glowing Sea / nuvem densa de esporos)
  5: 12, // Épico (3 caixas — núcleo aberto / patógeno puro)
};
```

- **Overflow automático (`>= 40 marcas`):**
  1. Se `blocks < 5`:
     - Caso o personagem possua **Ghoul** e ainda não tenha usado *Metabolismo Irradiado* na cena, exibir modal de escolha: *"Zerar barra e recuperar `+1 Saúde` (1×/cena)"* **ou** *"Zerar barra e marcar `+1 Bloqueio (X)`"*. Em **ambos** os casos, a barra é zerada carregando o excedente (`overflow = totalTicks - 40`).
     - Caso contrário: incrementa `blocks += 1`, zera as caixas preservando `overflow` e aplica o novo teto em `health.value`.
  2. Se `blocks === 5`: exibe alerta imediato acionando **Colapso Celular** (ou **Surto Feral** com `+carisma`, se o personagem for *Ghoul*).
- **Atalhos na barra (alinhados ao movimento `Curar`):**
  - **`Curar Contaminação (-1 Bloqueio / -1 Caixa)`:** Remove `1` Bloqueio `X` (se `blocks > 0`) **ou** subtrai `4` marcas (`1` caixa) da trilha atual (se `blocks === 0`), **sem zerar** o progresso restante acumulado. Acionado após sucesso em **Curar** (ou sucesso forte automático em **Estadiar**).
  - **`Com RadAway (-1 caixa extra)`:** Opção complementar ao usar *RadAway* em campo (subtrai `4` marcas extras da barra, com opção de debitar `-1` Dose do *Químico* ou `-1 Suprimento`).
  - **Toggle `Protegido (-2 ranques)` *(Power Armor / Traje / Rad-X)*:** Ao clicar em `+`, aplica automaticamente `Math.max(0, difficulty - 2)` (ou `-3` com múltiplas proteções, mantendo mínimo `1` em fontes Épicas).

---

## 3. Espírito, Suprimentos e Ímpeto (`ITracks`)

- **Espírito (`0–5`):** Mantido 100% fiel ao *Starforged*.
- **Suprimentos (`0–5`):** Mantido 100% fiel ao *Starforged*, acrescido de atalho `-1 Suprimento` em ativos de consumo tático (*Power Armor, Armamento Pesado, Stealth Boy*).
- **Ímpeto (`-6` a `+10`):** Mantido 100% fiel ao *Starforged*.

---

## 4. Registro de Sucata, Tags e Manutenção (*Wealth & Treasure Ledger*)

O `stargazer-ptbr` já possui `IWealthTrack` (`WealthTrack.vue`) e `config.wealthTrack`. Para **Wasteforged**, evoluir a aba/bloco de Riquezas para suportar lotes, **Tags Leves de Componente** e Manutenção:

```ts
export type ScrapTag = 'mecanica' | 'eletronica' | 'quimica';

export interface IScrapEntry {
  id: string;
  name: string;         // ex: "Núcleos de Fusão", "Bolsa de Caps"
  value: 1 | 2 | 3 | 4 | 5;
  spent: number;        // 0..value (círculos riscados)
  divisible: boolean;   // true = Caps/sucata; false = item único (-1 passo ao liquidar)
  tag?: ScrapTag;       // opcional: [Mecânica] | [Eletrônica/Nuclear] | [Química/Médica] (+1 ímpeto quando combina)
}

export interface IScrapLedger {
  upkeep: number;       // 0..5 (Power Armor = 1, Comboio = 2..3)
  entries: IScrapEntry[];
  cappedBuyUsed?: boolean; // trava de 1x/Estadia (1 Valor -> +1 Suprimento)
}
```

- **Ações rápidas na UI:**
  - **Pagar Manutenção (`Upkeep`):** risca pontos equivalentes ao `upkeep` atual ao **Estadiar** e reseta `cappedBuyUsed = false`.
  - **Comprar Munição / Fusion Core (`1 Valor → +1 Suprimento`):** disponível **1× por Estadia** (`!cappedBuyUsed && supply < 5`).
  - **Liquidar Item Único (`-1 passo`):** converte uma entrada indivisível de Valor `V` em *Caps*/sucata divisível de Valor `Math.max(1, V - 1)`.
  - **Bônus de Tag (`+1 Ímpeto`):** Ao gastar um lote que possua `tag`, exibir botão rápido `+1 Ímpeto (Tag compatível)` no log.

---

## 5. Impactos (`ICharacter.impacts`) e Condições de Veículo

- **Impactos Pessoais (`src/lib/campaign.ts`):** Manter **exclusivamente os impactos oficiais de *Starforged*** (*Ferido, Abalado, Despreparado, Permanentemente Ferido, Traumatizado, Condenado, Atormentado, Endividado*), sem adicionar impactos órfãos — sequelas graves de contaminação/mutação usam **Permanentemente Ferido** e dependência química usa **Atormentado**.
- **Condições de Veículo (`ISGAsset`):**
  - `battered` → rótulo `pt-BR`: **Avariado**
  - `cursed` → rótulo `pt-BR`: **Irreparável** *(evitando confusão com o Dado de Bizarrices)*
  - `wrecked` → rótulo `pt-BR`: **Destruído**

---

## 6. Verdades do Ermo (`src/components/Truth.vue` & `ICampaign.truths`)

- Substituir o conjunto de verdades de *Starforged* pelas **13 Verdades independentes** de `01-regras/01-introducao-e-verdades.md` (permitindo 3 ou 4 opções por tópico + sub-tabelas `1d100`, com a sub-tabela de *Governos* exibida apenas na opção 3 e a sub-tabela de *Monstros Irracionais* exibida na opção *Vírus Mutante*).
- Incluir **4 botões de Predefinição Rápida**: *Ermo Retrofuturista (Fallout)*, *Quarentena Noturna (Dying Light)*, *Era das Pedras Chipadas (Horizon)* e *Realismo Sombrio*.

---

## 7. "Verdades Vivas" — Integração Automática com Ficha e Estruturas

Como **Wasteforged** é *web-only*, `campaign.truths` alimenta diretamente o comportamento do app:
- **Verdade 13 (*Bizarrices*):** Seta automaticamente `config.weirdnessMode` (`desligado`, `padrao` `10%`, ou `wild-wasteland` `20%`).
- **Verdade 8 (*Fauna e Flora = Natureza Selvagem Comum*):** Filtra automaticamente chamadas de `[ashes-inspired/inimigos-mutantes]` nas **Estruturas**, substituindo-as por predadores comuns ou bandos humanos (`[ashes-inspired/inimigos-humanos]`) para nunca quebrar o tom escolhido.
- **Verdade 2 (*Vírus Mutante*):** Quando a sub-tabela de *Monstros Irracionais* estiver ativa, adiciona automaticamente um badge de alerta noturno/contágio nos encontros mutantes gerados.
- **Verdade 3 (*A Ameaça do Cataclismo Ainda Existe*):** Exibe um badge lembrete nos movimentos de viagem (`Empreender uma Expedição`) para acionar **Suportar Contaminação (*Problemático*)** em Sucessos Fracos/Falhas ao ar livre sem proteção.

---

## 8. Mapa Hexagonal do Ermo (`ISector`, `ISectorCell`, `ERegion`)

Em vez de ocultar a aba de **Mapa de Setores** já pronta no `stargazer-ptbr`, adaptá-la para um **hexcrawl pós-apocalíptico completo**:
- **Visual:** Desativar `map.starfield` e renderizar a grade hexagonal com estética de mapa topográfico / visor retrofuturista.
- **Mapeamento de `ERegion` (sem quebrar o enum nativo):**
  - `Terminus` → **Rotas de Caravana / Fronteira Segura** *(enclaves mais frequentes, contaminação rara)*
  - `Outlands` → **Ermo Disputado / Ruínas Urbanas** *(equilíbrio clássico de saque, facções e perigos)*
  - `Expanse` → **Zona Zero / Mar Contaminado** *(contaminação ambiental constante, saques Valor `4–5` e Dado de Bizarrices ativo em `8–10`)*
- **Ícones de Célula (`ISectorCell`):** Substituir `Star / Planet / Starship / Settlement` por **Marco de Estrada / Ruína / Comboio / Enclave / Bunker Selado**.

---

## 9. Reputação de Facções (`IFaction`)

Estender `IFaction` (ou a aba de Facções/Assentamentos do `stargazer-ptbr`) com um termômetro simples de relação direta com o personagem/grupo:

```ts
export type FactionStanding = -2 | -1 | 0 | 1 | 2;
// -2 = Caçado | -1 = Hostil | 0 = Neutro | +1 = Aliado | +2 = Idolizado
```

- Exibido como badge clicável de 5 passos no card de cada facção/enclave.
- Atualizável com 1 clique ao concluir contratos de `sabotar-faccao`, `defender-assentamento` ou cenas de `negociacao-e-conflito-social`.
