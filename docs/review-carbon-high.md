# Avaliação Crítica de Game Design e Edição — Wasteforged

> **Escopo auditado:** Leitura integral de `README.md`, `plano.md`, `01-regras/` (4 arquivos), `02-ativos/` (3 `.md` + `wasteforged-assets-stargazer.json`), `03-fluxogramas/` (3 arquivos), `04-oraculos/` (27 arquivos), `05-web-stargazer/` (4 arquivos) e cruzamento técnico direto com `00.repos/stargazer-ptbr/stargazer/src/components/models.ts`.

## Diagnóstico Executivo

**Wasteforged** tem uma fundação excelente: a decisão de combinar a espinha dorsal de *Starforged* com a economia abstrata (*Treasure Ledger / Upkeep*) e o *Cursed Die* de *Sundered Isles*, somada à geração combinatória inspirada em *Ashes Without Number* dentro do `stargazer-ptbr`, é certeira. A correção da escala crescente da Trilha de Radiação (`2/4/8/12/16` marcas) e a compra capada de Suprimentos (`1×/Escala`) mostram maturidade de design.

Contudo, como o projeto cresceu em múltiplas etapas (extração do *Dataforged*, criação autoral, fluxogramas e especificação web), surgiram **costuras abertas graves** entre os módulos: movimentos que mudam de nome de um arquivo para outro, fluxogramas que contradizem as regras oficiais de progresso e XP, brechas matemáticas sérias em ativos novos (*Power Armor*, *Armamento Pesado*, *V.A.T.S.*, *Ghoul* e *Químico do Ermo*), impactos sem regra de remoção e falhas estruturais no algoritmo proposto para o Hipergerador e na limpeza dos oráculos espaciais.

Abaixo está a auditoria completa, numerada (`[1.x]` e `[2.x]`) para corresponder diretamente às reescritas práticas no **Tópico 3**.

---

## 1. Incoerências e Falhas de Regra

### `[1.1]` O Cisma `Fazer Escala` vs. `Hospedar-se` — e o Limbo de `Descontaminar`
- **Onde ocorre:** [`01-regras/04-movimentos.md`](01-regras/04-movimentos.md) (`#L605-L613` e `#L625`) vs. [`01-regras/03-radiacao-sucata-e-bizarrices.md`](01-regras/03-radiacao-sucata-e-bizarrices.md) (`#L77, #L91`), [`02-ativos/02-ativos-criacoes-wasteforged.md`](02-ativos/02-ativos-criacoes-wasteforged.md) (`#L22, #L61, #L107`) e [`03-fluxogramas/03-assentamentos-e-faccoes.md`](03-fluxogramas/03-assentamentos-e-faccoes.md) (`#L42-L60`).
- **O problema:** No arquivo oficial de movimentos (`04-movimentos.md`), os movimentos chamam-se **`HOSPEDAR-SE`** e **`RECONFORTAR`**. Em todos os demais arquivos (regras de Sucata, Ativos, Fluxogramas e especificação web), eles são chamados de **`Fazer Escala`** e **`Recobrar o Ânimo`**.
- **Falha mecânica real:** Em `HOSPEDAR-SE` (`04-movimentos.md#L608`), o jogador escolhe dois movimentos de recuperação de uma lista fechada com sucesso forte automático: **Curar, Reconfortar, Reparar ou Reabastecer**. **`Descontaminar` não está nessa lista!** Já o fluxograma `03-assentamentos-e-faccoes.md` (`#L55-L60`) inclui `Descontaminar` nas opções de `Fazer Escala`, mas **omite `Reabastecer`** e afirma que o jogador *"tenta destravar pontos"* (implicando rolagem, contradizendo o sucesso forte automático de `Hospedar-se`). Para piorar, a especificação da UI em [`05-web-stargazer/ficha.md`](05-web-stargazer/ficha.md) (`#L63`) cria um botão `Arco / Médico (Zerar)` que limpa 100% dos bloqueios instantaneamente sem rolagem, contradizendo `Descontaminar` (`04-movimentos.md#L638-L641`), que exige rolar `+coração` ou `+astúcia`.

### `[1.2]` Fluxogramas Contradizendo o Motor de Progresso, XP e Relógios
- **XP incorreto por Juramento (`03-fluxogramas/01-fluxograma-de-missoes.md#L39-L46`):** A tabela de ranques informa recompensas de **`1 / 2 / 3 / 4 / 5 XP`** (*Problemático* a *Épico*). Porém, pelas regras centrais (`02-criacao-personagem.md#L99` e `04-movimentos.md#L186, #L695`), cada caixa de Legado (`4 marcas`) vale **`2 XP`**, e `Cumprir Seu Juramento` concede `1 marca / 2 marcas / 1 caixa / 2 caixas / 3 caixas`. A matemática real do sistema é **`0,5 / 1 / 2 / 4 / 6 XP`** — quatro dos cinco ranques estão errados na tabela do fluxograma.
- **Inflação de Marcos (`03-fluxogramas/01-fluxograma-de-missoes.md#L53-L56`):** A Camada 2 instrui o jogador a marcar `Alcançar um Marco` em **toda cena/obstáculo** superado com Sucesso Crítico, Forte ou Fraco. Exemplo prático: num contrato *Perigoso* (`2 caixas` por marco), investigar uma pista na cidade (`+2`), viajar pela estrada (`+2`), arrombar a porta (`+2`) e passar por vigias (`+2`) já soma **`8 caixas`** antes mesmo de encontrar o chefe ou objetivo da missão! Em *Starforged*, cenas menores não disparam `Alcançar um Marco`.
- **Movimento errado conduzindo viagens (`03-fluxogramas/02-exploracao-e-ruinas.md#L10-L50`):** O fluxograma coloca **`Explorar um Ponto de Rota`** como o loop principal que avança o progresso da expedição inclusive em **Sucesso Fraco**. Em `04-movimentos.md` (`#L252-L275`), quem avança a expedição segmento a segmento é **`Empreender uma Expedição`**; `Explorar um Ponto de Rota` é um movimento opcional de desvio que **jamais marca progresso em Sucesso Fraco** (dá apenas `+1 ímpeto` + perigo).
- **Colisão entre Relógios de Campanha e Relógios de Tensão (`03-fluxogramas/03-assentamentos-e-faccoes.md#L69-L84`):** `04-movimentos.md` (`#L830-L871`) separa **Relógios de Campanha** (avançam com passagem de tempo / *Iniciar uma Sessão*) de **Relógios de Tensão** (curto prazo, *"não avançam de forma independente das suas ações"*). O fluxograma 03 chama relógios regionais de facção de **Relógios de Tensão**, mas manda avançá-los passivamente a cada `Fazer Escala`, criando dupla contagem caso a mesa também siga *Iniciar uma Sessão*.

### `[1.3]` Categoria Fantasma (`Talento de Combate`) e Bloqueio de Builds em Criação e `Avançar`
- **Categoria inexistente:** `README.md` (`#L15`) e `02-criacao-personagem.md` (`#L57, #L65`) listam **Talento de Combate (*Combat Talent*)** (herança do *Ironsworn* clássico) e citam *Exotraje* como exemplo dessa categoria. Já `02-ativos/00-guia-de-ativos.md` (`#L15-L22`) e `models.ts` usam as **6 categorias de *Starforged***, onde talentos de combate são `Path` e a *Power Armor / Exotraje* é **`Support Vehicle`**.
- **Bloqueio involuntário de *Power Armor* inicial:** Como `02-criacao-personagem.md` (`#L65`) restringe os 3 ativos iniciais a *"Caminhos, Talentos de Combate e Companheiros"*, é **ilegal pelas regras atuais** começar o jogo com `Power Armor` (`Support Vehicle`) ou `Moto do Ermo`!
- **`Veículo de Comando` esquecido em `AVANÇAR` (`04-movimentos.md#L700-L705`):** Em *Starforged*, todo grupo já começa obrigatoriamente com a Nave Estelar, por isso `Avançar` não lista *Command Vehicle*. Em **Wasteforged**, começar com Veículo de Comando é **opcional** (`02-criacao-personagem.md#L66`). Como `Avançar` não foi ajustado para incluir `Veículo de Comando`, um personagem que começa a pé fica **impedido pelas regras de comprar um Comboio/Base Móvel com XP** durante a campanha.
- **Inconsistência `Ato` vs. `Feito`:** A categoria `Deed` é chamada de **Ato** em `README.md#L15` e `02-criacao-personagem.md#L62`, mas de **Feito** em `04-movimentos.md#L705` e `02-ativos/00-guia-de-ativos.md#L22`.

### `[1.4]` Ambiguidade Crítica entre `"Progresso"`, `"Caixas"` e `"Marcas"` (Exploit de One-Shot em Chefes)
- **Onde ocorre:** [`02-ativos/02-ativos-criacoes-wasteforged.md`](02-ativos/02-ativos-criacoes-wasteforged.md) (`V.A.T.S.#L43`, `Armamento Pesado#L49`, `Power Armor#L73`) vs. [`01-regras/04-movimentos.md`](01-regras/04-movimentos.md) (`TERMOS COMUNS`, `#L147-L153`).
- **A falha:** No motor *Starforged*, **"marcar progresso"** significa preencher o valor integral do ranque (*Perigoso = 2 caixas; Formidável = 1 caixa*), enquanto bônus menores usam **"marque +X marcas"** (*ticks*). Os ativos criados em Wasteforged usam termos híbridos não-definidos: `"+1 progresso extra"`, `"+2 progressos extras"` e `"marque 2 progressos instantâneos"`.
- **Exemplo prático do exploit:** `Atacar` já instrui **"marque progresso duas vezes"** (`04-movimentos.md#L407`). Se `1 progresso = 1 unidade de ranque`:
  1. O jogador usa `V.A.T.S.` (*Garantir uma Vantagem* → prepara `+1` e `+1 progresso extra`);
  2. Gasta `1 Suprimento` em `Armamento Pesado` (`+2 progressos extras`) e acerta `Atacar` → marca progresso **5 vezes** num único tiro (`5 caixas` num chefe *Formidável*, ou `10 caixas` completas num inimigo *Perigoso*);
  3. Gasta `+1 Suprimento` no `Jetpack` da *Power Armor* (`2 progressos instantâneos` **sem precisar rolar dados**, mesmo estando *Em Apuros*!) → chega a **`7 caixas`** num chefe *Formidável* no primeiro turno e encerra a luta com `Tomar Ação Decisiva`.
- **Prova da confusão interna:** Em `Armamento Pesado` (`#L49`), o texto diz *"marque `+2` progressos extras (ou elimine imediatamente inimigos menores Problemáticos)"*. Se `+2 progressos` fossem unidades de ranque, um `Atacar` em alvo *Problemático* já causaria `4 × 3 = 12 caixas` (mais que a trilha inteira de 10 caixas!), tornando os parênteses inúteis; se fossem `+2 marcas` (*ticks*), gastar uma *Mini-Nuke* por meia caixa seria pífio.

### `[1.5]` `Power Armor` — Imunidade a Dano Leve e Trilha de Integridade (`0–5`) Desconectada
- **Onde ocorre:** [`02-ativos/02-ativos-criacoes-wasteforged.md`](02-ativos/02-ativos-criacoes-wasteforged.md) (`#L69-L74`).
- **O exploit:** Por apenas `1 Suprimento` na expedição inteira, `Chassi & Fusion Core` concede **`"reduza qualquer dano físico sofrido em 1"`** (sem piso mínimo e sem consumir Integridade).
  - No motor *Starforged*, praticamente todo revés de `Enfrentar o Perigo` (Sucesso Fraco, `#L80`), `Reagir Sob Fogo` (Sucesso Fraco, `#L401`) e inimigos *Problemáticos* aplica **`-1` de dano**. Com redução fixa de `-1`, todos esses custos caem para **`0`**.
  - Pior: a carta tem um medidor próprio de **`Integridade: 0–5`**, mas nenhuma habilidade redireciona ataques pessoais para a Integridade da armadura (diferente do ativo oficial *Exosuit* de *Starforged*, onde você absorve dano acionando *Resistir a Danos* na Integridade do traje). Na prática, a armadura reduz dano infinitamente na Saúde do usuário sem jamais gastar sua própria Integridade nem precisar de `Reparar`.
  - Se o jogador ainda rolar `Suportar Ferimentos` sofrendo `0` de dano líquido com `+resistência 3 + 1 = +4`, ele tem **`45,2%` de chance de Sucesso Forte para ganhar `+1 Saúde` ou `+1 Ímpeto` apanhando de graça**.

### `[1.6]` `Ghoul` (`Metabolismo Irradiado`) — Três Bugs Remanescentes Após o Patch da Etapa 5
- **Onde ocorre:** [`02-ativos/02-ativos-criacoes-wasteforged.md`](02-ativos/02-ativos-criacoes-wasteforged.md) (`#L26-L30`), [`01-regras/04-movimentos.md`](01-regras/04-movimentos.md) (`#L502`) e [`05-web-stargazer/ficha.md`](05-web-stargazer/ficha.md) (`#L40-L43`).
1. **Barra travada em `10/10`:** O texto diz *"recuperar `+1` de Saúde (até o máximo) **em vez de marcar um bloqueio e zerar a barra**"*. Literalmente, escolher a cura impede que a barra seja zerada — deixando-a presa em `40/40 marcas`! Na cena seguinte, qualquer `1` marca de radiação dispararia o fechamento da 10ª caixa de novo. A barra **precisa** zerar em ambos os casos (substituindo apenas o Bloqueio `X` pela cura).
2. **Conflito direto com o `ResourceTrack.vue` e precipício no 3º bloqueio:** *"Você ignora penalidades de bloqueio de Saúde Máxima até acumular `2` Bloqueios (`X`)."*
   - Primeiro: na especificação técnica web (`ficha.md#L40`), `effectiveMax = Math.max(0, health.max - blockedRight)` trava as caixas na UI sem checar se o personagem tem o ativo `Ghoul` — no app, o jogador Ghoul ficará impedido de curar até `5`!
   - Segundo: o que acontece ao receber o **3º Bloqueio (`X`)**? Se "ignorar até 2" deixa de valer com 3, a Saúde Máxima despenca abruptamente de `5` para `2` (`-3` pontos num único evento!); se os 2 primeiros continuam ignorados, cai de `5` para `4` (`5 - (blocks - 2)`). Isso precisa ser explícito.
3. **Colapso Celular incoerente para quem já é Ghoul:** Em `Suportar Radiação` (`04-movimentos.md#L502`), falhar em Colapso Celular sugere *"transforme-se em Ghoul"*. Se o personagem **já é Ghoul**, o que ocorre? E se um humano vira Ghoul no meio da campanha, ele ganha o ativo `Ghoul` gratuitamente? O que acontece com os `5 Bloqueios` já marcados?

### `[1.7]` Furo na Economia de `Chems` (`Químico do Ermo`) e Doses Sem Rastreamento na Ficha
- **Onde ocorre:** [`01-regras/03-radiacao-sucata-e-bizarrices.md`](01-regras/03-radiacao-sucata-e-bizarrices.md) (`#L118-L126`), [`02-ativos/02-ativos-criacoes-wasteforged.md`](02-ativos/02-ativos-criacoes-wasteforged.md) (`#L60-L64`) e [`05-web-stargazer/ficha.md`](05-web-stargazer/ficha.md).
- **Bypass da trava `1×/Escala`:** O `relatorio-playtest.md` limitou a conversão `1 Valor Sucata → +1 Suprimento` a `1×/Escala` para evitar abundância infinita. Porém, `Químico do Ermo` (`Destilaria de Campo`) converte `1 Valor em Sucata` em **`2 doses`** de *Stimpak / RadAway / Rad-X / Jet* **sem limite por Escala** (e até fora de assentamentos, em qualquer bancada móvel!). Como cada dose substitui `1 Suprimento` (e ainda adiciona bônus), o jogador converte Sucata em recursos médicos/táticos em razão **1:2 ilimitada**.
- **Exploit do `+2 Ímpeto imediato` sem risco:** Em `Fármaco de Combate` (`03-radiacao#L126`), o jogador pode escolher `"+1 durante a cena (ou +2 Ímpeto imediato)"`, sofrendo colateral apenas *"Se tirar Falha ou Falha Crítica enquanto sob efeito"*. Se escolher `+2 Ímpeto imediato` (efeito instantâneo, ex.: antes de uma Rolagem de Progresso ou para queimar Ímpeto), não há janela "enquanto sob efeito", anulando 100% do risco!
- **Uso contraditório de `Conferir Equipamento`:** Escrever *"Consome 1 dose (ou 1 Suprimento via Conferir Equipamento)"* (`03-radiacao#L123`, `04-movimentos.md#L637`) contradiz `Conferir Equipamento` (`04-movimentos.md#L120-L127`), onde um **Sucesso Forte não gasta Suprimentos**! Além disso, a ficha especificada em `ficha.md` não tem contador de doses, e *Rad-X* / *Jet* não informam se um não-químico pode obtê-los gastando Suprimentos.

### `[1.8]` Impactos Órfãos (`Viciado`, `Irradiado`, `Mutado`) — Sem Gatilho Determinístico nem Cura
- **Onde ocorre:** [`01-regras/02-criacao-personagem.md`](01-regras/02-criacao-personagem.md) (`#L79-L90`), [`01-regras/03-radiacao-sucata-e-bizarrices.md`](01-regras/03-radiacao-sucata-e-bizarrices.md) (`#L126`) e [`01-regras/04-movimentos.md`](01-regras/04-movimentos.md) (`#L501`).
- **O problema:** Todos os impactos nativos de *Starforged* têm gatilho exato e movimento de remoção exato. Já os 3 impactos exclusivos de Wasteforged estão incompletos:
  - **`Viciado`:** O texto diz apenas *"arrisca marcar o impacto Viciado (ou rolar Suportar Estresse)"* — sem definir quando marca de fato, e **nenhum movimento do jogo permite apagar `Viciado`**.
  - **`Irradiado`:** Foi colocado em *Efeitos Duradouros* (categoria irreversível!) e é marcado num Sucesso Fraco de *Colapso Celular* (`04-movimentos.md#L501`). Nem mesmo um *Arco de Descontaminação* em Sucesso Forte remove `Irradiado`! Enquanto isso, a outra opção do mesmo Sucesso Fraco (*"marcar uma Mutação"*) sorteia apenas um traço narrativo em `mutacoes-e-anomalias.md` sem deixar claro se marca ou não o impacto `Mutado`.

### `[1.9]` Falhas Estruturais no Hipergerador e nas Referências de Oráculos
- **Onde ocorre:** [`05-web-stargazer/especificacao-hipergerador.md`](05-web-stargazer/especificacao-hipergerador.md) (`#L50-L80`), [`03-fluxogramas/02-exploracao-e-ruinas.md`](03-fluxogramas/02-exploracao-e-ruinas.md) (`#L40-L41, #L66-L75`) e `04-oraculos/`.
1. **Cascata do Dado de Bizarrices (`52,2%` em vez de `10%`):** `especificacao-hipergerador.md` não restringe a rolagem de `dado_bizarrices` à chamada raiz (`depth === 0`). Gerar uma missão em `missoes/tabela-mestra.md` encadeia até **7 arquivos** que possuem `dado_bizarrices: true` no frontmatter; se cada arquivo rolar `1d10`, a chance de cair ao menos uma bizarrice por missão salta de **`10%` para `52,2%`** (`1 - 0,9^7`), invalidando o cálculo do `relatorio-playtest.md#L97-L103`.
2. **Colisão de Slugs Aninhados (`#com-vida`, `#perigo`, `#area`):** O algoritmo achata todas as subtabelas em um vetor simples `subtables[]` e retorna a **primeira** cujo `slug` bate com `#anchor`.
   - Em `biomas-planetside.md`, `#### Com Vida` e `#### Sem Vida` existem tanto sob `### Perigo` quanto sob `### Oportunidade` — logo, `[ironsworn-base/biomas-planetside#com-vida]` **sempre cai em Perigo** e jamais acessa Oportunidade!
   - Em `ruinas-derelicts.md`, todas as 8 zonas e 8 temas têm subtabelas idênticas chamadas `#### Área`, `#### Característica`, `#### Perigo` e `#### Oportunidade` (16 tabelas com `slug = "perigo"`!). E `[ironsworn-base/ruinas-derelicts#zonas]` aponta para um cabeçalho `### Zonas` sem tabela própria.
3. **Tags Dataforged e instruções cruas não resolvidas pela regex:**
   - Em `ironsworn-base/*`, resultados `91–100` usam `**⏵Ação + Tema**`, `**⏵Descritor + Foco**`, `**⏵Ultraescala**`, `**[⏵Afiliação**] **[⏵Legado**]` e `Role duas vezes`. A regex de `resolveTag` ignora tudo isso, remove o `⏵` na sanitização (`#L61`) e imprime o texto literal `"Ação + Tema"` ou `"Role duas vezes"` na saída!
   - Em `ashes-inspired/inimigos-tabela-mestra.md` (`#L28`) e `inimigos-modificadores-e-motivacoes.md` (`#L24`), há referências truncadas `` `#tracos-de-chefe-nemesis` `` sem o caminho do arquivo, que vazarão literalmente para dentro do parágrafo da missão. Além disso, tabelas de 3 colunas (`inimigos-tabela-mestra#tamanho-do-grupo` e `saques-sucata-e-tecnologia#lotes`) guardam o **Ranque Sugerido** e o **Valor (`1–5`)** na coluna `extra`, que nunca é exibida na interpolação de `resolveTag`.

### `[1.10]` Resquícios Mecânicos Não-Adaptados em `04-movimentos.md`
- **`Reabastecer` (`#L655`) e `Reparar` (`#L669`):** Pedem **`Role +suprimentos (veículo/carga)`** e **`Sacrificar Recursos (carga)`** — medidor de porão dos navios de *Sundered Isles* que **não existe** na ficha nem nas regras de Wasteforged.
- **`Reparar` (`#L674`):** Mantém a situação naval/espacial **"Atracado"** (*Docked*).
- **`Continuar um Legado` (`#L709`):** Mantém literalmente *"Quando você se aposentar da sua vida como **Ironsworn**..."*.

---

## 2. Clareza e Redação

### `[2.1]` Corrupção Gramatical e Artefatos Espaciais em `04-oraculos/ironsworn-base/`
Apesar do checklist da Etapa 3 afirmar *"zero palavras corrompidas e zero artefatos espaciais"*, substituições automáticas deixaram erros de concordância e elementos de ficção espacial pesada que quebram a leitura durante a sessão:
- **Erros gramaticais por substituição cega:**
  - `biomas-planetside.md`: *"define a natureza **do região**"* (`#L18`), *"em **um Zona Verde**"* (`#L1256, #L1268`), *"Ruínas e Bunkers ou ruínas"* (`#L75, #L115`).
  - `assentamentos-e-faccoes.md`: *"em **um único região**"* (`#L29-L30`, enquanto `#L31-L32` ainda falam em *"setores"*), mais uma referência órfã à *"página 235"* do livro físico (`#L123`).
  - `ruinas-derelicts.md`: *"Ruínas e Bunkers mecânicos ou destruição"* (`#L1075`).
- **Artefatos espaciais incompatíveis com o Ermo:**
  - `biomas-planetside.md` converteu gigantes gasosos (*Jovian*) em *"Zona de Tempestade Tóxica"* e mundos partidos (*Shattered*) em *"Fragmentado"*, gerando no horizonte de uma estrada terrestre: **`Sistema complexo de anéis`** (`#L642, #L944, #L1044, #L1242`), **`Inúmeras luas`** (`#L644, #L1243`), **`Frota espacial destruída`** (`#L1042`), **`Núcleo planetário flamejante`** (`#L1046`), **`Assentamento planetário`** e divisões galácticas **`Término / Terras Externas / Vastidão`** repetidas 11 vezes!
  - `ruinas-derelicts.md` trocou *Starship* por `Veículo de Comboio` em `Tipo` (`#L28-L50`), fazendo **75% das ruínas subterrâneas (`Ermo Profundo / Subsolo`) serem um "Veículo de Comboio"**, além de manter **`Depósito de trajes espaciais`** (`#L561`) e **`Câmara de descompressão`** (`#L165, #L612`).
  - `personagens-e-nomes.md` mantém **`Viajante espacial`** (`#L124`), **`Jurado de Ferro`** (`#L239`) e textos sobre *"viajantes espaciais"* e *"nomes da terra"* (`#L287, #L400`); `descritor-e-foco.md` mantém **`Nave`** (`#L199`).

### `[2.2]` Quebras de Sintaxe nos Templates Narrativos das 6 Missões (`04-oraculos/missoes/`)
Os templates concatenam colunas cujas estruturas sintáticas colidem quando sorteadas de verdade (nos exemplos finais dos arquivos, o texto foi polido à mão, escondendo o defeito):
- **Recompensa `10` (`pessoas-papeis-e-problemas.md#L100`):** *"Não tem quase nada para pagar — oferece lealdade..."* encaixado após `"oferece **{Recompensa}**"` gera nos 6 templates: ***"...e oferece Não tem quase nada para pagar — oferece lealdade..."***.
- **Plural vs. Singular e Ponto Final no Meio da Frase (`defender-assentamento.md#L29`):** *"já sofre com **{Crise Paralela}** quando descobre que **{Agressor}** (...) **está marchando**..., **movido por {Motivação}**"*. Como `Crise Paralela` termina com ponto final (*"O poço quebrou; resta água para 3 dias."*) e quase todos os inimigos e motivações estão no plural (*"Crustáceos mutantes"*, *"Sempre famintos"*), a frase gerada sai truncada: ***"já sofre com O poço quebrou; resta água para 3 dias. quando descobre que Crustáceos mutantes está marchando..., movido por Sempre famintos."***

### `[2.3]` Dupla Terminologia de Rolagens e de IP entre os Próprios Arquivos de Regra
- **Nomenclatura de dados dividida:** `01-introducao-e-verdades.md` (`#L18-L22`) e os ativos novos usam **Sucesso Crítico**, **Falha Crítica** e **"em um acerto"**; porém `04-movimentos.md` inteiro usa apenas **"sucesso forte com resultado duplo"**, **"falha com resultado duplo"** e **"em um sucesso"**, sem definir *Sucesso Crítico*, *Falha Crítica* ou *Acerto* em `TERMOS COMUNS` (`#L131-L157`).
- **Mistura prematura de termos *Fallout* vs. Genéricos:** `README.md` (`#L36`) declara que o sistema usa *"exclusivamente termos genéricos"*, e `01-introducao-e-verdades.md` / `02-criacao-personagem.md` indicam ao jogador ativos chamados **`Morador de Abrigo`**, **`Carniçal`**, **`Exotraje`**, **`Mira Assistida`** e **`Camuflagem`**. Quando o jogador abre `02-ativos-criacoes-wasteforged.md`, encontra **`Morador de Vault`**, **`Ghoul`**, **`Power Armor`**, **`V.A.T.S.`** e **`Stealth Boy`** (e `02-criacao-personagem.md#L75` cita *Suportar Dano* enquanto o movimento em `04-movimentos.md#L473` se chama *Suportar Ferimentos*).

### `[2.4]` Excesso de Rolagens Sobrepostas na Exploração de Ruínas e Duração Ambígua de Ativos
- **Gargalo de 10+ rolagens em Ruínas (`03-fluxogramas/02-exploracao-e-ruinas.md#L56-L76`):** O Passo A manda rolar Local + 1–2 Tags + Passado + Perigo Ambiental (`ashes-inspired`), e logo em seguida o Passo B manda empilhar Tema + Zona + Área + Característica + Perigo (`ruinas-derelicts`). Na mesa, rolar em dois geradores completos de masmorra ao mesmo tempo trava a cena antes da primeira decisão do jogador.
- **Duração ambígua em `Stealth Boy` (`02-ativos-criacoes-wasteforged.md#L56-L57`):** `Campo Óptico` soma `+2` ao gastar `1 Suprimento`, sem dizer se vale para **1 rolagem** ou para **toda a cena** (como sugere `Fantasma do Ermo`: *"enquanto estiver sob camuflagem óptica"*).
- **Sinal invertido de custo em `Descontaminar` (`04-movimentos.md#L640`):** *"mas o tratamento exige `+1` de suprimentos"* — usar `+1` para representar gasto confunde com ganho (`Receba +1`); o padrão de todo o livro é **`Sacrificar Recursos (-1)`**.

---

## 3. Sugestões de Correção (Soluções Práticas e Reescritas Diretas)

### Correção `[1.1]` & `[2.4]` — Padronizar `Fazer Escala` (ou `Hospedar-se`) e Integrar `Descontaminar`
Escolha **um único nome** em todos os arquivos (sugestão: **`Fazer Escala`** para preservar a identidade de estrada/caravana já usada nos Ativos e Fluxogramas, e **`Recobrar o Ânimo`** ou **`Reconfortar`** padronizado). Reescreva a lista de `Fazer Escala` (`04-movimentos.md#L608`) e ajuste `Descontaminar` (`#L633-L641`):

> **Em `FAZER ESCALA` (Sucesso Forte):**  
> *"Você e seus aliados podem escolher, cada um, dois movimentos de recuperação: **Curar**, **Reconfortar**, **Descontaminar**, **Reparar** ou **Reabastecer**. Em vez de rolar, considere um sucesso forte automático para cada um (no caso de **Descontaminar**, requer acesso a clínico ou arco local)."*
>
> **Em `DESCONTAMINAR` (Sucesso Fraco em assentamento):**  
> *"Em um **sucesso fraco**, remova até **2 Bloqueios (`X`)** e zere a Trilha de Radiação, mas escolha um custo: **Sacrificar Recursos (-1)**, **Perder Ímpeto (-2)** ou assumir uma dívida/favor com o clínico local."*  
> *(Na UI de `ficha.md#L63`, renomear o botão para `Descontaminar Total (Sucesso Forte)` para refletir o resultado da rolagem ou de `Fazer Escala`, e não uma ação gratuita a qualquer hora).*

### Correção `[1.2]` — Alinhar XP, Marcos, Viagem e Relógios nos 3 Fluxogramas
1. **Tabela de `01-fluxograma-de-missoes.md#L39-L46`:** Corrigir a coluna de XP para **`0,5 XP (1 marca)` · `1 XP (2 marcas)` · `2 XP (1 caixa)` · `4 XP (2 caixas)` · `6 XP (3 caixas)`**.
2. **Camada 2 (`01-fluxograma-de-missoes.md#L50`):** Adicionar regra clara de ritmo: *"Nem toda rolagem é um Marco: cenas de transição resolvem apenas o obstáculo local; acione **Alcançar um Marco** apenas ao concluir uma etapa-chave do contrato (chegar ao local após expedição, descobrir a verdade central, superar o guardião principal ou extrair o alvo)."*
3. **Loop de Viagem (`02-exploracao-e-ruinas.md#L11-L50`):** Trocar o nó central de `Explorar um Ponto de Rota` por **`Empreender uma Expedição`**, deixando `Explorar um Ponto de Rota` como sub-nó opcional quando o jogador quiser examinar de perto um ponto avistado (em busca de *Oportunidade* ou *Descoberta*).
4. **Relógios (`03-assentamentos-e-faccoes.md#L67-L84`):** Renomear para **Relógios de Campanha** e unificar o avanço: checados ao **Iniciar uma Sessão** *ou* quando o grupo passa vários dias parado ao **Fazer Escala** (nunca ambos pelo mesmo intervalo de tempo).

### Correção `[1.3]` — Corrigir Categorias de Ativos, Escolha Inicial e `Avançar`
- Em `README.md` e `02-criacao-personagem.md`: remover `Talento de Combate` e padronizar `Deed` como **`Feito`** nas **6 categorias oficiais**.
- Em `02-criacao-personagem.md` (`Passo 4 — Regra de Escolha Inicial`):
  > *"1. Escolha **3 Ativos iniciais** entre **Caminhos**, **Companheiros** e **Veículos de Apoio pessoais** (como *Power Armor* ou *Moto do Ermo* — recomendado incluir ao menos **1 Caminho** de origem)."*
- Em `04-movimentos.md` (`AVANÇAR`, `#L700`): incluir a linha **`- Veículo de Comando: Adquira um comboio ou base móvel para o grupo (3 XP)`**.

### Correção `[1.4]` & `[2.4]` — Padronizar `"Marcas"` vs. `"Progresso"` em `V.A.T.S.`, `Armamento Pesado` e `Stealth Boy`
Substituir os textos ambíguos em `02-ativos-criacoes-wasteforged.md` e no JSON:

- **`V.A.T.S. — Disparo Localizado`:**
  > *"Ao **Garantir uma Vantagem** travando mira em um ponto fraco antes de atirar com `+agilidade` ou `+astúcia`, some `+1`. Em um acerto, seu próximo **Atacar** soma `+1` e, se acertar, marca **`+2 marcas` extras**."*
- **`Armamento Pesado — Disparo Devastador`:**
  > *"Antes de rolar **Atacar** (ou **Enfrentar o Perigo** para demolir uma barreira), você pode usar **Sacrificar Recursos (-1)** para disparar munição pesada. Em um acerto de **Atacar**, **marque progresso mais uma vez** (totalizando 3× o ranque do combate; contra um alvo *Problemático*, elimine-o imediatamente). Em uma **falha**, além de **Pagar o Preço**, o disparo causa colateral na área."*
- **`Stealth Boy — Campo Óptico`:**
  > *"Ao iniciar uma infiltração ou fuga furtiva, você pode usar **Sacrificar Recursos (-1)** para ativar a camuflagem óptica **até o fim da cena** (ou até você **Atacar** / **Confrontar**). Enquanto ativa, some **`+1`** em movimentos com `+sombra` (`+2` na primeira rolagem após ativar) e ignore cobertura visual comum."*

### Correção `[1.5]` — Conectar `Power Armor` à Trilha de Integridade (`0–5`)
Espelhar o design testado do *Exosuit* de *Starforged*, eliminando a imunidade passiva infinita:

- **`Power Armor — Chassi & Fusion Core`:**
  > *"Ao iniciar uma expedição (ou ativar a armadura em combate caso esteja desligada), use **Sacrificar Recursos (-1)** para energizá-la até o fim da expedição (ou da cena, se ativada apenas para um combate isolado). Enquanto energizada, some `+1` ao rolar `+resistência` em força bruta ou intimidação; além disso, quando sofrer dano físico, você pode absorver o impacto no chassi acionando **Resistir a Danos** (somando `+1`) em vez de **Suportar Ferimentos**. *(Sem carga, o peso morto impõe `-1` em rolagens de `+agilidade` e impede o uso das demais habilidades da carta.)*"*
- **`Power Armor — Jetpack / Sobrecarga`:**
  > *"Uma vez por combate, enquanto energizada, você pode usar **Sacrificar Recursos (-1)** para obter um **sucesso forte automático** em **Ganhar Terreno** ou **Reagir Sob Fogo** saltando sobre o campo de batalha; se aterrissar esmagando inimigos próximos, marque também **`+2 marcas`** no objetivo."*

### Correção `[1.6]` — Consertar `Ghoul` (`Metabolismo Irradiado`) na Regra e na UI Web
- **No ativo `Ghoul` (`02-ativos-criacoes-wasteforged.md#L27`):**
  > *"Seus **2 primeiros Bloqueios (`X`)** de Radiação não reduzem sua Saúde Máxima (sua Saúde só começa a ser bloqueada a partir do 3º `X`, caindo para `4` com `3X`, `3` com `4X` e `2` com `5X`). Além disso, **uma vez por cena**, ao completar a 10ª caixa da Trilha de Radiação (exceto em *Colapso Celular*), **zere a barra normalmente** e escolha recuperar `+1` de Saúde em vez de marcar um Bloqueio (`X`)."*
- **Em `Suportar Radiação` (`04-movimentos.md#L499-L502`):**
  > *"Se um personagem **Ghoul** atingir o limite de `5 Bloqueios` e fechar um novo ciclo, ele entra em **Surto Feral** (role `+coração` em vez de `+resistência`; em uma falha, use **Encarar a Desolação**). Se um humano sobreviver ou falhar em *Colapso Celular* e a mesa optar pela transformação em *Ghoul*, ele adquire o ativo **Ghoul** (pagando 3 XP depois ou substituindo um Caminho de origem) e reduz seus Bloqueios para `2X`."*
- **Em `05-web-stargazer/ficha.md` (`#L40`):**
  ```ts
  const ignoredBlocks = hasActiveAsset(character, 'wasteforged-path-ghoul-filho-da-radiacao') ? 2 : 0;
  const effectiveBlocked = Math.max(0, character.radiation.blocks - ignoredBlocks);
  const effectiveMax = Math.max(0, health.max - effectiveBlocked);
  ```

### Correção `[1.7]` & `[1.8]` — Fechar o Loop de Fármacos, Contador de Doses e Impactos (`Viciado / Irradiado / Mutado`)
1. **Rastreamento limpo sem criar subsistema pesado:**
   - Para **qualquer personagem**, usar *Stimpak*, *RadAway*, *Rad-X* ou *Fármaco de Combate* sem ter doses anotadas exige simplesmente **`Sacrificar Recursos (-1)`** (representando retirar do kit de Suprimentos) — **ou** rolar **`Conferir Equipamento`** normalmente (Sucesso Forte = custo `0`; Sucesso Fraco = `-1 Suprimento` ou `-2 Ímpeto`). Nunca exigir os dois juntos!
   - No ativo **`Químico do Ermo`**, adicione `"track": { "value": 2, "max": 4, "min": 0 }` (*Estoque de Doses `0–4`*) direto na carta JSON (`ISGAsset.track` já é nativo do Stargazer!) e limite `Destilaria de Campo` a **`1× por Escala`** (`1 Valor em Sucata → +2 Doses na trilha da carta, máx. 4`), fechando o furo econômico.
2. **Reescrita de `Fármaco de Combate` (`03-radiacao#L126`):**
   > *"Ao injetar, receba **`+1` de ímpeto** imediato e escolha um atributo físico ou mental para somar **`+1`** até o fim da cena. Na **primeira Falha** que você rolar na cena (ou ao **fim da cena**, o que vier primeiro), sofra o rebote químico: acione **Suportar Estresse (-1)** (em uma **Falha Crítica** durante a cena, sofra **Suportar Estresse (-2)** e marque **Viciado**)."*
3. **Ciclo completo dos 3 novos Impactos (`02-criacao-personagem.md#L73-L90`):**
   - Mover **`Irradiado`** para **Infortúnios**: marcado em Sucesso Fraco de *Colapso Celular*; apagado ao obter **Sucesso Forte em `Descontaminar`** em instalação/arco.
   - Manter **`Mutado`** em **Efeitos Duradouros** (permanente): marcado quando o jogador aceita uma mutação severa permanente para escapar da morte/colapso, sorteando em `mutacoes-e-anomalias.md`.
   - Definir a cura de **`Viciado`** (*Fardo*): marcado em Falha de *Suportar Estresse* por rebote químico (ou Falha Crítica sob efeito de *Chem*); enquanto *Viciado*, recusar usar *Chems* numa cena tensa impõe `-1 Espírito`. **Como apagar:** cumpra um Juramento *Perigoso+* de desintoxicação **ou**, ao obter Sucesso Forte em **Fazer Escala**, abra mão das **duas** ações de recuperação para passar por abstinência supervisionada.

### Correção `[1.9]`, `[1.10]`, `[2.1]`, `[2.2]` & `[2.3]` — Hipergerador, Limpeza de Oráculos e Movimentos
1. **Em `especificacao-hipergerador.md`:**
   - Passar `depth` em `resolveTag(ref, depth = 0)` e rolar `dado_bizarrices` **exclusivamente quando `depth === 0`** (preservando os `10%` exatos por geração).
   - No `build_oracles_json.py`, gerar `slug` composto pela árvore de títulos Markdown (ex.: `perigo-com-vida`, `oportunidade-com-vida`, `engenharia-perigo`), mantendo fallback para `slug` curto quando único.
   - Adicionar suporte nativo na resolução para `⏵Ação + Tema` → `[ironsworn-base/acao-e-tema#acao] + [ironsworn-base/acao-e-tema#tema]`, `⏵Descritor + Foco`, `Role duas vezes` (executa `2×` na mesma subtabela com resultados distintos) e formatar `row.extra` entre parênteses (`"{row.text} ({row.extra})"`).
   - Corrigir `` `#tracos-de-chefe-nemesis` `` em `inimigos-tabela-mestra.md#L28` e `inimigos-modificadores-e-motivacoes.md#L24` para `[ashes-inspired/inimigos-modificadores-e-motivacoes#tracos-de-chefe-nemesis]`.
2. **Nos templates de `04-oraculos/missoes/` e `pessoas-papeis-e-problemas.md`:**
   - Reescrever o item `10` de `#recompensa-oferecida-pelo-patrono`: **`abrigo fiel, lealdade pessoal e uma Conexão verdadeira (o contratante não tem bens materiais)`** — encaixa perfeitamente após *"oferece {Recompensa}"* em todos os 6 templates!
   - Em `defender-assentamento.md#L29`, isolar `{Crise Paralela}` com pontuação própria e neutralizar singular/plural:
     > *"Um enclave caracterizado por **{Assentamento}** — liderado por **{Liderança Local}** — enfrenta uma crise urgente: **{Crise Paralela}** Para piorar, forças de **{Agressor}** (*{Escala}*, **{Modificador}**) avançam contra suas cercas (motivação: **{Motivação}**). Os moradores oferecem **{Recompensa}** para quem ajudar a preparar as defesas e repelir o ataque."*
3. **Em `04-movimentos.md` e `ironsworn-base/`:**
   - Em `04-movimentos.md`: adicionar em `TERMOS COMUNS` as definições de **Acerto** (*Sucesso Forte ou Fraco*), **Sucesso Crítico** (*Sucesso Forte com par nos d10*) e **Falha Crítica** (*Falha com par nos d10*); trocar `Atracado` por **`Estacionado / Acampado`**; trocar `Ironsworn` por **`Juramentado`**; remover `(veículo/carga)` de `Reabastecer` e `Reparar` (ou atrelá-lo explicitamente ao módulo *Porão Expandido*).
   - Em `biomas-planetside.md` e `ruinas-derelicts.md`: podar as subtabelas espaciais (`Atmosfera: Nenhuma`, `Sistema de anéis`, `Frota espacial`, `Trajes espaciais`, `75% Veículo de Comboio no Subsolo`), corrigir `do região` / `um único região` / `um Zona Verde`, e oferecer no Fluxograma 02 uma escolha clara: **Ruína Rápida (3 rolagens em `ashes-inspired`)** para cenas ágeis vs. **Complexo Profundo (`ruinas-derelicts`)** apenas para grandes *Vaults*/masmorras de múltiplos andares.

---

## 4. Oportunidades de Melhoria e Novas Ideias

### `4.1` Converter o Mapa de Setores Espaciais do `stargazer-ptbr` em **Mapa Hexagonal do Ermo**
Ao inspecionar `00.repos/stargazer-ptbr/stargazer/src/components/models.ts` (`ISector`, `ISectorCell`, `ERegion`), nota-se que nenhum arquivo de `05-web-stargazer/` especifica o que fazer com a aba de **Mapa de Setores** do Stargazer (que hoje desenha estrelas, planetas e *Terminus / Outlands / Expanse*). Em vez de esconder essa funcionalidade excelente:
- Desative `map.starfield` e aplique grade hexagonal estilo mapa topográfico / visor *Pip-Boy*.
- Mapeie o enum `ERegion` nativo para **3 Zonas de Perigo Terrestre**:
  - `Terminus` → **Rotas de Caravana / Fronteira Segura** (mais enclaves, radiação rara);
  - `Outlands` → **Ermo Disputado / Ruínas Urbanas** (equilíbrio clássico de saque e facções);
  - `Expanse` → **Zona Zero / Mar Incandescente** (radiação ambiental constante, saques Valor `4–5` e Dado de Bizarrices ativo em `8–10`).
- Troque os ícones de `Star / Planet / Starship` por **Marco de Estrada / Ruína / Comboio / Enclave / Abrigo Selado**. Você ganha um **hexcrawl pós-apocalíptico completo** aproveitando 90% do código já pronto no Stargazer!

### `4.2` "Verdades Vivas" — Conectar `campaign.truths` Diretamente ao Hipergerador e à Ficha
Como **Wasteforged** é *web-only*, as **12 Verdades do Ermo** não precisam ser texto estático esquecido após a Sessão 0:
- **Verdade 12 (*Bizarrices*)** pode setar automaticamente o seletor `config.weirdnessMode` (`desligado`, `padrao 10%` ou `wild-wasteland 20%`).
- **Verdade 7 (*Fauna e Flora = `01–33` Sem alterações*)** pode filtrar automaticamente resultados `[ashes-inspired/inimigos-mutantes]` na tabela mestra para feras selvagens famintas ou saqueadores humanos, evitando que o Hipergerador quebre o cenário realista que o próprio jogador escolheu!
- **Verdade 3 (*Pós-Cataclismo = `68–100` Superfície hostil*)** pode exibir um badge de alerta nos movimentos de viagem lembrando de acionar `Suportar Radiação (Problemático)` em todo Sucesso Fraco/Falha ao ar livre sem traje.

### `4.3` Incluir Radiação e Desgaste na Tabela de `Pagar o Preço`
Em sessões reais de *Starforged*, `Pagar o Preço` (`04-movimentos.md#L753-L775`) é rolado dezenas de vezes, mas a tabela atual veio intacta do espaço e **não tem uma única linha mencionando Radiação/Contaminação**. Se a Radiação depender apenas de o jogador lembrar manualmente, ela aparece pouco fora de reatores óbvios.
- **Sugestão prática:** Ajustar a faixa `39–44` em `Pagar o Preço` para:
  - `39–41`: *O terreno ou estrutura apresenta um perigo físico imediato*
  - `42–44`: *Vazamento, poeira tóxica ou foco radioativo atinge você (**Suportar Radiação**)*

### `4.4` Tags Leves de Componente no Registro de Sucata (`[Mecânica]`, `[Eletrônica]`, `[Química]`)
O sistema de Valor `1–5` de *Sundered Isles* é ágil, mas em pós-apocalipse metade da diversão de saquear é encontrar **a peça certa**. Sem adicionar contabilidade pesada, permita marcar opcionalmente uma **Tag** em cada lote do `IScrapLedger`:
- **`[Mecânica]`** (engrenagens, chapas, óleo), **`[Eletrônica/Nuclear]`** (válvulas, sensores, células) ou **`[Química/Médica]`** (ácidos, antissépticos, fungos).
- **Benefício simples:** Quando gastar um lote de Sucata cuja tag combina diretamente com a ação (ex.: `[Mecânica]` ao *Reparar*, `[Eletrônica/Nuclear]` para comprar *Fusion Core* ou melhorar módulo, `[Química]` na *Destilaria de Campo*), **receba `+1` de ímpeto**! Dá textura tática imediata a `saques-sucata-e-tecnologia.md` com custo zero de complexidade.

### `4.5` Botão "Sintonizar Rádio do Ermo" em `Iniciar uma Sessão` + Termômetro de Facções
- **Rádio do Ermo:** Em `Iniciar uma Sessão`, adicione no Hipergerador um botão **"Sintonizar Frequência Local"** que combina 1 rumor de `[ironsworn-base/assentamentos-e-faccoes#rumores]`, o status de 1 Relógio de Campanha ativo e um toque da época pré-guerra (música chiando, propaganda automática ou alerta de tempestade). É um gerador de abertura de sessão com cara 100% própria.
- **Reputação Simples na Aba de Facções:** Adicione em `IFaction` no Stargazer um campo de relação direta com o personagem/grupo (`Caçado [-2]` · `Hostil [-1]` · `Neutro [0]` · `Aliado [+1]` · `Idolizado [+2]`), dando impacto tangível imediato ao concluir contratos de `sabotar-faccao` ou `defender-assentamento`.

### `4.6` Quatro Novos Ativos para Fechar Arquétipos Clássicos do Pós-Apocalipse
Os 12 ativos atuais cobrem muito bem a base clássica, mas há **4 arquétipos icônicos do gênero** que enriqueceriam muito o catálogo (especialmente após a higienização CC BY 4.0 da Etapa 6):
1. **Devoto do Átomo / Cultista Irradiado (`Path`):** Segunda build voltada à Trilha de Radiação (além de *Ghoul*), focada em humanos que abraçam o brilho — ganhando `+Espírito` ou bônus em `+coração` conforme acumulam caixas de Radiação (alto risco / alta recompensa!).
2. **Biônico de Sucata / Ciborgue (`Path`):** Implantes improvisados que permitem sofrer `-1 Integridade/Saúde` ou gastar cargas eletrônicas para façanhas sobre-humanas (cobrindo perfeitamente a Verdade *Cyberpunk Hipercorporativo*).
3. **Voz do Ermo / Operador de Rádio (`Path` ou `Module`):** Interceptação de emboscadas, guerra psicológica, chamar suporte de aliados distantes e manipular boatos entre enclaves.
4. **Domador de Mutantes (`Path` ou `Companion: Fera Mutada`):** Contraparte selvagem do *Cão do Ermo*, permitindo criar vínculo com fauna local da Verdade 7 (*Réptil, Inseto ou Mamífero Mutante*).
