---
id: estrutura-interacao-social-loop
origem: estruturas
categoria: interacao-social
tipo: estrutura-mestre
---

# Estrutura de Interação Social, Assentamentos e Facções

Os assentamentos (enclaves, entrepostos, fortes e abrigos abertos) funcionam como **âncoras de respiro, comércio e intriga política** entre expedições. Esta Estrutura amarra o movimento **Estadiar**, a economia de **Sucata (*Treasure Ledger / Upkeep*)**, a **Reputação de Facções** e os **Relógios de Campanha**.

```mermaid
flowchart TD
    A["Chegada ao Assentamento"] --> B{"Assentamento novo?"}
    B -->|Sim| C["Estrutura: chegada-em-enclave<br/>(Tags + Liderança + Crise Imediata)"]
    B -->|Não| D["Checar Reputação & Relógios de Campanha"]
    C --> D
    D --> E["Estadiar (+carisma)<br/>(Recuperação, Reparos e Trocas)"]
    E --> F1["Economia de Sucata<br/>Pagar Manutenção / Compra 1x / Converter (-1 passo)"]
    E --> F2["Recuperação (Sucesso Forte Automático)<br/>Curar (Saúde ou Contaminação) / Reconfortar / Reparar / Reabastecer"]
    E --> F3["Vínculos, Conflitos & Rumores<br/>Estrutura: negociacao-e-conflito-social / Rádio do Ermo"]
    F1 --> G["Atualizar Relógios de Campanha<br/>(apenas se passaram dias e não checou ao Iniciar Sessão)"]
    F2 --> G
    F3 --> G
    G --> H{"Algum Relógio encheu?"}
    H -->|Sim| I["Disparar Evento de Crise / Virada Regional"]
    H -->|Não| J["Assumir Novo Propósito ou Partir em Expedição"]
    I --> J
```

---

## 1. Gerando um Novo Enclave em 1 Minuto

Quando os personagens avistam ou chegam a um assentamento ainda não mapeado (ou use a Estrutura pronta [`chegada-em-enclave.md`](chegada-em-enclave.md)):

1. **Identidade e Produção:** Role 1–2 tags em `[ashes-inspired/enclaves-e-crises#tags-de-assentamento-enclave]` (ex.: *Poço de Água Limpa, Entreposto de Caravanas, Fortaleza de Sucata, Estufa Subterrânea*).
2. **Quem Manda Aqui:** Role `[ashes-inspired/enclaves-e-crises#lideranca-local]` (ex.: *Conselho de Anciãos, Xerife Eleito, Tirano de Milícia, IA Administrativa*).
3. **Crise Imediata:** Role `[ashes-inspired/enclaves-e-crises#crises-imediatas-do-enclave]` — isso cria imediatamente um **Relógio de Campanha** (4, 6 ou 8 segmentos) e possíveis contratos para o grupo.
4. **Sabor e Facção Presente *(opcional)*:** Use `[ironsworn-base/assentamentos-e-faccoes]` (`#tipo`, `#influencia`, `#projetos`, `#peculiaridades`, `#rumores`) para conectar o enclave a uma facção regional maior.

---

## 2. O Ciclo de Descanso e Manutenção (**Estadiar**)

Ao passar tempo seguro em um assentamento, acione **Estadiar** (`+carisma`, `01-regras/04-movimentos.md`) e resolva em ordem:

### A. Economia de Sucata e Manutenção (*Sundered Isles Upkeep*)
Seguindo as regras de [`01-regras/03-contaminacao-sucata-e-bizarrices.md`](../../01-regras/03-contaminacao-sucata-e-bizarrices.md):
1. **Manutenção de Ativos Pesados:** Se o grupo possui **Veículo de Comando**, **Veículo de Apoio**, **Power Armor** ou base com custo de manutenção, pague o nível de **Manutenção** (`1–5`) riscando pontos de Valor do seu Registro de Sucata. Não pagar impede reparos completos ou impõe penalidade narrativa/desgaste na próxima saída.
2. **Negociar e Comprar Provisões:** Use **Vasculhar & Negociar Sucata**:
   - **Permissão Narrativa:** Gastar um lote de Valor compatível compra munição especial, peças raras, acesso médico, suborno ou habilita *Reabastecer*/*Reparar em Instalação* sem contar moedas. Se o lote gasto tiver uma tag de componente (`[Mecânica]`, `[Eletrônica/Nuclear]`, `[Química/Médica]`) que combine com a ação, **receba `+1` de ímpeto**.
   - **Compra Direta Limitada (`1× por Estadia`):** Em um assentamento com mercado ativo, você pode gastar `1` ponto de Valor em Sucata/*Caps* para comprar *Fusion Cores* ou munição pesada (`+1 Suprimento`, **máximo 1× por Estadia**).
   - **Liquidar Item Único (`-1 passo`):** Ao converter um item grande e indivisível de Valor `V` em *Caps*/sucata divisível, crie a nova entrada com Valor `V - 1` (mínimo `1`).

### B. Recuperação Física, Mental e de Contaminação (Sucesso Forte Automático)
Em **Estadiar** (Sucesso Forte = 2 ações cada; Sucesso Fraco = 1 ação cada, máx. 3 no grupo), cada escolha é resolvida como **Sucesso Forte automático** *(sem precisar rolar)* dentre os 4 movimentos oficiais de recuperação:
- **Curar:** Recupera **Saúde** (apaga *Ferido* + `+2` Saúde, ou `+3` Saúde) **ou** remove **`1` caixa/bloqueio de Contaminação** (sem zerar o progresso acumulado na barra).
- **Reconfortar:** Recupera **Espírito** (apaga *Abalado* + `+1` Espírito, ou `+2` Espírito — mais `+1` adicional por estar em *Estadiar*).
- **Reparar:** Restaura Integridade de **Veículos**, **Power Armor**, **Implantes** ou **Módulos** (e remove *Avariado*; lembre que *Irreparável* permanece como cicatriz permanente).
- **Reabastecer:** Apaga *Despreparado* + `+1` Suprimento (ou `+2` Suprimentos), ou adquire um item/serviço específico (`+1` ímpeto).

### C. Vínculos, Negociação e Reputação de Facções
- Use **Fazer uma Conexão**, **Desenvolver Relação** ou **Forjar um Vínculo** com NPCs marcantes (`[ashes-inspired/pessoas-papeis-e-problemas]` + `[ironsworn-base/personagens-e-nomes]`), ou acione a Estrutura [`negociacao-e-conflito-social.md`](negociacao-e-conflito-social.md).
- Acompanhe a **Reputação de cada Facção/Enclave** numa escala simples de 5 níveis:
  - **`Caçado [-2]`** · **`Hostil [-1]`** · **`Neutro [0]`** · **`Aliado [+1]`** · **`Idolizado [+2]`**
  - *Efeito narrativo e tático:* Ser *Aliado* ou *Idolizado* abre descontos, acesso a clínicas/instalações e +1 em *Estadiar* ou *Compelir* quando a ficção favorecer; ser *Hostil* ou *Caçado* exige disfarce, suborno ou dispara emboscadas e recusa de abrigo.
- Ouça um rumor em `[ironsworn-base/assentamentos-e-faccoes#rumores]`, sintonize a **Rádio do Ermo** ou sorteie um contrato em [`../missoes/tabela-mestra.md`](../missoes/tabela-mestra.md).

---

## 3. Relógios de Campanha (Facções e Crises)

Para que o Ermo pareça vivo e reaja ao tempo que passa, mantenha **2 a 4 Relógios de Campanha** ativos na região (`4`, `6`, `8` ou `10` segmentos). *(Não confunda com **Relógios de Tensão**, que são de curto prazo dentro de uma cena/missão e só avançam pelas suas ações ou falhas.)*

### Tamanhos de Relógio de Campanha

| Segmentos | Escopo Típico | Exemplo |
| :---: | :--- | :--- |
| **4** | Crise imediata / urgente | *Poço seca completamente*, *Saqueadores atacam na lua nova* |
| **6** | Operação de facção local | *Milícia toma controle da estrada*, *Praga se espalha pelo mercado* |
| **8** | Projeto regional | *Cientistas reativam o reator da usina*, *Guerra aberta entre dois enclaves* |
| **10** | Mudança de era / ameaça épica | *Horda mutante migra pelo vale*, *IA pré-guerra desperta rede de drones* |

### Quando Avançar os Relógios de Campanha *(Sem Dupla Contagem)*
- **Passagem de Tempo:** Verifique os Relógios de Campanha ao **Iniciar uma Sessão** *ou* quando o grupo passar vários dias parado ao **Estadiar** — **nunca conte ambos para o mesmo intervalo de tempo**.
- **Em Falha ou Falha Crítica** diretamente ligada àquela facção/crise: avance `1` segmento (ou `2` em Falha Crítica).
- **Ao ignorar abertamente um pedido de ajuda:** avance `1–2` segmentos no relógio da crise ignorada.

### Quando um Relógio Enche
A consequência se torna **fato consumado no mundo** — um assentamento cai, uma facção expande território, uma rota comercial fecha ou uma anomalia toma conta do bioma. Atualize as tags do enclave/hexágono e, se o grupo quiser reverter ou sobreviver ao novo cenário, assuma um novo **Propósito** ou crie um novo **Relógio de Campanha**.
