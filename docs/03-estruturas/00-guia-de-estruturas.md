---
id: estruturas-guia
tipo: especificacao
versao: 1.0
---

# Guia de Estruturas (Fluxogramas + Oráculos Reaproveitáveis)

Em **Wasteforged**, **Estruturas** são a **fusão de fluxogramas e oráculos**: módulos autocontidos que combinam um fluxo de decisão/cena com campos sorteados em `04-oraculos/`.

A ideia central é que uma **Estrutura** funcione como uma **mini-aventura ou cena pronta para jogo solo, cooperativo ou guiado**, mas que possa ser **reaproveitada infinitas vezes** — porque cada rolagem nos oráculos conectados recompõe os personagens, locais, ameaças e reviravoltas.

---

## Quando Usar uma Estrutura?

Estruturas não servem apenas para gerar missões inteiras. Sempre que você (ou o mestre / outro jogador) quiser oferecer um desenvolvimento opcional com ritmo pronto, basta puxar uma Estrutura:

- **Nova Missão / Propósito:** Use `03-estruturas/missoes/` para gerar um contrato completo e conduzi-lo no loop de 3 camadas.
- **Exploração e Viagem:** Use `03-estruturas/exploracao/` para conduzir expedições, gerar ruínas rápidas ou aprofundar bunkers/complexos.
- **Ao acionar *Pagar o Preço*:** Em vez de apenas rolar na tabela genérica ou improvisar do zero, você pode disparar uma Estrutura como [`exploracao/reviravolta-pagar-o-preco.md`](exploracao/reviravolta-pagar-o-preco.md) para transformar uma falha em uma cena jogável imediata.
- **Interação Social e Enclaves:** Use `03-estruturas/interacao-social/` para chegadas em assentamentos, crises políticas, negociações tensas e evolução de **Relógios de Campanha**.

---

## Organização da Pasta `03-estruturas/`

1. **[`missoes/`](missoes/)** — Loop mestre de contratos (`00-estrutura-missoes.md`), tabela mestra (`tabela-mestra.md`) e 6 Estruturas de Missão prontas (`investigar-desaparecimento`, `recuperar-reliquia`, `limpar-ninho`, `escoltar-comboio`, `defender-assentamento`, `sabotar-faccao`).
2. **[`exploracao/`](exploracao/)** — Loop de expedição e ruínas (`00-estrutura-exploracao.md`) + Estruturas reaproveitáveis (`ruina-selada.md` e `reviravolta-pagar-o-preco.md`).
3. **[`interacao-social/`](interacao-social/)** — Loop de assentamentos, *Estadiar* e Relógios de Campanha (`00-estrutura-interacao-social.md`) + Estruturas reaproveitáveis (`chegada-em-enclave.md` e `negociacao-e-conflito-social.md`).

> No aplicativo web (`stargazer-ptbr` adaptado), o **Motor de Estruturas** (especificado em [`05-web-stargazer/especificacao-estruturas.md`](../05-web-stargazer/especificacao-estruturas.md)) lê os templates desta pasta, resolve automaticamente todas as referências `[pasta/arquivo#subsecao]` em `04-oraculos/` e aplica o **Dado de Bizarrices** uma única vez na chamada principal (`depth === 0`).
