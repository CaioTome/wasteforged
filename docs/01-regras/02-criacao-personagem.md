---
id: regras-criacao-personagem
tipo: regras
versao: 3.0
---

# Criação de Personagem

Criar um personagem em **Wasteforged** segue fielmente a estrutura de *Ironsworn: Starforged* e *Sundered Isles*, mantendo compatibilidade direta com o `stargazer-ptbr` e aplicando as adaptações do Ermo.

---

## Passo 1 — Conceito e Identidade

Defina rapidamente quem você é no Ermo:
- **Nome, Pronomes e Codinome** *(ex.: "Fagulha", "Doutor", "Zero-Quatro")*.
- **Características Marcantes:** 2 ou 3 detalhes visuais ou de equipamento (ex.: *jaqueta de couro remendada com placas de sinalização, cicatriz de queimadura química, rádio de pulso quebrado*).
- **Histórico:** De onde você veio (um bunker selado, um enclave de sucata, um comboio nômade, uma zona de quarentena, uma tribo pós-máquinas) e o que deixou para trás.

---

## Passo 2 — Atributos (*Stats*)

Distribua os valores **`3, 2, 2, 1, 1`** entre os cinco atributos abaixo:

| Atributo | Equivalente Original | Equivalente no `stargazer-ptbr` | O que representa no Ermo |
| :--- | :---: | :---: | :--- |
| **Agilidade** | *Edge* | *Gume* | Reflexos, corrida, parkour, mira à distância, esquiva e direção de veículos. |
| **Carisma** | *Heart* | *Coração* | Coragem, empatia, negociação em enclaves, atendimento em clínicas, liderança e resiliência emocional. |
| **Corpo** | *Iron* | *Ferro* | Força bruta, vigor físico, combate corpo a corpo, suportar ferimentos/contaminação, operar *Power Armor* e intimidação. |
| **Sombra** | *Shadow* | *Sombra* | Furtividade, infiltração, arrombamento silencioso, blefe e uso de *Stealth Boy*. |
| **Mente** | *Wits* | *Centelha* | Sobrevivência, engenharia, medicina de campo, hackear terminais e vasculhar ruínas. |

---

## Passo 3 — Trilhas de Condição e Recursos

Configure suas trilhas iniciais na ficha:

| Trilha | Faixa | Valor Inicial | Função no Jogo |
| :--- | :---: | :---: | :--- |
| **Saúde** *(Health)* | `0` a `5` | `5` *(teto reduzido por Contaminação)* | Estado físico contra tiros, garras, explosões e quedas. Bloqueios de Contaminação (`X`) fecham as caixas da ponta direita. |
| **Espírito** *(Spirit)* | `0` a `5` | `5` | Moral, esperança e resiliência mental diante dos horrores, perdas e solidão do Ermo. |
| **Suprimentos** *(Supply)* | `0` a `5` | `5` | Provisões imediatas: munição, água, filtros, baterias e combustível tático de equipamentos pesados. |
| **Ímpeto** *(Momentum)* | `-6` a `+10` | `+2` *(Reset: `+2`)* | Vantagem narrativa acumulada; pode ser queimado para cancelar Dados de Desafio. |
| **Contaminação** *(Radiação / Doença)* | `0` a `10` caixas *(40 marcas)* | `0` | Barra de progresso cíclica para radiação, vírus mutante, esporos ou toxinas; ao completar 10 caixas, bloqueia `1` ponto de Saúde Máxima e reinicia. |

> **Registro de Sucata (*Riquezas / Salvage*):** Separado dos seus Suprimentos pessoais, registra lotes de sucata, moeda e relíquias de **Valor `1` a `5`** (além de tags opcionais de componente e **Manutenção** de veículos ou bases). Veja os detalhes completos em [`03-contaminacao-sucata-e-bizarrices.md`](03-contaminacao-sucata-e-bizarrices.md).

---

## Passo 4 — Escolher Ativos Iniciais

**Wasteforged** preserva integralmente as **6 categorias oficiais de Ativos** de *Starforged* e *Sundered Isles* para manter compatibilidade nativa com o `stargazer-ptbr` (talentos de combate fazem parte de **Caminhos**):

- **Caminho (*Path*):** Origens, mutações, profissões, perícias e especialidades de combate (ex.: *Morador de Vault*, *Ghoul*, *Mutante Adaptado*, *V.A.T.S.*, *Armamento Pesado*, *Stealth Boy*, *Químico do Ermo*, *Devoto da Contaminação*, *Biônico de Sucata*, *Voz do Ermo*).
- **Companheiro (*Companion*):** Aliado fiel com trilha própria de Saúde `0–4` (ex.: *Cão do Ermo*, *Domador de Mutantes*, parceiros humanos ou robôs).
- **Veículo de Comando (*Command Vehicle*):** Base móvel ou comboio principal do personagem/grupo (Integridade `0–5`).
- **Veículo de Apoio (*Support Vehicle*):** *Power Armor*, moto do ermo, drone ou veículo auxiliar (Integridade `0–4` ou `0–5`).
- **Módulo (*Module*):** Melhorias acopladas ao Veículo de Comando ou Base (ex.: *Arco de Descontaminação*, *Bancada de Armeiro*).
- **Feito (*Deed*):** Conquistas raras desbloqueadas durante a campanha por marcos narrativos (ex.: *Líder de Assentamento*).

> **Nota sobre Nomes no Site:** No `stargazer-ptbr`, os ativos oficiais de *Starforged* e *Sundered Isles* mantêm seus nomes oficiais (facilitando a transição para quem já conhece o sistema), enquanto qualquer ativo pode ser **renomeado livremente** na ficha. As **16 criações originais de Wasteforged** mantêm seus nomes próprios em [`02-ativos/02-ativos-criacoes-wasteforged.md`](../02-ativos/02-ativos-criacoes-wasteforged.md).

### Regra de Escolha Inicial
1. Escolha **3 Ativos iniciais** entre **Caminhos**, **Companheiros** e **Veículos de Apoio pessoais** (como *Power Armor* ou moto/veículo leve — recomendado começar com ao menos **1 Caminho** que defina sua origem ou papel no Ermo). A **1ª habilidade** de cada ativo já começa marcada.
2. *(Opcional — Campanha Motorizada ou em Grupo)* Se você ou o grupo começar com um **Veículo de Comando** (ou **Assentamento Base**), adicione-o gratuitamente junto com **1 Módulo** inicial. *(Quem começar a pé pode adquirir um Veículo de Comando depois via **Avançar** por 3 XP.)*

---

## Passo 5 — Impactos (*Impacts*)

Cada Impacto marcado reduz seu **Ímpeto Máximo** em **`-1`** e reduz seu **Reset de Ímpeto** em **`-1`** (se já houver 1 Impacto, o Reset cai para `+1`; com 2 ou mais Impactos, cai para `0`).

**Wasteforged** utiliza exclusivamente os impactos oficiais de *Starforged* (sem criar impactos extras órfãos): sequelas graves de contaminação ou mutação são cobertas por **Permanentemente Ferido**, e dependência química de *Chems* é coberta por **Atormentado**.

### Infortúnios (*Misfortunes*)
- **Ferido** *(Wounded)* — Você está seriamente machucado (`Saúde = 0` + falha em *Suportar Ferimentos*).
- **Abalado** *(Shaken)* — Você está traumatizado ou exausto mentalmente (`Espírito = 0` + falha em *Suportar Estresse*).
- **Despreparado** *(Unprepared)* — Você ficou sem provisões vitais (`Suprimentos = 0`).

### Efeitos Duradouros (*Lasting Effects*)
- **Permanentemente Ferido** *(Permanently Harmed)* — Sequela física irreversível (incluindo sequelas celulares graves de contaminação ou mutação severa permanente).
- **Traumatizado** *(Traumatized)* — Cicatriz psicológica profunda.

### Fardos (*Burdens*)
- **Condenado** *(Doomed)* — Marcado por uma fatalidade ou doença terminal.
- **Atormentado** *(Tormented)* — Perseguido por culpa, alucinações, dependência química (*Chems*) ou inimigo implacável.
- **Endividado** *(Indebted)* — Deve um favor, resgate ou carga impagável a alguém perigoso.

### Veículo Atual (*Current Vehicle*)
- **Avariado** *(Battered)* — O veículo sofreu danos estruturais graves e precisa de reparos sérios.
- **Irreparável** *(substitui Cursed)* — O veículo sofreu dano permanente e **jamais voltará a funcionar 100%** (pode continuar rodando com remendos, mas carrega essa falha crônica para sempre).

---

## Passo 6 — Trilhas de Legado, Propósito de Fundo e Conexão Inicial

- **Trilhas de Legado (`0` a `10` caixas cada):** **Missões** *(Quests)*, **Vínculos** *(Bonds)* e **Descobertas** *(Discoveries)*. Cada caixa completa concede **`2 XP`** para adquirir ou evoluir Ativos via **Avançar**.
- **Propósito de Fundo (*Background Vow*):** Crie **1 Propósito** de ranque *Extremo* ou *Épico* que representa seu grande objetivo no Ermo.
- **Conexão Inicial:** Crie **1 Conexão** (*Problemático* ou *Perigoso*) em um enclave próximo ou na estrada — alguém que confia em você e pode servir como primeiro gancho de missão.
- **Incidente Inicial:** Use uma das **Estruturas** em [`03-estruturas/missoes/`](../03-estruturas/missoes/) (ou um *Gancho* das suas Verdades) para definir seu primeiro **Propósito** ativo e mergulhar direto na cena de abertura!
