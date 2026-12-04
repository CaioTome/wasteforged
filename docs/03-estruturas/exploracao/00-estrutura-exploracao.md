---
id: estrutura-exploracao-loop
origem: estruturas
categoria: exploracao
tipo: estrutura-mestre
---

# Estrutura de Exploração do Ermo e Ruínas

Esta Estrutura conecta os movimentos de viagem (**Empreender uma Expedição** e **Explorar um Ponto de Rota**) aos oráculos de biomas (`ironsworn-base/biomas-planetside`), locais/tags (`ashes-inspired/lugares-*`) e alas internas (`ironsworn-base/ruinas-derelicts`).

```mermaid
flowchart TD
    A["Empreender uma Expedição<br/>Definir Ranque da Rota + Bioma"] --> B["Avançar Segmento<br/>(Empreender uma Expedição)"]
    B -->|Sucesso Crítico| C1["+Progresso + Achado / Atalho Seguro"]
    B -->|Sucesso Forte| C2["+Progresso + Chega ao Ponto de Rota"]
    B -->|Sucesso Fraco| C3["+Progresso + Custo de Trajeto<br/>(-2 ou 2x -1 Sofrimento, ou Perigo)"]
    B -->|Falha| C4["Sem Progresso + Pagar o Preço<br/>(ou Estrutura: reviravolta-pagar-o-preco)"]
    B -->|Falha Crítica| C5["Desastre na Rota + Dado de Bizarrices<br/>(Dano a Veículo / Zona Letal)"]
    C1 --> O{"Examinar Ponto de Rota<br/>de perto? (Opcional)"}
    C2 --> O
    O -->|Sim| P["Explorar um Ponto de Rota (+mente)<br/>(Forte: Oportunidade ou +Progresso;<br/>Fraco: +1 Ímpeto + Perigo)"]
    O -->|Não| D
    P --> D
    C3 --> D{"Trilha pronta para<br/>Concluir uma Expedição?"}
    C4 --> D
    C5 --> D
    D -->|Não| B
    D -->|Sim| E["Concluir uma Expedição<br/>(Chegada à Ruína / Bunker)"]
    E --> F{"Escopo da Ruína?"}
    F -->|Cena Ágil| G1["Ruína Rápida<br/>(3 rolagens em ashes-inspired)"]
    F -->|Masmorra / Bunker Grande| G2["Complexo Profundo<br/>(ruinas-derelicts por Alas)"]
    G1 --> H["Vasculhar & Negociar Sucata<br/>(Lotes Valor 1–5 + Tags)"]
    G2 --> H
```

---

## 1. Viajando pelo Ermo (*Planetside*)

### Preparação da Rota
1. **Defina o Bioma:** Escolha ou role em `[ironsworn-base/biomas-planetside#classe]` (*Desértico, Fornalha, Túmulo, Gelado, Zona de Tempestade Tóxica, Selva, Oceânico, Rochoso, Fragmentado, Contaminado, Vital*).
2. **Estabeleça a Trilha:** Acione **Empreender uma Expedição** e escolha o ranque da viagem (*Problemático* para rotas curtas/batidas; *Perigoso* para regiões hostis; *Formidável+* para travessias continentais ou zonas mortas).
3. **Verifique Transporte:** Se viajar em **Veículo de Comando** ou **Veículo de Apoio**, lembre que falhas graves podem causar dano de Integridade ou marcar os impactos **Avariado** / **Irreparável** (e exigir **Manutenção** em Sucata no retorno).

### Resolvendo cada Segmento (**Empreender uma Expedição**)
Para gerar o que surge no ponto de rota, escolha a coluna conforme a região (**Com Vida** = fauna/flora/saqueadores; **Sem Vida** = crateras vitrificadas, desertos químicos, zonas de contaminação severa):

| Resultado de **Empreender uma Expedição** | Efeito na Expedição |
| :--- | :--- |
| **Sucesso Crítico** *(pares)* | Marca o progresso da expedição **e** descobre um **achado excepcional**: atalho seguro (`+1` marca extra), abrigo intacto ou um lote de `[ashes-inspired/saques-sucata-e-tecnologia]`. |
| **Sucesso Forte** | Marca o progresso e chega a um ponto de rota favorável ou neutro (role `[ironsworn-base/biomas-planetside#oportunidade-com-vida]` ou `#oportunidade-sem-vida` se quiser detalhe). |
| **Sucesso Fraco** | Marca o progresso, mas escolhe: sofrer custo de trajeto (`-2` ou `2× -1` em movimentos de sofrimento, incluindo **Suportar Contaminação** *Problemático/Perigoso*) **ou** enfrentar um perigo no ponto de rota. |
| **Falha** | **Não** marca progresso e usa **Pagar o Preço**. Role `[ironsworn-base/biomas-planetside#perigo-com-vida]` / `#perigo-sem-vida`, monte uma emboscada com `[ashes-inspired/inimigos-tabela-mestra]` ou acione a Estrutura [`reviravolta-pagar-o-preco.md`](reviravolta-pagar-o-preco.md). |
| **Falha Crítica** *(pares)* | Além do perigo grave, o Ermo mostra sua face mais hostil: ative o **Dado de Bizarrices** (`[ashes-inspired/mutacoes-e-anomalias#anomalias-ambientais]`), uma tempestade contaminante (*Formidável*) ou dano severo ao veículo/*Power Armor*. |

> **Desvio Opcional — `Explorar um Ponto de Rota` (`+mente`):** Use apenas quando quiser se desviar para examinar um ponto avistado em busca de *Oportunidade* ou *Fazer uma Descoberta*. Lembre-se: pelas regras centrais (`01-regras/04-movimentos.md`), **`Explorar um Ponto de Rota` não marca progresso em Sucesso Fraco** (concede apenas `+1` de ímpeto + perigo/aspecto sinistro).

---

## 2. Explorando Ruínas, Abrigos e Bunkers

Para evitar excesso de rolagens sobrepostas na mesa, escolha o nível de detalhe conforme a importância do local:

### Opção A — Ruína Rápida *(Cenas Ágeis — 3 Rolagens)*
Ideal para paradas curtas, pontos de rota ou missões diretas (use também a Estrutura pronta [`ruina-selada.md`](ruina-selada.md)):
1. **Tipo de Estrutura:** Role `[ashes-inspired/lugares-tabela-mestra]` (ex.: *Abrigo Subterrâneo, Hospital Abandonado, Estação de Metrô, Usina Termonuclear, Base Militar...*).
2. **1 a 2 Tags de Ruína:** Role `[ashes-inspired/lugares-tags-e-ruinas#tags-de-local-ruina]` para personalidade imediata (*Altamente Contaminado, Cofre Selado, Ninho Orgânico, Armadilhas Pré-Guerra*).
3. **Perigo Ativo *(ou Passado)*:** Role `[ashes-inspired/lugares-tags-e-ruinas#perigos-ambientais-no-local]` (e opcionalmente `#passado-do-local`).

### Opção B — Complexo Profundo *(Grandes Bunkers / Masmorras de Múltiplos Andares)*
Reserve o gerador completo de `ruinas-derelicts` apenas para grandes *Vaults*, laboratórios ou fortalezas subterrâneas que funcionem como uma **Expedição interna** própria (*Perigoso* ou *Formidável*):
1. **Tema Dominante:** Role `[ironsworn-base/ruinas-derelicts#tipo-de-tema]` (*Caótico, Fortificado, Assombrado, Infestado, Habitado, Mecânico, Arruinado, Sagrado*).
2. **Zonas / Alas:** Conforme abre portas ou desce andares, sorteie a zona em `[ironsworn-base/ruinas-derelicts#zonas-bunker-complexo-amplo]` (ou `#zonas-complexo-compacto-veiculo` para estruturas menores), escolhendo entre **Acesso, Comunidade, Engenharia, Habitação, Médica, Operações, Produção, Pesquisa**.
3. **Detalhes por Zona (slugs compostos):** Em cada ala, consulte as subtabelas específicas daquela zona — por exemplo `#engenharia-area`, `#engenharia-caracteristica`, `#engenharia-perigo` e `#engenharia-oportunidade`.

---

## 3. Contaminação, Saque e Extração
- **Zonas Quentes:** Sempre que entrar em uma ala contaminada, passar por vazamento de reator, nuvem de esporos ou sofrer falha em área hostil, acione **Suportar Contaminação** (escala `1 marca` a `3 caixas`).
- **Vasculhando o Local:** Ao limpar uma ala valiosa ou abrir um cofre, acione **Vasculhar & Negociar Sucata** (`01-regras/04-movimentos.md`) e sorteie em:
  - `[ashes-inspired/saques-sucata-e-tecnologia#lotes-de-sucata-achados]` (Sucata Valor `1–5` + tag opcional `[Mecânica]`, `[Eletrônica/Nuclear]` ou `[Química/Médica]`);
  - `[ashes-inspired/saques-sucata-e-tecnologia#tecnologia-da-era-anterior-reliquias]` (Relíquias raras / objetivos);
  - `[ashes-inspired/saques-sucata-e-tecnologia#achados-medicos-farmacos]` (Estimulantes, Descontaminantes e Fármacos).
- **Dado de Bizarrices em Ruínas:** Se o `1d10` cair `10` na geração principal da ruína, o local guarda uma anomalia (`[ashes-inspired/mutacoes-e-anomalias]`) ou sinal inexplicável (`[ironsworn-base/bizarrices-cursed-die]`).
