---
id: web-stargazer-relatorio-playtest
tipo: relatorio
versao: 3.0
---

# Relatório de Validação Matemática das Adições — Wasteforged (Etapa 5)

> **Escopo:** O motor base (`1d6 + stat vs 2d10`, Trilhas de Progresso, Combate, Expedições e Recuperação) já foi amplamente testado por Shawn Tomkin em *Ironsworn: Starforged* e *Sundered Isles*. Esta validação audita **exclusivamente a matemática das mecânicas adicionadas ou alteradas por Wasteforged**:
> 1. **Trilha de Radiação (`10 caixas / 40 marcas`) + Bloqueios de Saúde Máxima (`X`)**
> 2. **Economia de Sucata (`Valor 1–5` / *Upkeep*) + Consumo Tático de Suprimentos (*Power Armor*, *Fat Man*, *Stealth Boy*)**
> 3. **Fármacos de Combate (*Chems*: *Jet / Psycho / Buffout*)**
> 4. **Dado de Bizarrices (*Wild Wasteland / Cursed Die*)**
> 5. **Exploits e Bônus dos Ativos Originais (especialmente *Ghoul*)**

---

## 1. Validação da Trilha de Radiação — Bug Crítico Detectado e Corrigido

### O Bug Encontrado na v2.0
Na versão anterior de `01-regras/03-radiacao-sucata-e-bizarrices.md`, a Trilha de Radiação herdava literalmente a tabela decrescente das trilhas de Juramento/Combate (*Problemático = 3 caixas*, *Perigoso = 2 caixas*, *Formidável = 1 caixa*, *Extremo = 2 marcas*, *Épico = 1 marca*).

Como **encher a barra de Radiação é negativo** (bloqueia Saúde Máxima), a tabela ficava **matematicamente invertida**:
- Beber água suja (*Problemático*, 12 marcas) matava o personagem **12× mais rápido** que um reator vazando (*Épico*, 1 marca) e **3× mais rápido** que atravessar o *Glowing Sea* (*Formidável*, 4 marcas).
- A regra de proteção (*Power Armor / Rad-X* = `-2 ranques`) apontava na direção oposta ao resto do sistema.

### Comparação das Escalas Crescentes Corrigidas (`10 caixas = 40 marcas`)

Testamos duas escalas crescentes (onde *Problemático* é o mais leve e *Épico* o mais letal):

| Ranque | Escala A (`1/2/4/8/12` marcas) | Exposições / `1X` (A) | **Escala B — Adotada (`2/4/8/12/16` marcas)** | **Exposições / `1X` (B)** |
| :--- | :---: | :---: | :---: | :---: |
| **Problemático** *(Leve)* | `1 marca` | 40 | **`2 marcas`** *(½ caixa)* | **20** |
| **Perigoso** *(Moderado)* | `2 marcas` | 20 | **`1 caixa`** *(4 marcas)* | **10** |
| **Formidável** *(Severo)* | `1 caixa` *(4m)* | 10 | **`2 caixas`** *(8 marcas)* | **5** |
| **Extremo** *(Intenso)* | `2 caixas` *(8m)* | 5 | **`3 caixas`** *(12 marcas)* | **~3–4** |
| **Épico** *(Letal)* | `3 caixas` *(12m)* | ~3–4 | **`4 caixas`** *(16 marcas)* | **~2–3** |

### Simulação de 3 Cenários de Campo (Sem Proteção vs. *Power Armor* / *Rad-X* `-2 ranques`)

| Cenário Simulado | Escala A (Sem Prot.) | **Escala B (Sem Prot.)** | **Escala B (Com PA / *Rad-X*)** | **Escala B (Sem Prot. + 1 *RadAway*)** |
| :--- | :---: | :---: | :---: | :---: |
| **Expedição Comum** *(2× Prob, 2× Perig, 1× Form)* | `10m` (`0X`) | **`20m` (`0X` — 5/10 caixas)** | `2m` (`0X`) | `0m` (`0X`) |
| **Ruína Irradiada** *(2× Perig, 4× Form, 2× Extr)* | `36m` (`0X`) | **`64m` (`1X` + 6/10 caixas)** | `16m` (`0X`) | `4m` (`0X`) |
| ***Glowing Sea* / Reator** *(4× Extr, 2× Épic)* | `56m` (`1X`) | **`80m` (`2X` — Saúde Máx = 3)** | `24m` (`0X` — 6/10 caixas) | `20m` (`1X`) |

### Veredito & Correção Aplicada
- A **Escala A** era branda demais: permitia atravessar uma ruína inteira irradiada (8 exposições, incluindo 2 Extremas) **sem perder 1 único ponto de Saúde Máxima (`0X`)**.
- A **Escala B (`2 / 4 / 8 / 12 / 16` marcas)** acerta o ponto exato de tensão de *Fallout*:
  - Expedições comuns sobem a barra até metade (criando necessidade de *RadAway* antes da próxima saída);
  - Ruínas quentes sem proteção custam `1X` (que `1 RadAway` resolve);
  - Entrar no *Glowing Sea* sem *Power Armor* ou *Rad-X* custa `2X` rapidamente (Saúde Máxima cai de `5` para `3`), enquanto usar *Power Armor* ou *Rad-X* torna a travessia viável (`0X`, 6/10 caixas).
- **Trava Anti-Exploit no Ativo *Ghoul* (`Metabolismo Irradiado`):** Adicionado limite explícito de **`1× por cena`** (e não aplicável em *Colapso Celular*) para impedir cura infinita fora de combate junto a barris radioativos.
- **Status:** Corrigido em `01-regras/03-radiacao-sucata-e-bizarrices.md`, `01-regras/04-movimentos.md`, `02-ativos/02-ativos-criacoes-wasteforged.md` e `02-ativos/wasteforged-assets-stargazer.json`.

---

## 2. Validação Econômica — Suprimentos (`0–5`), Consumo Tático e Sucata (`Valor 1–5`)

Simulação Monte Carlo de **5.000 campanhas × 10 missões** (50.000 expedições por perfil), considerando desgaste natural de viagem (`~1,35 Suprimento/missão`), ganho médio de Sucata por contrato + saque, pagamento de *Upkeep* e recuperação em **Fazer Escala** (`+coração = +2`, Sucesso Forte/Fraco escolhendo *Reabastecer* `+2 Suprimentos`):

| Perfil de Personagem | Só *Fazer Escala* (`Supr = 0`) | Conversão 1:1 Ilimitada (`Supr = 0`) | **Modelo Adotado: *Fazer Escala* + Compra Capada `1×/Escala` (`Supr = 0`)** | Supr. Médio (Adotado) | Calote *Upkeep* (Adotado) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Andarilho Leve** *(0 tático, Upkeep 0)* | `9,3%` | `0,0%` *(quebra escassez)* | **`0,1%`** *(sobra Sucata p/ Módulos)* | `4,83` | `0,0%` |
| ***Power Armor* Padrão** *(1 tático, Upkeep 1)* | `69,1%` *(punitivo)* | `39,2%` *(zera Sucata)* | **`17,5%`** *(tensão justa ~1/6 missões)* | `3,65` | `0,0%` |
| ***PA* + *Fat Man* / *Stealth Boy*** *(2 tático, Upkeep 1)* | `87,0%` | `76,6%` | **`77,7%`** *(impede spam todo turno)* | `2,32` | `0,0%` |
| **Comboio Pesado + *PA*** *(2 tático, Upkeep 2)* | `87,1%` | `83,5%` | **`78,5%`** *(exige contratos maiores)* | `2,06` | `6,1%` |

### Veredito & Correção Aplicada
1. **Sem compra direta**, sustentar uma *Power Armor* (`-1 Suprimento` de *Fusion Core* por expedição + desgaste natural) fazia o jogador zerar Suprimentos em **69,1%** das missões — punitivo demais.
2. **Com conversão direta 1:1 ilimitada**, a escassez de Suprimentos desaparecia completamente (`0,0%` de falta, média `5,00`) para personagens leves.
3. **Solução Adotada (Melhor Equilíbrio):** Manter o modelo fiel de *Sundered Isles* (**Permissão Narrativa + *Upkeep***) acrescido de uma **Compra Direta Limitada ao Fazer Escala** (`1` ponto de Valor em Sucata → `+1 Suprimento`, **máximo `1×` por Escala**):
   - Viabiliza *Power Armor* com tensão saudável (`17,5%` de missões no limite);
   - Mantém o teto tático contra spam de *Fat Man* + *Stealth Boy* (`77,7%` se disparar toda missão — obrigando o jogador a reservar ogivas para chefes/emergências).
- **Status:** Atualizado em `01-regras/03-radiacao-sucata-e-bizarrices.md`, `01-regras/04-movimentos.md`, `03-fluxogramas/03-assentamentos-e-faccoes.md` e `05-web-stargazer/ficha.md`.

---

## 3. Validação de Fármacos de Combate (*Chems*: *Jet / Psycho / Buffout*)

Cálculo exato no motor `1d6 + stat vs 2d10` (600 combinações por modificador) comparando o bônus `+1` do fármaco contra o risco de **Falha / Falha Crítica** (que dispara `-1 Espírito` + risco do impacto **Viciado**):

| Atributo Base → Sob *Chem* | Ganho em Sucesso Forte/Crítico | Ganho em Acerto Total | Risco de Colateral (Falha %) | Avaliação |
| :---: | :---: | :---: | :---: | :--- |
| `+1` → **`+2`** | `+8,00%` *(15,2% → 23,2%)* | `+12,00%` *(54,8% → 66,8%)* | **`33,17%`** *(1 em 3)* | Alto risco/recompensa em desespero |
| `+2` → **`+3`** | `+10,00%` *(23,2% → 33,2%)* | `+10,00%` *(66,8% → 76,8%)* | **`23,17%`** *(~1 em 4)* | Trade-off tático ideal |
| `+3` → **`+4`** | `+12,00%` *(33,2% → 45,2%)* | `+8,00%` *(76,8% → 84,8%)* | **`15,17%`** *(~1 em 7)* | Forte para especialistas, mas nunca livre de risco |

- **Veredito:** **Aprovado sem ajustes.** A curva cria o comportamento dramático exato de *Fallout*: quanto mais desesperado o personagem, maior a chance de dependência; mesmo especialistas pagam preço real ao abusar de *Chems* repetidamente.

---

## 4. Validação do Dado de Bizarrices (*Wild Wasteland / Cursed Die*)

Distribuição binomial para uma sessão típica de **8 rolagens** (`1` contrato gerado + `7` oráculos de cena/local/encontro):

| Configuração (Verdade *Bizarrices*) | Chance / Rolagem | Média por Sessão | Chance de ≥ 1 Evento | Chance de ≥ 2 Eventos |
| :--- | :---: | :---: | :---: | :---: |
| **Realismo Sombrio** (`1d20 = 20`) | `5%` | `0,40` | `33,7%` | `5,7%` |
| **Padrão Fallout** (`1d10 = 10`) | `10%` | **`0,80`** | **`57,0%`** | **`18,7%`** |
| ***Wild Wasteland*** (`1d10 = 9–10`) | `20%` | `1,60` | `83,2%` | `49,7%` |
| **Zona Anômala** (`1d4 = 4`) | `25%` | `2,00` | `90,0%` | `63,3%` |

- **Veredito:** **Aprovado sem ajustes.** O padrão `1d10 = 10` entrega em média ~1 momento bizarro memorável a cada 1–2 sessões sem virar paródia; o modo *Wild Wasteland* (`9–10`) dobra a dose exatamente como esperado.

---

## 5. Checklist de Auditoria Estrutural (Fim da Etapa 5)

- **Consistência de JSON (`02-ativos/wasteforged-assets-stargazer.json`):** 12 ativos válidos no schema `ISGAsset`, sincronizados com nomes oficiais de *Fallout* (para higienização CC BY 4.0 na Etapa 6).
- **Referências cruzadas de Oráculos:** `131` tags `[pasta/arquivo#subsecao]` verificadas com **`0` quebradas**.
- **Especificação `stargazer-ptbr` (`05-web-stargazer/`):** Alinhada diretamente aos tipos reais de `00.repos/stargazer-ptbr/stargazer/src/components/models.ts` (`IStats`, `ITracks`, `IWealthTrack`, `ISGAsset`, `ICampaign`) e componentes (`ResourceTrack.vue`, `WealthTrack.vue`, `Assets.vue`).
- **Próximo Marco:** **Etapa 6** — criar o repositório Git dedicado, realizar a limpeza de marcas registradas para CC BY 4.0 e implementar no `stargazer-ptbr`.

---

## 6. Adendo de Revisão Pós-Etapa 5 (Ajustes do Autor + Auditoria Crítica)

Após a revisão integral pelo autor e auditoria crítica de game design, foram consolidadas as seguintes atualizações sobre o relatório original:

1. **Escala Espelhada de Contaminação (`1 / 2 / 4 / 8 / 12` marcas):** Por decisão de design do autor para maximizar a intuitividade na mesa, a **Trilha de Contaminação** (substituindo *Radiação*, abrangendo também vírus mutante, esporos e toxinas) passou a usar o **espelho exato** da escala de **Propósitos** (*Problemático = 1 marca; Perigoso = 2 marcas; Formidável = 1 caixa; Extremo = 2 caixas; Épico = 3 caixas*). O ritmo mais gradual se equilibra com a nova regra de descontaminação em **`Curar`**, que remove apenas **`1` caixa/bloqueio de Contaminação sem zerar o progresso restante acumulado** (exigindo `+carisma` em clínica), mantendo tensão persistente entre expedições sem picos abruptos.
2. **Remoção de Impactos Órfãos:** Os impactos `Irradiado`, `Mutado` e `Viciado` foram removidos em favor dos impactos nativos de *Starforged* (**Permanentemente Ferido** para sequelas/mutações severas e **Atormentado** para dependência química de *Chems*).
3. **Correção do Dado de Bizarrices (`depth === 0`):** A auditoria detectou que encadear até 7 arquivos com `dado_bizarrices: true` em uma missão inflava a probabilidade real de `10%` para `52,2%` (`1 - 0,9^7`). O **Motor de Estruturas** (`especificacao-estruturas.md`) agora restringe a rolagem exclusivamente à chamada raiz (`depth === 0`), restaurando a curva validada na Seção 4 acima.
4. **Fechamento de Exploits nos Ativos & Expansão para 16 Criações:**
   - **`Power Armor`:** Conectada à sua trilha de Integridade (`0–5`) via `Resistir a Danos` (removendo a imunidade passiva infinita a dano `-1`) e `Jetpack` limitado a sucesso forte em *Ganhar Terreno / Reagir Sob Fogo* + `+2 marcas`.
   - **`V.A.T.S.` e `Armamento Pesado`:** Padronizados com a terminologia oficial (`+2 marcas` vs. `marque progresso mais uma vez`), eliminando combos de one-shot em chefes.
   - **`Ghoul`:** Corrigida a redação para sempre zerar a barra ao completar 10 caixas, explicitado o escalonamento de bloqueios a partir do 3º `X` (`4 / 3 / 2` Saúde Máxima), integrado o hook `ignoredBlocks = 2` em `ficha.md` e adicionada a regra de **Surto Feral** (`+carisma`).
   - **`Químico do Ermo` e `Fármaco de Combate`:** Adicionada trilha nativa `Estoque de Doses (0–4)` limitada a `1× por Estadia` (`1 Valor → +2 Doses`, fechando o bypass da compra limitada `1× por Estadia`) e corrigido o rebote químico obrigatório no fim da cena ou 1ª Falha (eliminando o `+2 Ímpeto` sem risco).
   - **4 Novos Arquétipos:** Adicionados *Devoto da Contaminação*, *Biônico de Sucata*, *Voz do Ermo* e *Domador de Mutantes* (totalizando **16 ativos originais** validados em `wasteforged-assets-stargazer.json`).
5. **Unificação Conceitual:** Fluxogramas e geradores de missão foram fundidos em **`03-estruturas/`** (dividido em `missoes/`, `exploracao/` e `interacao-social/`), `Fazer Escala / Hospedar-se` padronizado para **`Estadiar`** (`+ Reconfortar`), atributos renomeados para **`Carisma / Corpo / Mente`** e **`Juramento`** renomeado para **`Propósito`**.
