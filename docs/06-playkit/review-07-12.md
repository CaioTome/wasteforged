# Relatório de Auditoria de Regras e Ergonomia — Playkit Universal vs. *Sundered Isles*

**Data:** 07/12/2026  
**Arquivos comparados:**
- **Playkit Universal (PT-BR):** [`playkit-universal-ptbr.html`](playkit-universal-ptbr.html) (20 páginas A4 — capa, 9 págs. de movimentos e 10 fichas/planilhas)
- **Referência Oficial (*Sundered Isles*):** `sundered-isles-playkit.pdf` (15 páginas Letter — capa, 9 págs. de movimentos e 5 fichas/planilhas), com verificação cruzada no Livro Base de *Sundered Isles* (págs. 17–30) e no Playkit original de *Ironsworn: Starforged*.

---

## 1. Resumo Executivo

A estrutura geral e a grande maioria dos **56 movimentos** em `playkit-universal-ptbr.html` estão bem traduzidas e mecanicamente fiéis (atributos, bônus `+1/+2`, custos de sofrimento `-1/-2/-3`, recompensas de legado, desafios de cena e relógios).

Contudo, a auditoria linha por linha confirmou sua suspeita: **existem 6 problemas mecânicos / regras incorretas ou incompletas** — concentrados principalmente na adaptação do medidor de **`Carga` (*Hold*)**, em **tabelas herdadas da versão antiga de *Starforged*** que foram alteradas em *Sundered Isles*, na troca indevida de *"tripulantes"* por *"aliados"* em *Reparar*, e na omissão da regra de **Ímpeto Negativo** no resumo de rolagens.

Abaixo está o levantamento completo dividido por gravidade:
1. **Erros de Regra e Inconsistências Mecânicas** (afetam diretamente o jogo e devem ser corrigidos);
2. **Divergências entre *Starforged* e *Sundered Isles*** (mudanças de faixas `d100` e categorias);
3. **Diferenças nas Fichas, Planilhas e Adaptações Universais** (o que mudou intencionalmente ou ficou de fora);
4. **Diagnóstico e Novas Propostas para a Página de Ativos (Pág. 11)** (análise ergonômica das linhas atuais + modelo caderno e 3 alternativas práticas).

---

## 2. Erros de Regra e Inconsistências Mecânicas (Alta Prioridade)

### 2.1. `SACRIFICAR RECURSOS` (Pág. 6) — Regra incorreta quando `Carga` (*Hold*) chega a `0`

- **Como está no HTML (`playkit-universal-ptbr.html`, Pág. 6):**
  > *"Se seus suprimentos se esgotarem (reduzidos a 0), marque **despreparado** **(se a carga chegar a 0, os estoques do veículo se esgotam)**. Quando sofrer perda de recursos já esgotado, aplique o custo a outro movimento de sofrimento."*
- **Regra oficial em *Sundered Isles* (Playkit, Pág. 7 + Livro Base, Pág. 27 — *Marking Unprepared*):**
  > *"If your supply is exhausted (reduced to 0), mark **unprepared**. When you suffer a loss of resources while unprepared, envision how this causes you hardship and apply the cost to a different suffer move."*  
  > *(Livro Base, p. 27): "Since hold supply and equipped supply are tracked separately, **each has its potential to make you unprepared. If either meter falls to zero, suffer the unprepared impact. If both fall to zero, mark the second unprepared as an extra impact.**"*
- **Qual é o erro:**
  1. O parêntese `(se a carga chegar a 0, os estoques do veículo se esgotam)` dá a entender que zerar a **`Carga`** **não** marca o impacto **`Despreparado`**, apenas esgota narrativamente os estoques. Na regra oficial de *Sundered Isles*, **zerar `Carga` marca `Despreparado` normalmente** (reduzindo o Ímpeto Máximo/Reinício), e se *Suprimentos* e *Carga* zerarem ao mesmo tempo, marca-se um **segundo** `Despreparado` em *Outros Impactos*.
  2. Foi omitida a instrução narrativa *"imagine como isso lhe causa adversidade e"* (*"envision how this causes you hardship and"*).
- **Sugestão de correção:**
  > *"Se seus suprimentos (ou sua carga, se usar estoques de veículo) chegarem a 0, marque **despreparado** (se ambos chegarem a 0, marque um segundo impacto **despreparado**). Quando sofrer perda em um recurso já esgotado, imagine como isso lhe causa adversidade e aplique o custo a outro movimento de sofrimento."*

---

### 2.2. `REABASTECER` (Pág. 7) — Duas falhas mecânicas na interação com `Carga`

- **Como está no HTML (Pág. 7):**
  > - Gatilho 5: *"✴ Se estiver usando carga, equipar-se com ela: Role +carga"*
  > - Sucesso forte (1ª opção): *"✴ Se estiver **despreparado**, apague o impacto e receba +1 de suprimentos. Caso contrário, receba +2 de suprimentos (ou de carga, se abastecer o veículo)."*
- **Regra oficial em *Sundered Isles* (Playkit, Pág. 8 + Livro Base, Págs. 26–27):**
  > - Gatilho 5: *"✴ Gear up from your ship’s stores: Roll +supply (hold)"*
  > - Sucesso forte: *"✴ If you are unprepared, clear the impact and take +1 supply. Otherwise, take +2 supply."*
- **Quais são os dois problemas mecânicos no HTML:**
  1. **Ambiguidade de "autoabastecimento" de Carga:** Da forma como está redigido, um jogador pode achar que pode escolher *"equipar-se com ela: Role +carga"* e depois escolher *"receba +2 de carga"*. Na regra oficial (Livro Base, p. 27, *Drawing Equipped Supply from Hold Supply*), rolar `+carga` serve **exclusivamente para transferir recursos do veículo para os seus `Suprimentos` pessoais** (em sucesso forte, você ganha `+suprimentos` sem gastar carga; em sucesso fraco, o custo natural é sofrer `-1 de carga` via *Sacrificar Recursos*). Para aumentar a `Carga` do veículo, você precisa obter recursos de uma fonte externa (`+coração`, `+ferro`, `+sombra` ou `+centelha`).
  2. **Limpeza de `Despreparado` na Carga:** O HTML adicionou `(ou de carga, se abastecer o veículo)` apenas na frase do `+2`, mas esqueceu na frase do `+1`. Se a `Carga` do veículo estava em `0` (causando `Despreparado`) e o jogador reabastece o veículo, ele deve apagar um impacto `Despreparado` e receber **`+1 de carga`** (e não `+1 de suprimentos` nem `+2 de carga`).
- **Sugestão de correção:**
  > - Gatilho 5: *"✴ Equipar-se pessoalmente a partir dos estoques do veículo: Role +carga (recupera apenas suprimentos pessoais)"*
  > - Sucesso forte (1ª opção): *"✴ Se o recurso abastecido estiver esgotado (**despreparado**), apague esse impacto e receba +1 de suprimentos (ou +1 de carga, ao abastecer o veículo). Caso contrário, receba +2 de suprimentos (ou +2 de carga)."*

---

### 2.3. `CONFERIR EQUIPAMENTO` (Pág. 2) — Omissão inconsistente de `+carga`

- **Como está no HTML (Pág. 2):**
  > *"Quando você verificar se possui um item ou recurso específico e útil, role +suprimentos."*
- **Regra oficial em *Sundered Isles* (Playkit, Pág. 3 + Livro Base, Pág. 26):**
  Em *Sundered Isles*, os movimentos *Check Your Gear*, *Set a Course* e *Sacrifice Resources* escrevem apenas `supply` porque a regra geral da pág. 26 estabelece que **qualquer menção a `supply` usa Suprimentos Pessoais em escala individual ou Carga (`Hold`) nos estoques do veículo** (a tabela da pág. 26 cita explicitamente *Check Your Gear* usando *Hold Supply* ao procurar algo nos estoques do navio).
- **Por que gera erro no HTML:** Como o HTML optou por explicitar `(ou +carga...)` em *Traçar um Curso*, *Sacrificar Recursos*, *Reabastecer* e *Reparar*, deixar *Conferir Equipamento* **sem** `(ou +carga, se verificar os estoques do veículo)` faz parecer que essa opção é proibida nesse movimento.

---

### 2.4. `REPARAR` (Pág. 7) — Erro em *"ou aliados"* (em vez de *tripulantes/equipe*) e escopo de `Sacrificar Recursos`

- **Como está no HTML (Pág. 7):**
  > - *"✴ Fizer seus próprios reparos ou instruir companheiros **ou aliados** a fazer reparos: Role +centelha"*
  > - *"Além disso, se você fizer seus próprios reparos, pode usar Sacrificar Recursos (-suprimentos, ou -carga se estiver usando carga) e trocar cada -1 por 1 ponto de reparo extra (até 3 pontos)."*
- **Regra oficial em *Sundered Isles* (Playkit, Pág. 8):**
  > - *"✴ Make your own repairs, or direct companions **or crewmembers** to make repairs: Roll +wits"*
  > - *"Additionally, if you make your own repairs, you may **Sacrifice Resources (hold)** and exchange each -1 of supply for 1 extra repair point (up to 3 points)."*
- **Diferenças / Erros identificados:**
  1. **Erro conceitual em `"aliados"` (*allies*):** No vocabulário técnico de *Ironsworn / Starforged / Sundered Isles*, **Aliado (*Ally*)** significa exclusivamente **outro Personagem Jogador (PJ)** (nunca PdMs). Se outro PJ faz o reparo, ele mesmo faz o movimento *Reparar* com os atributos dele (e você pode usar *Ajudar um Aliado*). O texto original de *Sundered Isles* diz **`crewmembers`** (**membros da tripulação / equipe** — isto é, PdMs sob seu comando). *(Nota: nem em Starforged existia "aliados" aqui; Starforged dizia apenas "direct a companion").*
  2. **Diferença no recurso sacrificado (`hold` vs. `suprimentos`):** Em *Sundered Isles* estrito, pontos extras de reparo só podem ser comprados sacrificando **`Carga` (`hold`)** (peças e materiais pesados do veículo), não *Suprimentos* pessoais. *(Observação: no Playkit Universal, manter `-suprimentos` quando não houver veículo/carga — ex.: reparar um dispositivo, armadura ou companheiro mecânico a pé — é uma boa adaptação universal, mas convém deixar claro: `-carga` para veículos, ou `-suprimentos` para equipamentos pessoais/companheiros).*

---

### 2.5. `RESISTIR A DANOS` (Pág. 6) — Tabela `d100` antiga de *Starforged* (regra diferente na faixa `11–25` e alvos errados em `1–10` e `71–85`)

O cabeçalho e os resultados do movimento em `playkit-universal-ptbr.html` usam a versão de *Sundered Isles* (*"Controle de danos"* / *"Segurar firme"*), **mas a tabela `d100` inteira foi copiada da versão antiga de *Starforged***, ignorando três revisões mecânicas importantes feitas em *Sundered Isles*:

| Faixa | *Sundered Isles Playkit* (PDF, Pág. 7) | *Playkit Universal* (HTML, Pág. 6 — texto de *Starforged*) | Impacto da Diferença |
| :---: | :--- | :--- | :--- |
| **1–10** | *"Immediate catastrophic destruction or sinking. **You and your allies** must Endure Harm or Face Death, as appropriate."* | *"Destruição catastrófica imediata. **Todos a bordo** devem usar Suportar Ferimentos ou Encarar a Morte, conforme apropriado."* | **Médio:** *Sundered Isles* corrigiu *"Todos a bordo"* para **"Você e seus aliados"**, pois PdMs passageiros/tripulantes não fazem movimentos de PJ. |
| **11–25** | *"Destruction or sinking is imminent and unavoidable. **All aboard must find a way to safety.**"* | *"A destruição é iminente e inevitável. **Se você não tiver meios ou intenção de escapar, use Suportar Ferimentos ou Encarar a Morte, conforme apropriado.**"* | **Alto (Mudança de regra):** *Sundered Isles* removeu o gatilho imediato de *Encarar a Morte / Suportar Ferimentos*, transformando `11–25` em uma cena de evacuação/fuga. |
| **41–55** | *"...obtain **crucial parts or materials**."* | *"...obter **uma peça de reposição crucial**."* | **Baixo:** *Sundered Isles* ampliou para peças ou materiais. |
| **56–70** | *"The vehicle is **crippled**."* | *"O veículo está **incapacitado ou fora do seu controle**."* | **Baixo:** Redação mais enxuta em *Sundered Isles*. |
| **71–85** | *"Those aboard bear the brunt of the damage. **You and your allies** must make the Endure Harm, Endure Stress, or Companion Takes a Hit move, suffering a serious (-2) cost."* | *"É uma viagem turbulenta. **Todos a bordo** devem fazer o movimento Suportar Ferimentos, Suportar Estresse ou Companheiro Sofre Dano, sofrendo um custo sério (-2)."* | **Médio:** Mesma correção de gatilho: apenas **você e seus aliados (PJs)** fazem o movimento de sofrimento (`-2`). |
| **86–95** | *"You’ve lost **gear, cargo, or provisions**. Sacrifice Resources (-2)."* | *"Você perdeu **combustível, energia ou carga**. Sacrificar Recursos (-2)."* | **Médio (Temático):** O HTML manteve *"combustível, energia"* (sci-fi de *Starforged*); *"equipamentos, carga ou provisões"* de *Sundered Isles* é muito mais universal. |

---

### 2.6. Quadro `ROLAGENS, RESULTADOS DUPLOS E ÍMPETO` (Pág. 2) — Omissão do Ímpeto Negativo e termo `"zerar"` enganoso

Esse quadro foi criado no HTML (não existe no PDF de *Sundered Isles*) para resumir a mecânica central do sistema, mas apresenta dois problemas:

1. **Omissão completa da regra de Ímpeto Negativo:**  
   Logo acima, em *Termos Comuns → Movimento de Progresso*, o texto cita *"e não é afetado por ímpeto negativo"*. Porém, o quadro de resumo **não explica o que o ímpeto negativo faz nas rolagens de ação**!  
   - *Regra oficial ausente:* **Quando seu ímpeto for negativo (de `-1` a `-6`) e seu dado de ação (`1d6`) mostrar um número igual ao valor absoluto desse ímpeto (ex.: ímpeto `-4` e dado de ação `4`), você deve cancelar o dado de ação (ele passa a valer `0`).**
2. **Uso impróprio do verbo `"zerar"` ao Queimar Ímpeto:**  
   O HTML diz: *"você pode **zerar** para o valor de reinício"*. Como o valor de reinício padrão é **`+2`** (ou `+1` com 1 impacto, e só vira `0` com 2+ impactos), a palavra *"zerar"* induz jogadores novos a colocarem o marcador no `0` em vez de **redefinir** para o valor de `REINÍCIO`.

---

## 3. Divergências Estruturais e de Tabelas (*Starforged* vs. *Sundered Isles*)

### 3.1. `AVANÇAR` (Pág. 8) vs. `ADVANCE` (PDF, Pág. 9) — Categoria `Veículo de Comando`
- **No PDF de *Sundered Isles* (Pág. 9):** Lista apenas **5 categorias** (*Module, Support Vehicle, Path, Companion, Deed*), omitindo *Command Vehicle*. Isso foi um esquecimento editorial do próprio playkit de *Sundered Isles* ao reaproveitar o texto de *Starforged* (onde a nave espacial inicial era gratuita e não tinha melhorias compráveis), pois o Livro Base de *Sundered Isles* (p. 18) afirma explicitamente que o ativo `FLAGSHIP` (*Command Vehicle*) é comprado e aprimorado com XP ao fazer *Advance*.
- **No HTML (Pág. 8):** Lista **6 categorias**, incluindo **`✴ Veículo de Comando: Adquira ou melhore seu veículo principal ou base`**.
- **Conclusão:** **Manter como está no HTML** — o Playkit Universal está mais consistente com o Livro Base do que o próprio PDF de referência.

### 3.2. Faixas `d100` em `FAZER UMA DESCOBERTA` e `ENFRENTAR O CAOS` (Pág. 4 vs. PDF, Pág. 5)
- **No PDF de *Sundered Isles* (Pág. 5):** Ambas as tabelas possuem **20 linhas**:
  - *Make a Discovery:* 19 entradas (`4%–5%`) + **`91–100 Roll twice` (`10%`)**.
  - *Confront Chaos:* **20 faixas uniformes de `5%` exatos** (`1–5`, `6–10`, ..., `96–100`).
- **No HTML (Pág. 4):** As duas tabelas foram esvaziadas para uso universal, mas mantiveram as **23 faixas irregulares de *Starforged*** (`1–4` [4%], `5–9` [5%], `10–12` [3%], `13–17` [5%], `18–20` [3%], ..., `97–100 Role duas vezes` [4%]).
- **Impacto:** Para tabelas em branco onde o jogador escreve resultados próprios, pesos quebrados de `3%`, `4%` e `5%` não têm razão mecânica (eles só existiam em *Starforged* para balancear entradas sci-fi específicas) e reduzem a chance de *Role duas vezes* de `10%` para `4%`.  
  *(Atenção: como seu documento `completar.md` de Fallout 4 já foi escrito com 23 linhas casadas com essas faixas atuais, só vale alterar a Pág. 4 para `20 × 5%` se quiser atualizar `completar.md` junto).*

### 3.3. `EMPREENDER UMA EXPEDIÇÃO` vs. `TRAÇAR UM CURSO` (Pág. 4 vs. PDF, Pág. 5)
- Em *Sundered Isles*, o gatilho de *Undertake an Expedition* destaca explicitamente ***"uma rota desconhecida"*** (*"an unfamiliar route"*), criando contraste direto com ***"uma rota conhecida"*** (*"a known route"*) de *Set a Course*.
- No HTML, *Traçar um Curso* traz *"uma rota conhecida"*, mas *Empreender uma Expedição* diz apenas *"desbravar uma rota por regiões perigosas"* (tradução de *Starforged*). Adicionar a palavra ***"desconhecida"*** (*"desbravar uma rota desconhecida"*) deixa a fronteira entre os dois movimentos cristalina.

---

## 4. Diferenças nas Fichas, Planilhas e Adaptações Universais

| Página no HTML | Página no PDF (*Sundered Isles*) | Diferenças Encontradas | Avaliação |
| :---: | :---: | :--- | :--- |
| **Pág. 1** (Índices) | **Pág. 2** | O índice `MOVIMENTOS A–Z` do HTML lista todos os **56 movimentos** (incluindo os 4 de *Desafio de Cena*); o PDF lista apenas **52** no A–Z (omitindo os 4 da pág. 9). | Melhoria no HTML. |
| **Pág. 3** (Missão/Conexão) | **Pág. 4** | *Swear an Iron Vow* → *Jurar um Voto*. HTML adiciona o quadro **`RANQUES E TRILHAS DE PROGRESSO`** (todos os valores de marcas/caixas e legado conferidos e 100% corretos). | Adaptação universal correta + melhoria de consulta. |
| **Pág. 7** (Recuperação) | **Pág. 8** | Na tabela de *Reparar*: `At anchor` (`4 / 2 pts`) → `Em abrigo ou parado`; `Underway` (`3 / 1 pt`) → `Em campo ou trânsito` (valores idênticos aos de *Sundered Isles*, que são maiores que os de *Starforged* em instalações: `7/5` vs `5/3`). | Adaptação universal fiel aos números de *Sundered Isles*. |
| **Pág. 8** (Legado/Destino) | **Pág. 9** | *"...life as Ironsworn"* → *"...sua vida de aventuras"*. HTML adiciona o quadro **`RESULTADOS DUPLOS EM ORÁCULOS`** (`11, 22, …, 00`). | Correto. |
| **Pág. 10** (Ficha de Personagem) | **Pág. 15** | 1. Impacto de veículo `CURSED` (*Amaldiçoado*) → `IRREPARÁVEL` em `VEÍCULO ATUAL` (mesmo efeito mecânico: impacto permanente de veículo não removível via *Reparar*).<br>2. Marca de legado concluído: `○ +10` no PDF vs. `○ 10` no HTML.<br>3. HTML inclui campo `CARACTERÍSTICAS`, **4º medidor personalizável** em branco (`5–0`) e `19` linhas de notas (contra `7` no PDF). | Funcional e coerente com a proposta universal. |
| **Pág. 11** (Ativos 3×3) | *(Não existe no PDF)* | *Sundered Isles* usa baralho separado (`88×63 mm`). O HTML criou grade 3×3 em A4 (analisada em detalhe na Seção 6 abaixo). | Precisa de redesenho ergonômico (ver Seção 6). |
| **Pág. 12** (Planilha de Mapa) | **Pág. 11** (*Navigation Chart*) | O HTML usa a estrutura da *Sector Sheet* de *Starforged* (hexágonos + 9 locais). O PDF de *Sundered Isles* usa mapa aberto em paisagem e inclui a **`FACTION INFLUENCE GRID`** (tabela d100 de influência de facções: *Dominant 1–30, Established 31–45 / 46–60, Subsisting 61–70 / 71–80 / 81–90, Diminished 91–94, Obscure 95–98, 99–100*), **ausente no HTML**. | Diferença estrutural relevante caso queira usar a grade de facções de *Sundered Isles*. |
| **Pág. 13** (Conexões e Especialistas) | **Pág. 12** | O HTML comporta **6 conexões** (contra **5** no PDF) e rotula o segundo campo de papel como `2º PAPEL (VÍNCULO)` (no PDF são dois campos `ROLE` iguais). | Melhoria clara no HTML. |
| **Págs. 14, 16, 17, 18** | *(Não existem no PDF)* | Planilhas de *Trilhas de Progresso*, *Oráculos em Branco*, *Relógios* e *Desafios de Cena* trazidas do Playkit de *Starforged*. | 100% compatíveis com as regras de *Sundered Isles*. |
| **Pág. 15** (Desafio de Combate) | **Pág. 13** | Estrutura idêntica (4 objetivos, rascunho — com malha pontilhada no HTML —, inimigos e 2 relógios de tensão `4` ou `6`). | 100% fiel. |
| **Pág. 19** (Registro de Recursos) | **Pág. 14** (*Treasury Ledger*) | `SHIP / COMMANDER / UPKEEP` → `BASE / VEÍCULO`, `PERSONAGEM / LÍDER`, `MANUTENÇÃO`. **Lacuna de usabilidade:** não há em nenhuma página do Playkit uma linha explicando como usar os 5 círculos de `VALOR (1–5)` e quando pagar `MANUTENÇÃO` (em *Sundered Isles*, p. 30, a *Manutenção* é paga tipicamente ao *Estadiar*). | Recomenda-se incluir uma nota curta de 1 linha no subtítulo/rodapé da Pág. 19. |

---

## 5. Checklist Geral dos 56 Movimentos Auditados

- **Movimentos de Sessão (Pág. 1):** *Iniciar uma Sessão, Sinalizar Conteúdo, Mudar o Destino, Fazer uma Pausa, Encerrar uma Sessão* — **100% fiéis.**
- **Movimentos de Aventura (Pág. 2):** *Enfrentar o Perigo, Garantir uma Vantagem, Coletar Informações, Compelir, Ajudar um Aliado* — **100% fiéis.** | *Conferir Equipamento* — **ajustar menção a `+carga` (item 2.3).** | *Quadro Rolagens/Ímpeto* — **incluir Ímpeto Negativo e trocar "zerar" por "redefinir" (item 2.6).**
- **Movimentos de Missão (Pág. 3):** *Jurar um Voto, Alcançar um Marco, Cumprir Seu Voto, Abandonar Seu Voto* — **100% fiéis.**
- **Movimentos de Conexão (Pág. 3):** *Fazer uma Conexão, Desenvolver Relação, Testar Seu Relacionamento, Forjar um Vínculo* — **100% fiéis.**
- **Movimentos de Exploração (Pág. 4):** *Explorar um Ponto de Rota, Concluir uma Expedição, Traçar um Curso* — **100% fiéis.** | *Empreender uma Expedição* — **sugestão menor: explicitar "rota desconhecida" (item 3.3).** | *Fazer uma Descoberta, Enfrentar o Caos* — **regras fiéis; faixas d100 de 23 linhas de *Starforged* vs. 20 linhas de *Sundered Isles* (item 3.2).**
- **Movimentos de Combate (Pág. 5):** *Entrar em Combate, Ganhar Terreno, Reagir Sob Fogo, Atacar, Confrontar, Tomar Ação Decisiva, Encarar a Derrota, Batalhar* + *No Controle / Em Apuros* — **100% fiéis.**
- **Movimentos de Sofrimento (Pág. 6):** *Perder Ímpeto, Suportar Ferimentos, Suportar Estresse, Companheiro Sofre Dano* — **100% fiéis.** | *Sacrificar Recursos* — **corrigir regra de `Carga = 0` marcar `Despreparado` (item 2.1).** | *Resistir a Danos* — **atualizar tabela `d100` para *Sundered Isles*, especialmente `11–25`, `1–10`, `71–85` e `86–95` (item 2.5).**
- **Movimentos de Limiar (Pág. 7):** *Encarar a Morte, Encarar a Desolação, Superar a Destruição* — **100% fiéis.**
- **Movimentos de Recuperação (Pág. 7):** *Estadiar, Curar, Reconfortar* — **100% fiéis.** | *Reabastecer* — **corrigir gatilho de `+carga` e limpeza de `Despreparado` da carga (item 2.2).** | *Reparar* — **trocar "aliados" por "membros da equipe/tripulação" (item 2.4).**
- **Movimentos de Legado (Pág. 8):** *Ganhar Experiência, Continuar um Legado* — **100% fiéis.** | *Avançar* — **melhor que o PDF por incluir *Veículo de Comando* (item 3.1).**
- **Movimentos de Destino (Pág. 8):** *Consultar o Oráculo, Pagar o Preço* — **100% fiéis.**
- **Movimentos de Desafio de Cena e Relógios (Pág. 9):** *Iniciar a Cena, Enfrentar o Perigo (Cena), Garantir uma Vantagem (Cena), Concluir a Cena, Relógios de Campanha, Relógios de Tensão* — **100% fiéis.**

---

## 6. Redesenho da Página de Ativos (Pág. 11) — Diagnóstico e Sugestões

### 6.1. Por que a grade `3×3` atual é ruim para escrever à mão? (A matemática do papel)

Na configuração atual da **Pág. 11 (`assets-grid` 3×3)** em A4 (`190 mm` úteis de largura):
- Cada cartão tem apenas **`61 mm` de largura externa**.
- Descontando margens internas (`4,4 mm`) e a bolinha de habilidade (`3,3 mm + 1,6 mm`), **sobram apenas `51,7 mm` (`5,17 cm`!) de largura de linha**, com **`5,6 mm` de altura** (abaixo dos `7 mm`–`8 mm` de um caderno universitário confortável).
- Cada habilidade é travada em **exatamente 3 linhas curtas** (`3 × 5,17 cm = 15,5 cm` lineares de escrita).
  - **O gargalo real:** A 1ª habilidade de quase todo ativo de *Starforged / Sundered Isles / Wasteforged* tem entre **200 e 350 caracteres** (precisaria de 7 a 9 linhas dessa largura!), enquanto a 2ª habilidade muitas vezes tem só 1 frase curta (*"Seu máximo agora é 6"*), deixando 2 linhas desperdiçadas.
  - Além disso, o `.asset-footer-box` no rodapé de cada cartão consome **`13 mm` verticais** (`× 3 = 39 mm` da folha) mesmo quando o ativo é um *Caminho* que não usa medidor nenhum!

---

### 6.2. Avaliação da sua ideia: **Caderno de Linhas Contínuas**

Transformar a página em **linhas contínuas de ponta a ponta como um caderno** resolve **imediatamente** os dois piores defeitos da grade 3×3:
1. **Largura total (`190 mm = 19 cm`):** **1 única linha contínua** tem mais espaço horizontal do que **um bloco inteiro de 3 linhas** do cartão atual (`19 cm` vs. `15,5 cm`)! Sua mão escreve em fluxo natural, sem quebrar palavras a cada 3 ou 4 sílabas.
2. **Alocação elástica:** Se o ativo *Power Armor* ou *Comandante de Equipe* precisar de 9 linhas e o ativo *Sobrevivente* precisar de 4, nada fica espremido nem sobrando. Com espaçamento confortável de **`7,0 mm`** (padrão caderno), cabem **36 linhas amplas** na folha.

**O único cuidado com um caderno 100% liso:** durante a sessão, alguns ativos têm **valores que mudam toda hora a lápis** (Saúde de Companheiro `0–5`, Integridade de Veículo `0–5`, Carga/Comando `0–6`, estado *Avariado / Quebrado / Fora de Ação*). Se você ficar apagando com borracha no meio das linhas onde escreveu as regras à caneta, o papel suja ou desgasta rápido.

Pensando nisso, aqui estão **4 formas prazerosas de organizar essa página** (da mais livre estilo caderno até a mais estruturada, todas com muito mais espaço de escrita):

---

### Proposta A — **Caderno Híbrido: Painel de Medidores no Topo + Caderno Contínuo embaixo** *(Recomendada se você ama a liberdade do caderno!)*

Separa **o que você escreve à caneta (permanente)** do **que você apaga a lápis toda sessão (dinâmico)**:
- **Topo da folha (~18% da altura):** Uma faixa enxuta com **4 ou 5 Rastreadores Universais de Ativos** (`Nome do Ativo/Companheiro/Veículo` + quadradinhos `[5][4][3][2][1][0]` + `○ Avariado / Quebrado / Fora de ação`). Você só usa borracha nessa área limpa do topo!
- **Corpo da folha (~82% da altura — ~30 linhas contínuas de `7,0 mm` × `190 mm`):** Um **caderno contínuo de pauta larga (`7,0 mm`)** com uma **margem estreita à esquerda (`10 mm`)** (igual à margem vertical de caderno clássico). Na margem esquerda, você desenha/marca `●` ou `○` apenas nas linhas onde começa cada habilidade ou título de ativo!

```text
+-------------------------------------------------------------------------+
| PLANILHA DE ATIVOS                                                      |
|-------------------------------------------------------------------------|
| MEDIDORES DE ATIVOS (VEÍCULOS, COMPANHEIROS, CARGAS / ENERGIA)          |
| [_______________________] [6][5][4][3][2][1][0]  ○ Avariado ○ Fora ação |
| [_______________________] [6][5][4][3][2][1][0]  ○ Avariado ○ Fora ação |
| [_______________________] [6][5][4][3][2][1][0]  ○ Avariado ○ Fora ação |
| [_______________________] [6][5][4][3][2][1][0]  ○ Avariado ○ Fora ação |
+------+------------------------------------------------------------------+
| MARG.| CADERNO DE ATIVOS E HABILIDADES (linhas contínuas de 7,0 mm)     |
|      |__________________________________________________________________|
|  ●   |__________________________________________________________________|
|      |__________________________________________________________________|
|  ○   |__________________________________________________________________|
|      |__________________________________________________________________|
|      | (... ~30 linhas contínuas de 180 mm para escrever sem limites)   |
+------+------------------------------------------------------------------+
```
- **Por que é delicioso de usar:** Liberdade total de caderno (cabe desde 3 ativos copiados palavra por palavra até 8 ativos resumidos na mesma página), caligrafia grande (`7,0 mm` de altura) e zero borracha borrando o texto das habilidades.

---

### Proposta B — **Faixas Horizontais Largas (4 Ativos por Página — Largura Total `190 mm`)**

Ideal se você ainda gosta de ver cada ativo separado visualmente, mas quer **linhas longas de caderno dentro de cada ativo**:
- Em vez de `3×3` (`9` mini-caixas de `5,1 cm`), a página traz **4 faixas horizontais de largura inteira (`190 mm`)** — exatamente a quantidade inicial de um personagem (**1 Veículo/Base + 3 Ativos iniciais** em uma única folha!).
- **Sem sub-divisão rígida por habilidade:** dentro de cada ativo há **7 linhas contínuas de `185 mm` × `6,8 mm`** com margem esquerda livre para você marcar `● / ○` na linha que quiser (se a Habilidade 1 usar 4 linhas, a Habilidade 2 usar 1 linha e a Habilidade 3 usar 2 linhas, encaixa com perfeição!).
- **Medidor embutido no cabeçalho:** a barra de título do ativo já traz `[CATEGORIA] [NOME DO ATIVO]` à esquerda e `[5][4][3][2][1][0] ○ Avariado/Inativo` discreto à direita (eliminando a caixa morta no rodapé).

```text
+-------------------------------------------------------------------------+
| ATIVO / CATEGORIA: ________________________   [5][4][3][2][1][0] ○ Inat.|
+-----+-------------------------------------------------------------------+
|     |___________________________________________________________________|
|     |___________________________________________________________________|
|     |___________________________________________________________________|
|     |___________________________________________________________________|
|     |___________________________________________________________________|
|     |___________________________________________________________________|
|     |___________________________________________________________________|
+-----+-------------------------------------------------------------------+
  (Repetido 4× na página — quase 3× mais espaço linear por ativo: 126 cm!)
```

---

### Proposta C — **Caderno de Duas Colunas Contínuas (ou Grade `2×2` / `2×3` sem travar 3 linhas por bolinha)**

- Em vez de 3 colunas espremidas (`5,1 cm`), divide a folha em **2 colunas largas de `92 mm`** (a largura exata de uma coluna de livro/revista, super confortável para o pulso, com pauta contínua de `6,6 mm` a `7,0 mm`):
  - **Versão Caderno em 2 Colunas:** Duas colunas corridas de linhas contínuas de cima a baixo (ótimo porque linhas de `9 cm` são fáceis de ler rápido durante o combate sem perder a linha, mas têm quase o dobro da largura atual!).
  - **Versão `2×2` (4 ativos grandes) ou `2×3` (6 ativos médios — número típico de uma campanha inteira):** Cartões largos (`92 mm`), com medidor `0–5` integrado no topo e **pauta interna contínua** (você mesmo posiciona as bolinhas `○` das habilidades 2 e 3 na margem esquerda do cartão conforme o tamanho do texto).

---

### Proposta D — **Caderno Puro Pontilhado ou Pautado (`7,0 mm`) com Guia Sutil**

- A folha inteira é apenas pauta contínua limpa (`7,0 mm` de entrelinha, `190 mm` de largura — **37 linhas**), com **pequenos marcadores sutis na linha** (um discreto `○` cinza-claro na margem esquerda de todas as linhas, ou uma malha *dot-grid* suave nas extremidades) para você colorir o `○` apenas nas linhas em que iniciar uma habilidade, deixando as demais como continuação natural do texto, exatamente como um caderno *Bullet Journal* dedicado aos ativos do personagem.

---

### Resumo Comparativo de Espaço Real de Escrita

| Modelo | Largura da Linha | Altura da Linha | Espaço Linear por Ativo | Ativos por Folha |
| :--- | :---: | :---: | :---: | :---: |
| **Atual (`3×3` com 3×3 linhas)** | `5,17 cm` | `5,6 mm` *(apertada)* | **`46,5 cm`** *(muito curto)* | 9 fixos |
| **Proposta A (Topo Medidores + Caderno `7 mm`)** | **`18,0 cm`** | **`7,0 mm`** *(caderno)* | **Livre (`~90–180 cm`)** | **3 a 8 (flexível)** |
| **Proposta B (4 Faixas Horizontais Largas)** | **`18,0 cm`** | **`6,8 mm`** *(ampla)* | **`126,0 cm` (2,7× maior!)** | 4 por folha |
| **Proposta C (`2×3` Largo com Pauta Contínua)** | **`8,60 cm`** | **`6,5 mm`** *(confortável)* | **`~77,5 cm` (1,7× maior)** | 6 por folha |
| **Proposta D (Caderno Contínuo Puro `7 mm`)** | **`18,0 cm`** | **`7,0 mm`** *(caderno)* | **Livre (`~110–220 cm`)** | **3 a 9 (flexível)** |

---

### 6.3. Decisão Definida para a Página de Ativos (Pág. 11)

- **Modelo escolhido:** **Caderno Contínuo com `○` na margem esquerda e linhas de `6 mm`** (evolução da Proposta D).
- **Cálculo exato de linhas na folha A4 (`.sheet-page`):**
  - Altura A4: `297 mm`
  - Padding vertical (`.sheet-page`): `8 mm` (topo) + `7,5 mm` (base) = `15,5 mm` → **`281,5 mm`** internos
  - Cabeçalho (`.sheet-top-title`) + Rodapé (`.sheet-footer`): `~7,5 mm + ~6,5 mm` = **`~14,0 mm`**
  - Área útil restante para a pauta: **`~267,5 mm`** (`267,5 ÷ 6 = 44,58`)
  - **Total de linhas de `6 mm`:**
    - **43 linhas** usando uma moldura externa com respiro/padding interno (`43 × 6 mm = 258 mm`, deixando `~9,5 mm` para borda e espaçamento confortável no topo e na base);
    - *(ou **44 linhas** caso a pauta seja totalmente aberta sem moldura externa, `44 × 6 mm = 264 mm`).*
  - **Recomendação:** adotar **43 linhas de `6 mm`** com o `○` discreto na margem esquerda (e largura útil de `~18,4 cm`), garantindo folga visual limpa sem risco de colar no título nem no rodapé.
