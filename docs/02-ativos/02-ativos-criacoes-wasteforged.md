---
id: ativos-criacoes-wasteforged
tipo: lista-ativos-criacoes
versao: 4.0
---

# Lista 2 — Criações Originais do Cenário Wasteforged

Esta lista reúne os **16 Ativos novos** criados especificamente para **Wasteforged** (sem duplicar ativos de *Starforged* ou *Sundered Isles*).

> **Nota sobre Sintéticos:** Sintéticos avançados são praticamente indistinguíveis de humanos e não exigem ativo separado. Para sintéticos antigos ou visivelmente mecânicos, utilize os ativos oficiais *Construto* (*Sundered Isles*), *Robô de Protocolo* ou *Aprimorado* (*Starforged*), ou o novo ativo **Biônico de Sucata** abaixo.

Todos os ativos abaixo utilizam as **6 categorias oficiais** do `stargazer-ptbr`, os atributos atualizados (**Agilidade, Carisma, Corpo, Sombra, Mente**), a nomenclatura oficial (**Sucesso Crítico / Sucesso Forte / Sucesso Fraco / Falha / Falha Crítica**) e estão exportados em [`wasteforged-assets-stargazer.json`](wasteforged-assets-stargazer.json).

---

## Caminhos (`Path`) — Origens e Mutações

### 1. Morador de Vault *(Vault Dweller)*
*Tipo: `Path` | Subtítulo: Caminho de Origem | Campo: `Número do Vault`*
- [x] **Educação de Vault-Tec:** Você cresceu sob luzes fluorescentes e manuais pré-guerra (e carrega um *Pip-Boy* funcional). Ao usar *Coletar Informações* ou operar terminais e sistemas de *Vault* com `+mente`, some `+1` e receba `+1` de ímpeto em um acerto.
- [ ] **Boa-Fé do Subsolo:** Ao *Estadiar* ou *Compelir* moradores do Ermo apelando para cooperação ou troca justa com `+carisma`, você pode rerrolar `1` dado.
- [ ] **Kit de Emergência do Vault:** Uma vez por expedição, ao usar *Conferir Equipamento*, some `+1`; em um **sucesso forte**, você encontra um item técnico ou médico pré-guerra preservado (*Stimpak*, *RadAway*, *Holotape*) e ganha `+1` de ímpeto.

### 2. Ghoul *(Filho da Contaminação)*
*Tipo: `Path` | Subtítulo: Caminho de Mutação / Origem*
- [x] **Metabolismo Irradiado:** Seus **2 primeiros Bloqueios (`X`)** de Contaminação não reduzem sua Saúde Máxima (sua Saúde só começa a ser bloqueada a partir do 3º `X`, caindo para `4` com `3X`, `3` com `4X` e `2` com `5X`). Além disso, **uma vez por cena**, ao completar a 10ª caixa da Trilha de Contaminação (exceto em *Surto Feral*), **zere a barra normalmente** e escolha recuperar `+1` de Saúde (até o teto efetivo) em vez de marcar um Bloqueio (`X`).
- [ ] **Presença Macabra:** Ao *Compelir* pela intimidação ou resistir ao horror do Ermo em *Suportar Estresse*, some `+1`.
- [ ] **Brilho Regenerativo:** Uma vez por cena, ao entrar em uma área altamente contaminada (*Formidável* ou maior) ou enfrentar *Glowing Ones* / mutantes irradiados, recupere `+1` de Saúde ou receba `+1` de ímpeto.

### 3. Mutante Adaptado
*Tipo: `Path` | Subtítulo: Caminho de Mutação | Campo: `Traço Físico Visível`*
- [x] **Fisiologia do Ermo:** Escolha um atributo físico (`+corpo` ou `+agilidade`) ligado à sua mutação. Ao usá-lo em *Enfrentar o Perigo* aproveitando essa característica, some `+1` e receba `+1` de ímpeto em um **sucesso forte**.
- [ ] **Estômago de Chumbo:** Você reduz em **2 ranques para baixo** toda exposição à Contaminação vinda de água não-tratada, comida pré-guerra ou carne mutante, e pode ingerir provisões que fariam um humano comum adoecer.
- [ ] **Surto Evolutivo:** Ao tirar um **sucesso forte** em *Suportar Ferimentos* ou *Suportar Contaminação*, receba `+2` de ímpeto.

---

## Caminhos (`Path`) — Especialidades Táticas e Técnicas do Ermo

### 4. V.A.T.S. *(Mira Assistida)*
*Tipo: `Path` | Subtítulo: Caminho de Combate*
- [x] **Disparo Localizado:** Ao *Garantir uma Vantagem* travando mira em um ponto fraco antes de atirar com `+agilidade` ou `+mente`, some `+1`. Em um acerto, seu próximo *Atacar* soma `+1` e, se acertar, marca **`+2 marcas` extras**.
- [ ] **Cadência Calculada:** Quando estiver *No Controle* e usar *Atacar* contra múltiplos inimigos, você pode dividir o progresso causado entre dois alvos na mesma cena.
- [ ] **Acerto Crítico:** Em um **sucesso crítico** (ou ao queimar ímpeto para obter **sucesso forte**) em um ataque, você causa um efeito tático imediato (desarmar, cegar, quebrar armadura ou imobilizar o alvo).

### 5. Armamento Pesado *(Fat Man & Explosivos)*
*Tipo: `Path` | Subtítulo: Caminho de Consumo Tático*
- [x] **Disparo Devastador:** Antes de rolar *Atacar* (ou *Enfrentar o Perigo* para demolir uma barreira), você pode usar **`Sacrificar Recursos (-1)`** para disparar munição pesada ou *Mini-Nuke*. Em um acerto de *Atacar*, **marque progresso mais uma vez** (totalizando 3× o ranque do combate; contra um alvo *Problemático*, elimine-o imediatamente). Em uma **falha**, além de *Pagar o Preço*, o disparo causa dano colateral na área.
- [ ] **Carga Experimental:** Quando usar `Sacrificar Recursos (-1)` para disparar, o impacto ignora blindagem pesada e atinge todos os alvos próximos na área.
- [ ] **Saqueador de Paiol:** Ao saquear depósitos militares ou bunkers pré-guerra com **sucesso forte**, recupere `+1` de Suprimentos automaticamente.

### 6. Stealth Boy *(Infiltração Óptica)*
*Tipo: `Path` | Subtítulo: Caminho de Consumo Tático*
- [x] **Campo Óptico:** Ao iniciar uma infiltração ou fuga furtiva, você pode usar **`Sacrificar Recursos (-1)`** para ativar a camuflagem óptica **até o fim da cena** (ou até você *Atacar* / *Confrontar*). Enquanto ativa, some **`+1`** em movimentos com `+sombra` (`+2` na primeira rolagem após ativar) e ignore cobertura visual comum.
- [ ] **Fantasma do Ermo:** Ao tirar um **sucesso fraco** enquanto estiver sob camuflagem óptica, você não é detectado — o custo se manifesta apenas como atraso, desvio de rota ou desgaste da bateria.
- [ ] **Célula Auxiliar:** Na primeira vez em cada sessão que ativar o *Stealth Boy*, o custo de Suprimentos é `0`.

### 7. Químico do Ermo *(Chems)*
*Tipo: `Path` | Subtítulo: Caminho Técnico | Medidor de Estoque de Doses: `0–4`*
- [x] **Destilaria de Campo:** **Uma vez por Estadia** (ou ao usar uma bancada química equipada em segurança), você pode gastar `1` ponto de Valor em Sucata para preparar **`+2` Doses** no seu *Estoque de Doses* (`0–4`) de fármacos (*Stimpak*, *RadAway*, *Rad-X* ou *Fármaco de Combate*). *(Se gastar Sucata com tag `[Química/Médica]`, receba também `+1` de ímpeto.)*
- [ ] **Tolerância Química:** Ao usar um *Fármaco de Combate*, você ignora a penalidade de *Suportar Estresse (-1)* em falhas comuns (mantendo apenas o rebote de fim de cena ou de Falha Crítica) e soma `+1` ao resistir ao estresse ou ao impacto *Atormentado* causado por fármacos.
- [ ] **Fórmula Potencializada:** Seus *RadAways* removem `+1` caixa adicional na Trilha de Contaminação (ou `+1` Bloqueio `X` adicional em um *sucesso crítico* de *Curar*); seus *Stimpaks* concedem `+1` de ímpeto além da cura.

### 8. Devoto da Contaminação *(Cultista Irradiado)*
*Tipo: `Path` | Subtítulo: Caminho de Fé e Resiliência*
- [x] **Abraço do Brilho:** Enquanto possuir pelo menos `1` Bloqueio (`X`) de Contaminação ou `5+` caixas marcadas na Trilha de Contaminação, some `+1` ao rolar `+carisma` para inspirar, pregar, *Compelir* pela fé ou resistir ao desespero em *Suportar Estresse*.
- [ ] **Zelo Fanático:** Uma vez por cena, quando sofrer exposição em *Suportar Contaminação* de ranque *Perigoso* ou maior, receba `+1` de Espírito ou `+2` de ímpeto.
- [ ] **Mártir do Ermo:** Ao realizar *Encarar a Morte*, *Encarar a Desolação* ou o teste de *Colapso Celular* em *Suportar Contaminação*, some `+1` e, em um **sucesso forte**, receba `+2` de ímpeto.

### 9. Biônico de Sucata *(Ciborgue)*
*Tipo: `Path` | Subtítulo: Caminho Cibernético | Campo: `Tipo de Implante`*
- [x] **Implante Improvisado:** Ao *Enfrentar o Perigo* ou *Ganhar Terreno* forçando sua prótese ou implante além do limite humano, você pode escolher sofrer *Suportar Ferimentos (-1)* (ou *Sacrificar Recursos (-1)* em baterias) para somar `+2` na rolagem.
- [ ] **Interface Direta:** Ao *Coletar Informações* ou invadir terminais, drones e fechaduras eletrônicas conectando seu implante com `+mente`, some `+1` e receba `+1` de ímpeto em um acerto.
- [ ] **Recalibração de Campo:** Você pode acionar *Reparar* sobre seus próprios implantes (como equipamento) para recuperar `+1` de Saúde por `2` pontos de reparo ou apagar o impacto *Ferido* por `3` pontos.

### 10. Voz do Ermo *(Operador de Rádio)*
*Tipo: `Path` | Subtítulo: Caminho de Comunicação e Inteligência*
- [x] **Frequência Aberta:** Ao *Coletar Informações* interceptando transmissões, coordenando aliados ou sintonizando a Rádio do Ermo com `+mente` ou `+carisma`, some `+1`; em um acerto, descubra também a intenção ou posição aproximada de um grupo próximo.
- [ ] **Guerra Psicológica:** Ao *Compelir* ou *Garantir uma Vantagem* transmitindo alertas falsos, interferência eletrônica ou boatos pelo rádio com `+sombra` ou `+carisma`, some `+1` e receba `+1` de ímpeto em um **sucesso forte**.
- [ ] **Sinal de Socorro:** Uma vez por sessão, ao transmitir um pedido de apoio para suas Conexões ou aliados distantes em uma crise, role `+carisma`: em um **sucesso forte**, reforços, cobertura ou suprimentos chegam a tempo; em um **sucesso fraco**, a ajuda vem com atraso ou custo; em uma **falha**, alguém indesejado intercepta sua localização (*Pagar o Preço*).

---

## Veículo de Apoio (`Support Vehicle`)

### 11. Power Armor *(Armadura Motorizada)*
*Tipo: `Support Vehicle` | Subtítulo: Armadura Motorizada | Medidor de Integridade: `0–5` | Campo: `Modelo (T-45 / T-51 / T-60 / X-01)`*
- [x] **Chassi & Fusion Core:** Ao iniciar uma expedição (ou ativar a armadura em combate caso esteja desligada), use **`Sacrificar Recursos (-1)`** para energizá-la até o fim da expedição (ou da cena, se ativada apenas para um combate isolado). Enquanto energizada, some `+1` ao rolar `+corpo` em força bruta ou intimidação; além disso, quando sofrer dano físico, você pode absorver o impacto no chassi acionando **`Resistir a Danos`** (somando `+1`) em vez de *Suportar Ferimentos*. *(Sem carga, o peso morto impõe `-1` em rolagens de `+agilidade` e impede o uso das demais habilidades da carta.)*
- [ ] **Revestimento de Chumbo & Servo-Braços:** Enquanto energizada, reduz fontes de Contaminação em **2 ranques para baixo** (*Perigoso/Problemático* = `0`) e permite operar armas pesadas sem penalidade.
- [ ] **Jetpack / Sobrecarga:** Uma vez por combate, enquanto energizada, você pode usar **`Sacrificar Recursos (-1)`** para obter um **sucesso forte automático** em *Ganhar Terreno* ou *Reagir Sob Fogo* saltando sobre o campo de batalha; se aterrissar esmagando inimigos próximos, marque também **`+2 marcas`** no objetivo.

---

## Companheiros (`Companion`)

### 12. Cão do Ermo *(Dogmeat)*
*Tipo: `Companion` | Subtítulo: Companheiro Animal | Medidor de Saúde: `0–4` | Campo: `Nome`*
- [x] **Farejador Leal:** Ao *Coletar Informações* rastreando pegadas, emboscadas ou saques escondidos, some `+1` e receba `+1` de ímpeto em um acerto.
- [ ] **Presas de Guarda:** Quando estiver *No Controle*, o cão pode segurar ou distrair um alvo humanoide/pequeno; ao *Atacar* ou *Garantir uma Vantagem* contra esse alvo, some `+1`.
- [ ] **Sacrifício Protetor:** Uma vez por cena, o cão pode absorver `1` ponto de dano físico direcionado a você (marcando na trilha de Saúde dele via *Companheiro Sofre Dano*).

### 13. Domador de Mutantes *(Fera Mutada)*
*Tipo: `Companion` | Subtítulo: Companheiro Selvagem | Medidor de Saúde: `0–4` | Campo: `Nome e Espécie (Réptil / Inseto / Mamífero)`*
- [x] **Vínculo Selvagem:** Sua fera fareja zonas contaminadas e predadores antes de você. Ao *Empreender uma Expedição* ou *Enfrentar o Perigo* em terreno selvagem ou contaminado com a ajuda dela, some `+1` e receba `+1` de ímpeto em um **sucesso forte**.
- [ ] **Instinto Predador:** Quando você *Atacar* ou *Confrontar* em conjunto com sua fera, some `+1`; em um acerto, marque **`+1 marca` extra** no objetivo de combate.
- [ ] **Pele Adaptada:** Sua fera é imune a Contaminação ambiental (*Problemático* a *Formidável*) e, ao acionar *Companheiro Sofre Dano* contra ataques físicos ou tóxicos, soma `+1`.

---

## Módulos (`Module`)

### 14. Arco de Descontaminação
*Tipo: `Module` | Subtítulo: Módulo de Veículo de Comando ou Base*
- [x] **Limpeza de Base:** Quando você e seus aliados retornarem ao veículo/base, podem usar **`Curar`** para tratar Contaminação sem pagar custo de Sucata em assentamentos e somando **`+1`** na rolagem; em um **sucesso forte**, remove `1` Bloqueio (`X`) **e** `2` caixas da Trilha de Contaminação (ou `2` Bloqueios `X`).
- [ ] **Filtros Selados:** Enquanto estiverem abrigados dentro do veículo/base, ignoram completamente tempestades radioativas, nuvens tóxicas e esporos externos.
- [ ] **Purificação de Estoque:** Ao *Reabastecer* água ou comida contaminada usando o veículo/base, remova a contaminação dos suprimentos sem custo adicional.

### 15. Bancada de Armeiro
*Tipo: `Module` | Subtítulo: Módulo de Veículo de Comando ou Base*
- [x] **Manutenção em Estrada:** Você pode realizar *Reparar* escolhendo *"Em uma Instalação"* mesmo longe de assentamentos, além de desmontar Sucata em campo.
- [ ] **Modificação de Armas:** Ao gastar `1` ponto de Valor em Sucata na bancada antes de uma expedição, prepare uma arma principal com ajuste tático (`+1` de ímpeto em acertos de *Atacar* durante a expedição; se a Sucata tiver tag `[Mecânica]`, receba `+1` de ímpeto imediato).
- [ ] **Forja de Relíquias:** Ao gastar `2` pontos de Valor em Sucata rara, você pode restaurar equipamentos pré-guerra danificados ou remover o estado *Avariado* de uma *Power Armor* com `+1` na rolagem.

---

## Feitos (`Deed`)

### 16. Líder de Assentamento
*Tipo: `Deed` | Subtítulo: Requisito — Fundar ou assumir a proteção de um Enclave | Campo: `Nome do Enclave`*
- [x] **Rede de Suprimentos:** Ao *Estadiar* no seu enclave, some `+1` em *Reabastecer* e *Curar*, e reduza o custo de Manutenção (*Upkeep*) em `1` (mínimo `0`).
- [ ] **Linha de Produção:** Toda vez que você cumprir um *Propósito* relevante para a região, seu enclave gera `1` lote de Sucata (Valor `1` ou `2`) ou `+1` de Suprimentos.
- [ ] **Milícia Organizada:** Ao defender o enclave em *Entrar em Combate* ou *Batalhar*, some `+2` na rolagem.
