---
id: regras-contaminacao-sucata-bizarrices
tipo: regras
versao: 3.0
---

# Contaminação, Sucata e Dado de Bizarrices

Este documento detalha as três mecânicas que dão a identidade de **Wasteforged**, mantendo fidelidade estrutural ao ecossistema de *Ironsworn: Starforged* e *Sundered Isles* e usando os nomes próprios das criações de *Wasteforged* durante o desenvolvimento (a higienização de marcas registradas para publicação aberta CC BY 4.0 ocorrerá na Etapa 6).

---

## 1. Trilha de Contaminação (`10 Caixas / 40 Marcas`)

A exposição à **Contaminação** — seja radiação nuclear, vírus de zumbificação/mutação, esporos tóxicos ou venenos industriais — é acompanhada por uma **trilha de progresso cíclica de 10 caixas** (`4 marcas = 1 caixa`; `40 marcas = 10 caixas`).

Como **encher esta trilha é negativo**, a escala cresce no sentido intuitivo de gravidade (**Problemático → Épico**), funcionando como o **espelho exato** da escala de **Propósitos e Progresso** *(que vai de Problemático = 3 caixas até Épico = 1 marca)*:

| Ranque da Fonte | Avanço na Contaminação | Exposições até `1 Bloqueio (X)` | Exemplos no Ermo |
| :--- | :---: | :---: | :--- |
| **Problemático** *(Leve)* | `1 marca` *(¼ caixa)* | 40 exposições | Água não-tratada, comida pré-guerra embalada, poeira tóxica leve. |
| **Perigoso** *(Moderado)* | `2 marcas` *(½ caixa)* | 20 exposições | Chuva ácida, poça contaminada, ruína úmida, arranhão superficial de infectado. |
| **Formidável** *(Severo)* | `1 caixa` *(4 marcas)* | 10 exposições | Tempestade radioativa, barris tóxicos abertos, mordida de *Ghoul* ou criatura contaminada. |
| **Extremo** *(Intenso)* | `2 caixas` *(8 marcas)* | 5 exposições | Atravessar o *Glowing Sea*, sala de reator danificada, nuvem densa de esporos mutagênicos. |
| **Épico** *(Letal)* | `3 caixas` *(12 marcas)* | ~3–4 exposições | Núcleo aberto sem blindagem, explosão de *Mini-Nuke*, injeção direta de patógeno puro. |

> **Nota de Proteção (*Power Armor* / Traje Anti-Contaminação / *Rad-X*):** Estar protegido reduz a gravidade da fonte em **2 ranques para baixo**:
> - *Épico* (`3 caixas`) → *Formidável* (`1 caixa`)
> - *Extremo* (`2 caixas`) → *Perigoso* (`2 marcas`)
> - *Formidável* (`1 caixa`) → *Problemático* (`1 marca`)
> - *Perigoso* ou *Problemático* → **`0` (Filtrado / Ignorado)**
> *(Múltiplas proteções — ex.: Power Armor + Rad-X — reduzem até no máximo 3 ranques, nunca eliminando completamente uma fonte Épica.)*

### Gatilho de Ciclo e Bloqueio de Saúde Máxima
1. Toda vez que a **10ª caixa** da Trilha de Contaminação é completada (`40 marcas`), você marca **`1 Bloqueio (X)`** na ponta direita da sua trilha de **Saúde**:
   - `0 Bloqueios`: `[ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]` *(Saúde Máxima = 5)*
   - `1 Bloqueio`: `[ 1 ] [ 2 ] [ 3 ] [ 4 ] [ X ]` *(Saúde Máxima = 4)*
   - `2 Bloqueios`: `[ 1 ] [ 2 ] [ 3 ] [ X ] [ X ]` *(Saúde Máxima = 3)*
   - `3 Bloqueios`: `[ 1 ] [ 2 ] [ X ] [ X ] [ X ]` *(Saúde Máxima = 2)*
   - `4 Bloqueios`: `[ 1 ] [ X ] [ X ] [ X ] [ X ]` *(Saúde Máxima = 1)*
   - `5 Bloqueios`: `[ X ] [ X ] [ X ] [ X ] [ X ]` *(Saúde Máxima = 0)*
2. **Teto Efetivo:** Se sua Saúde atual estiver acima do novo teto, ela cai imediatamente para o teto. Curas de ferimentos (*Stimpaks*, descanso comum) **não** ultrapassam as caixas bloqueadas com `X` enquanto a contaminação não for tratada.
3. **Reinício da Barra:** Após marcar o bloqueio `X`, **zere a Trilha de Contaminação** (carregando eventuais marcas excedentes para o próximo ciclo para manter a matemática contínua).
4. **Colapso Celular:** Se sua Saúde Máxima já estiver em **`0`** (`5 Bloqueios`) quando um novo ciclo fechar, acione imediatamente o teste de **Colapso Celular** em **Suportar Contaminação** (`04-movimentos.md`).

### Como Tratar Contaminação (Integrado em `Curar`)
A descontaminação faz parte diretamente do movimento **`Curar`** (`04-movimentos.md`):
- Em um sucesso de **`Curar`** (incluindo atendimento em clínica de assentamento rolando **`+carisma`**, ou durante **`Estadiar`**), em vez de recuperar Saúde, você pode optar por **remover `1` caixa/bloqueio de Contaminação** — apagando `1 Bloqueio (X)` da Saúde Máxima (ou `1 caixa` / `4 marcas` da Trilha de Contaminação, caso não possua bloqueios) **sem zerar o progresso restante acumulado na trilha**.
- **Fármacos e Instalações:** Um ***RadAway*** (ou antiviral/soro equivalente) soma `+1` na rolagem de *Curar* para tratar contaminação e remove **`+1` caixa** da Trilha de Contaminação em um acerto. Um **Arco de Descontaminação** (Módulo) permite usar *Curar* para descontaminação sem custo em campo e potencializa a limpeza (veja o ativo em `02-ativos/`).

---

## 2. Sucata e Tampinhas (*Modelo Treasure & Wealth de Sundered Isles*)

Em **Wasteforged**, assim como em *Sundered Isles*, o jogo não obriga a contar cada parafuso ou *Cap* individualmente. Seus **Suprimentos** (`0–5`) representam provisões imediatas na mochila (munição, água, *Fusion Cores* sobressalentes, filtros); já o seu **Registro de Sucata** (*Ledger*, equivalente ao *Registro de Tesouro* de *Sundered Isles*) acompanha reservas maiores de sucata valiosa, *Caps* (tampinhas), peças pré-guerra e cargas comerciais usadas para **negociar, manter *Power Armor*/veículos/bases, contratar serviços e obter melhorias**.

### Adquirindo Sucata e Achados (Valor `1` a `5`)
Sempre que você encontrar, saquear ou receber um pagamento relevante, registre o lote com um **Valor de `1` a `5`**:

| Valor | Exemplos no Ermo |
| :---: | :--- |
| **`1`** | Sucata comum utilizável, bolsa modesta de *Caps*, lote pequeno de munição/ferragens, relíquia banal. |
| **`2`** | Componentes eletrônicos intactos, pagamento justo em *Caps*, arma bem modificada, pequeno estoque de *Stimpaks/RadAway*. |
| **`3`** | Peças de *Power Armor*, *Fusion Cores* intactos, pagamento generoso, equipamento raro pré-guerra, grande carregamento. |
| **`4`** | Veículo capturado funcional, pagamento extraordinário, protótipo de laboratório, cofre de *Vault*. |
| **`5`** | Comboio inteiro, estoque estratégico de purificador/reator, tecnologia pré-guerra incomparável. |

*(Esses valores são abstratos: 5 itens de Valor `1` não equivalem literalmente a 1 item de Valor `5`, mas podem ser tratados assim na mesa por simplicidade.)*

### Tags Leves de Componente *(Opcional)*
Para dar textura tática ao saque sem criar contabilidade pesada, você pode marcar opcionalmente **1 Tag de Componente** em cada lote do Registro de Sucata:
- **`[Mecânica]`** — engrenagens, chapas, molas, rolamentos, óleo, peças de motor.
- **`[Eletrônica/Nuclear]`** — válvulas, sensores, microchips, placas de circuito, células de energia.
- **`[Química/Médica]`** — ácidos, antissépticos, reagentes, antibióticos, fungos medicinais.

> **Benefício da Tag:** Sempre que gastar um lote de Sucata cuja tag combina diretamente com a ação realizada (ex.: `[Mecânica]` ao *Reparar* ou fabricar armas, `[Eletrônica/Nuclear]` para comprar *Fusion Core* ou instalar módulo eletrônico, `[Química/Médica]` na *Destilaria de Campo* ou em *Curar*), **receba `+1` de ímpeto**!

### Atualizando o Registro (*Ledger*)
- Cada linha do registro possui **5 círculos** (`○ ○ ○ ○ ○`).
- Ao adquirir um item, marque um símbolo `+` nos círculos correspondentes ao seu Valor.
- Ao gastar parcialmente um lote divisível (como *Caps*, sucata comum ou estoque de comércio), preencha o círculo gasto. Quando todo o valor for consumido, risque a entrada.
- **Alternativa Simplificada (Total Acumulado):** Se preferir menos controle individual, use a **Trilha de Riquezas (`WealthTrack`)** do `stargazer-ptbr` para *Caps*/sucata divisível e reserve a lista detalhada apenas para relíquias e peças únicas.

### Gastando e Convertendo Sucata *(Permissão Narrativa + Compra Limitada)*
Seguindo *Sundered Isles*, **gastar Sucata não concede bônus numéricos diretos em rolagens** — ela concede **permissão narrativa** e paga custos logísticos:
- **Habilitar serviços e movimentos:** Pagar uma oficina permite escolher *"Em uma Instalação"* ao usar **Reparar**; contratar um guia permite **Traçar um Curso** em vez de *Empreender uma Expedição*; trocar sucata/Caps em um entreposto permite acionar **Reabastecer**; pagar um artesão + gastar XP permite adquirir um novo **Módulo** via **Avançar**.
- **Resolver custos de Sucesso Fraco:** Em um Sucesso Fraco de *Compelir* (*"o acordo vem com uma exigência ou complicação"*), você pode oferecer um lote de Sucata/*Caps* para fechar o acordo.
- **Compra Direta Limitada ao Estadiar *(calibrada para Power Armor / Consumo Tático)*:** Ao **Estadiar** em um assentamento com mercado ativo, você pode gastar **`1` ponto de Valor em Sucata** para comprar munição especial ou *Fusion Cores*, recebendo **`+1` Suprimento adicional** (**máximo `1×` por Estadia**). *(Sem limite, a conversão 1:1 destruiria a escassez de Suprimentos; com o limite de 1×/Estadia, ela sustenta builds de Power Armor sem eliminar a tensão tática.)*
- **Conversão de Item Indivisível (`-1 passo`):** Para liquidar um item grande e indivisível (ex.: um veículo saqueado de Valor `4`) em *Caps* ou sucata fracionável, apague a entrada antiga e crie uma nova **1 passo abaixo** (mínimo `1` — no exemplo, Valor `3`), refletindo a margem do mercador.

### Lidando com Manutenção (*Upkeep*)
Se você mantém *Power Armor*, veículo, comboio, oficina ou equipe, defina seu custo recorrente de **Manutenção (`1` a `5`)**:

| Manutenção | Exemplo no Ermo |
| :---: | :--- |
| **`1`** | *Power Armor* em uso ativo, moto blindada ou buggy leve. |
| **`2`** | Caminhão-oficina, furgão blindado ou pequeno posto avançado. |
| **`3`** | Comboio comercial ou pequeno assentamento com milícia. |
| **`4`** | Assentamento fortificado médio ou frota de comboios. |
| **`5`** | Grande enclave ou rede regional de assentamentos. |

- A **Manutenção** é paga ao **Estadiar** (cobrindo lubrificantes, selos de contaminação, reparos rotineiros e provisões da equipe).
- Se você **não puder pagar a Manutenção**, sua equipe/comunidade fica insatisfeita e sua *Power Armor* ou veículo começa a deteriorar (ganhando complicações ou exigindo novas missões de coleta).

---

## 3. Dado de Bizarrices (*Wild Wasteland / Modelo Cursed Die de Sundered Isles*)

O **Dado de Bizarrices** reproduz integralmente o funcionamento do *Cursed Die* de *Sundered Isles* (evocando o traço *Wild Wasteland* de *Fallout*), trazendo humor ácido, experimentos corporativos bizarros de *Vaults* e fenômenos anômalos do Ermo:

### Regra Padrão
1. Ao rolar qualquer oráculo compatível (ou acionar uma **Estrutura**), adicione **1d10 extra de cor diferente** (o *Dado de Bizarrices*). Em **Estruturas** encadeadas, o Dado de Bizarrices é rolado **apenas uma vez na chamada principal** (preservando a probabilidade exata escolhida pela campanha).
2. Se o Dado de Bizarrices cair em **`10`** (`0` no d10 — `10%` por rolagem; média de `0,8` eventos por sessão de 8 rolagens), o resultado é **Bizarro/Anômalo**: consulte a variante bizarra daquela tabela ou anexe um elemento de `[ironsworn-base/bizarrices-cursed-die]` / `[ashes-inspired/mutacoes-e-anomalias]`.

### Personalizando a Probabilidade *(Opções Oficiais de Sundered Isles)*
Role o Dado de Bizarrices **apenas quando um toque insólito fizer sentido**. Para ajustar conforme a Verdade *Bizarrices* da campanha:
- **Realismo Sombrio (`d20 = 20`, 5%):** ~`0,4` evento/sessão (`34%` de chance de ≥1 por sessão).
- **Padrão Fallout (`d10 = 10`, 10%):** ~`0,8` evento/sessão (`57%` de chance de ≥1 por sessão).
- **Wild Wasteland (`d10 = 9–10`, 20%):** ~`1,6` eventos/sessão (`83%` de chance de ≥1 por sessão).
- **Zona Anômala (`d4 = 4`, 25% ou `d10 = 8–10`, 30%):** ~`2,0–2,4` eventos/sessão (`90–94%` de chance de ≥1 por sessão).

### Mais Bizarrices (Oráculos Abstratos e Sim/Não)
- **Oráculos Abstratos (*Ação/Tema, Descritor/Foco*):** Se o Dado de Bizarrices ativar, interprete o par de palavras com uma conotação estranha, perturbadora ou retrofuturista absurda.
- **Consultar o Oráculo (Sim/Não):** Role o Dado de Bizarrices junto; se ativar, a resposta Sim ou Não vem acompanhada de uma reviravolta bizarra ou inesperada.

---

## 4. Fármacos e Químicos (*Chems*)

Substâncias químicas pré-guerra ou destiladas em laboratórios de sucata oferecem fôlego tático, mas carregam risco de desgaste e dependência.

**Como pagar o custo de um Fármaco:** Qualquer personagem sem doses registradas na carta de *Químico do Ermo* pode usar um fármaco escolhendo **uma** das opções abaixo *(nunca ambas juntas)*:
- Gastar **`1` Suprimento** diretamente via **`Sacrificar Recursos (-1)`** (retirando do kit da mochila), **ou**
- Rolar **`Conferir Equipamento`** normalmente (em *Sucesso Forte* você tem a dose sem gastar Suprimentos; em *Sucesso Fraco* paga `-1 Suprimento` ou `-2 Ímpeto`; em *Falha* não tem o fármaco).

| Fármaco | Efeito em Jogo | Custo / Risco |
| :--- | :--- | :--- |
| ***Stimpak*** *(Estimulante)* | Ao usar **Curar** em campo para tratar ferimentos, some `+1` na rolagem e recupere `+1 Saúde` adicional em um acerto. | `1` dose *(Químico)*, **`Sacrificar Recursos (-1)`** ou **`Conferir Equipamento`**. |
| ***RadAway*** *(Descontaminante / Antiviral)* | Ao usar **Curar** em campo para tratar contaminação, some `+1` na rolagem e remova **`+1` caixa** adicional da Trilha de Contaminação em um acerto *(além do efeito normal de Curar)*. | `1` dose *(Químico)*, **`Sacrificar Recursos (-1)`** ou **`Conferir Equipamento`**. |
| ***Rad-X*** *(Bloqueador)* | Reduz a gravidade de fontes de **Contaminação** em **`2 ranques` para baixo** durante a cena ou expedição. | `1` dose *(Químico)*, **`Sacrificar Recursos (-1)`** ou **`Conferir Equipamento`**. |
| **Fármaco de Combate** *(Jet / Psycho / Buffout / Mentats)* | Ao injetar, receba **`+1` de ímpeto** imediato e escolha um atributo físico ou mental para somar **`+1`** até o fim da cena. | Na **primeira Falha** que você rolar na cena (ou ao **fim da cena**, o que vier primeiro), sofra o rebote químico: acione **Suportar Estresse (-1)**. Em uma **Falha Crítica** durante a cena, sofra **Suportar Estresse (-2)** e marque **Atormentado** *(dependência/abstinência química)*. |
