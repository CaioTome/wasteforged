---
id: instrucoes-playkit-universal
tipo: especificacao-implementacao
versao: 1.0
base: docs/06-playkit/starforged-playkit-ptbr.html
saida_html: docs/06-playkit/playkit-universal-ptbr.html
saida_pdf: docs/06-playkit/playkit-universal-ptbr.pdf
---

# Instruções de Implementação — Playkit Universal (HTML → PDF A4)

> **Objetivo:** Transformar [`starforged-playkit-ptbr.html`](starforged-playkit-ptbr.html) em um **Playkit 100% Universal em PT-BR** (formato A4 pronto para impressão econômica *print-friendly* e uso digital), seguindo as regras oficiais atualizadas do sistema (*Ironsworn: Starforged* + atualizações de *Sundered Isles*), livre de qualquer temática fixa (espaço, fantasia ou pós-apocalipse), pronto para ser usado em **Wasteforged** ou em qualquer outro cenário.

---

## 1. Princípios de Design Definidos no Alinhamento

1. **100% Universal (Agnóstico de Cenário):** Nenhuma menção a *Starforged*, *A Forja*, *Nave Estelar*, *Setor Espacial* ou *Wasteforged*. O kit serve para pós-apocalipse, fantasia, cyberpunk, terror, ficção científica ou histórico.
2. **Fidelidade às Regras Oficiais (*Sundered Isles* atualizado):** Manter a estrutura mecânica oficial do sistema (rolagem `1d6 + atributo + bônus vs 2d10`, queima de Ímpeto, Movimentos, Relógios, Desafios de Cena e Registro de Recursos/Manutenção).
3. **Sem Páginas de Verdades:** As 4 páginas de Verdades (`page-1` a `page-4`) são **removidas por completo** (o jogador escreve suas verdades num documento textual próprio e anexa só o que for jogar).
4. **Espaços em Branco para Personalização:** Tabelas temáticas dentro dos movimentos e o 4º medidor da ficha ficam **em branco**, permitindo que o jogador preencha conforme o tema da campanha sem alterar as regras.
5. **Núcleo Enxuto + Específico nos Ativos:** Mecânicas específicas de cenário (Contaminação, Fármacos, Magia, Sanidade, Renome, Armaduras, etc.) ficam nos **Ativos** ou no **4º medidor em branco** da ficha.

---

## 2. Mapa de Páginas Final (De 24 para 20 Páginas A4)

| Nova Pág. | Origem no HTML Base | Conteúdo | Ação Principal |
| :---: | :--- | :--- | :--- |
| **Capa** | `page-cover` | Capa do Kit de Jogo | Remover logo/referências de *Starforged* e *A Forja*; título **`KIT DE JOGO UNIVERSAL`**. |
| *(remov.)* | `page-1` a `page-4` | 14 Verdades de Starforged | **Excluir completamente** (4 páginas removidas). |
| **1** | `page-5` | Movimentos de Sessão + Índices | Atualizar numeração dos índices (`-4` em todas as páginas) e limpar termos espaciais. |
| **2** | `page-6` | Movimentos de Aventura + Glossário | Conferir termos neutros (sem referências espaciais). |
| **3** | `page-7` | Movimentos de Missão e Conexão | Manter tabela de Ranques; neutralizar menções à *Forja* se houver. |
| **4** | `page-8` | Movimentos de Exploração | **Esvaziar** tabelas temáticas de *Fazer uma Descoberta* e *Enfrentar o Caos* (mantendo faixas d100). |
| **5** | `page-9` | Movimentos de Combate | Manter tabela mecânica *Tomar Ação Decisiva* (100% genérica). |
| **6** | `page-10` | Movimentos de Sofrimento | Manter tabelas mecânicas *Suportar Ferimentos*, *Suportar Estresse* e *Resistir a Danos*. |
| **7** | `page-11` | Movimentos de Limiar e Recuperação | Manter tabela de *Reparar* (trocar `Atracado` por termo neutro como `Em abrigo / oficina` ou `Parado / Atracado`). |
| **8** | `page-12` | Movimentos de Legado e Destino | Manter tabelas mecânicas *Consultar o Oráculo* (Sim/Não) e *Pagar o Preço*. |
| **9** | `page-13` | Desafios de Cena e Relógios | Manter tabela mecânica *Avançando um Relógio de Campanha*. |
| **10** | `page-14` | **Ficha Principal do Personagem** | **2× linhas (`20` linhas compactas)**, apagar `"ANOTAÇÕES"`, remover logo Starforged, **4º medidor em branco**. |
| **11** | `page-15` | Planilha de Ativos (3×3) | Remover `"IRONSWORN STARFORGED"` do rodapé; manter 9 espaços limpos. |
| **12** | `page-16` | Planilha de Mapa Hexagonal | Renomear `PLANILHA DE SETOR` → **`PLANILHA DE MAPA`**; campos neutros/em branco; remover marca do rodapé. |
| **13** | `page-17` | Planilha de Conexões e Especialistas | Remover marca do rodapé; neutralizar qualquer menção a *setor/nave*. |
| **14** | `page-18` | Planilha de Trilhas de Progresso | Remover marca do rodapé. |
| **15** | `page-19` | Planilha de Desafio de Combate | Remover marca do rodapé. |
| **16** | `page-20` | Planilha de Oráculos (em branco) | Remover marca do rodapé (as 6 tabelas d100 vazias já são perfeitamente universais!). |
| **17** | `page-21` | Planilha de Relógios | Remover marca do rodapé. |
| **18** | `page-22` | Planilha de Desafios de Cena | Remover marca do rodapé. |
| **19** | `page-23` | Registro de Recursos / Tesouro | Trocar `NAVE` / `COMANDANTE` por campos neutros ou em branco (`VEÍCULO / BASE`, `PERSONAGEM / LÍDER`), manter `VALOR` (5 círculos) e `MANUTENÇÃO`. |

---

## 3. Especificação Detalhada por Seção

### 3.1. Ficha Principal do Personagem (Nova Pág. 10 / antiga `page-14`)

1. **Área de Linhas de Anotações (`.char-notes-wrap`):**
   - **Remover o rótulo** `<div class="notes-label">ANOTAÇÕES</div>` (as linhas pautadas já tornam o uso óbvio);
   - **Remover o bloco de marca** `<div class="mini-brand">IRONSWORN STARFORGED</div>` e **não** colocar nenhum símbolo/logo no lugar;
   - **Dobrar a quantidade de linhas:** de **`10` linhas** (8 inteiras + 2 `.short-end`) para **`20` linhas inteiras** (`100%` de largura, removendo `.short-end`);
   - **Reduzir o espaçamento vertical entre linhas:** ajustar `.char-notes-wrap .ruled-line` de `height: 4.8mm` para aproximadamente `height: 2.5mm` (ou `flex: 1` distribuído uniformemente dentro de `.notes-area`), garantindo que todas as 20 linhas caibam com conforto dentro da página A4 sem transbordar.
2. **4º Medidor da Coluna Direita (`.right-rail`):**
   - Manter os 3 medidores oficiais: **`SAÚDE`**, **`ESPÍRITO`**, **`SUPRIMENTOS`** (`5` a `0`);
   - Deixar o **cabeçalho do 4º medidor em branco** (no lugar de `CARGA`), mantendo a faixa visual `.rail-head` limpa para que o jogador escreva o medidor extra do seu cenário (*Carga*, *Contaminação*, *Sanidade*, *Corrupção*, *Fama* etc.) e os botões `5 4 3 2 1 0`.
3. **Termos e Atributos da Ficha:**
   - Usar os **termos oficiais do sistema** em PT-BR com 100% de consistência entre a Ficha e as 9 páginas de Movimentos:
     - **Nota de verificação antes da execução:** O HTML base (`starforged-playkit-ptbr.html`) já usa consistentemente **`AGILIDADE, CORAÇÃO, FERRO, SOMBRA, ASTÚCIA`** tanto na Ficha (`page-14`) quanto em todas as 9 páginas de Movimentos (`Agilidade: 15×`, `Coração: 20×`, `Ferro: 37×`, `Sombra: 11×`, `Astúcia: 16×`). Manter essa tradução oficial unificada em todo o Playkit (ou, se preferir alinhar letra por letra ao `dataforged.pt-br.json` do Stargazer, substituir ambos em bloco por `GUME / CORAÇÃO / FERRO / SOMBRA / CENTELHA` — **nunca misturar os dois**).
   - Manter `ÍMPETO` (`+10` a `-6`, `MÁXIMO`, `REINÍCIO`), `LEGADOS` (`MISSÕES`, `VÍNCULOS`, `DESCOBERTAS`), `VOTO DE ORIGEM` e `IMPACTOS` oficiais (`INFORTÚNIOS`, `EFEITOS DURADOUROS`, `FARDOS`, `VEÍCULO ATUAL` + `OUTROS IMPACTOS`).

---

### 3.2. Movimentos e Tabelas Internas (Novas Págs. 1–9 / antigas `page-5` a `page-13`)

Conferido em comparação aos playkits oficiais (*Starforged* e *Sundered Isles*):

1. **Tabelas Mecânicas Universais — MANTER preenchidas (limpando apenas vocabulário espacial):**
   - **Pág. 1 (`page-5`):** *Índice de Categorias* e *Índice Alfabético de Movimentos* (recalcular todos os números de página subtraindo `4`: pág. 5→1, 6→2, 7→3, 8→4, 9→5, 10→6, 11→7, 12→8, 13→9).
   - **Pág. 3 (`page-7`):** *Escala de Ranques* (`Problemático` a `Épico`).
   - **Pág. 5 (`page-9`):** *Tomar Ação Decisiva* (`d100`, 6 faixas — 100% universal).
   - **Pág. 6 (`page-10`):** *Suportar Ferimentos* (`d100`), *Suportar Estresse* (`d100`) e *Resistir a Danos* (`d100` — já usa `"veículo"` em vez de `"nave"`).
   - **Pág. 7 (`page-11`):** *Reparar* (tabela de pontos por situação: `Em uma instalação / Em abrigo ou atracado / Em campo / Sob fogo`).
   - **Pág. 8 (`page-12`):** *Consultar o Oráculo* (Sim/Não) e *Pagar o Preço* (`d100`, 20 faixas — 100% universal).
   - **Pág. 9 (`page-13`):** *Avançando um Relógio de Campanha* (probabilidades).

2. **Tabelas Temáticas / Narrativas — DEIXAR EM BRANCO (mantendo a estrutura e as faixas de dados para o jogador preencher):**
   - **Pág. 4 (`page-8`) — `FAZER UMA DESCOBERTA` (`d100`):** Remover o texto sci-fi das 22 linhas (*"Tecnologia avançada"*, *"Consciência artificial"*, etc.), mantendo as faixas `1–4` até `97–100` com células em branco (com altura confortável para escrita à mão ou preenchimento em PDF).
   - **Pág. 4 (`page-8`) — `ENFRENTAR O CAOS` (`d100`):** Remover o texto temático das 22 linhas (*"Arma funesta de destruição em massa"*, etc.), mantendo as faixas `1–4` até `97–100` com células em branco.
   - **Pág. 1 (`page-5`) — `INICIAR UMA SESSÃO` (`d100`):** Avaliar na execução — os 10 resultados atuais são majoritariamente universais (*flashback*, *facção*, *ameaça*), mas podem ser mantidos neutros (removendo qualquer menção à *Forja*) ou deixados em branco caso se deseje consistência total com tabelas narrativas livres.

3. **Higienização Textual Geral nos Movimentos:**
   - Buscar e remover todas as ocorrências residuais de **`Forja`** (4 ocorrências), **`nave`** (1 ocorrência), **`setor`**, **`planeta`**, **`estelar`** e **`precursor`** no texto dos movimentos, substituindo por termos neutros (*região*, *mundo*, *veículo*, *local*).

---

### 3.3. Capa e Planilhas Auxiliares (Capa + Novas Págs. 11–19)

- **Capa (`page-cover`):**
  - Remover o título/logo `IRONSWORN: STARFORGED` e o subtítulo específico;
  - Exibir layout limpo e minimalista: **`KIT DE JOGO UNIVERSAL`** + breve nota neutra de impressão A4 e crédito aberto CC BY 4.0 à família *Ironsworn* (*Shawn Tomkin — ironswornrpg.com*).
- **Rodapés (`.sheet-footer`):**
  - Remover `/ IRONSWORN STARFORGED` de todas as planilhas (deixar apenas o nome da planilha ou vazio, mais o número da página se desejado).
- **Planilha de Mapa (Nova Pág. 12 / antiga `page-16`):**
  - `PLANILHA DE SETOR` → **`PLANILHA DE MAPA`**;
  - `MAPA DO SETOR` → **`MAPA HEXAGONAL`**;
  - Campos do cabeçalho (`SETOR`, `REGIÃO`, `FACÇÃO / CONTROLE`) → campos neutros **`REGIÃO / MAPA`**, **`ÁREA / ZONA`** e **`CONTROLE / FACÇÕES`** (ou caixas com título discreto em branco para o jogador definir).
- **Registro de Recursos / Tesouro (Nova Pág. 19 / antiga `page-23`):**
  - `REGISTRO DE TESOURO` → **`REGISTRO DE RECURSOS`** *(ou manter `REGISTRO DE RECURSOS / TESOURO`)*;
  - Substituir `NAVE` e `COMANDANTE` por campos em branco ou **`BASE / VEÍCULO`** e **`PERSONAGEM / LÍDER`**;
  - `ITEM / TESOURO` → **`ITEM / RECURSO`**; manter `VALOR` (5 círculos) e `MANUTENÇÃO`.

---

## 4. Pipeline de Geração e Validação do PDF

1. **Gerar o arquivo HTML:** Salvar como [`playkit-universal-ptbr.html`](playkit-universal-ptbr.html) (mantendo o [`starforged-playkit-ptbr.html`](starforged-playkit-ptbr.html) intacto como backup/referência).
2. **Exportar PDF A4 via Chromium / Playwright:**
   - Usar o Playwright já disponível em `e2e/` (ou Chromium headless) com:
     - `format: 'A4'`, `printBackground: true`, `preferCSSPageSize: true`, `margin: { top: 0, right: 0, bottom: 0, left: 0 }`;
   - Salvar como [`playkit-universal-ptbr.pdf`](playkit-universal-ptbr.pdf).
3. **Checklist de Verificação Obrigatória (Auditoria do PDF gerado):**
   - [x] Total exato de **20 páginas** (zero páginas em branco acidentais por overflow de CSS);
   - [x] **Ficha Principal (Pág. 10):** **19 linhas** inteiras na altura padrão do documento (`5,6 mm`, mesma altura da Planilha de Oráculos), sem o texto `"ANOTAÇÕES"`, sem o logo `"IRONSWORN STARFORGED"` e com o **4º medidor em branco** (fundo branco com borda escura para escrita a lápis/caneta);
   - [x] **Zero termos espaciais/temáticos residuais** (`grep -i` por `starforged|forja|nave|setor|planeta|estelar|órbita|precursor` retorna 0 ocorrências fora da linha de crédito CC BY 4.0 na capa);
   - [x] **Índices da Pág. 1** apontando para os números de página corretos (`1` a `9`) + referência cruzada da Pág. 18 corrigida (`página 9`);
   - [x] **Tabelas temáticas** (*Fazer uma Descoberta*, *Enfrentar o Caos*) com faixas d100 preservadas e linhas em branco prontas para escrita;
   - [x] Conferência visual em modo *print* de todas as 20 páginas (layout 100% *Print-Friendly*, atributos `Gume/Coração/Ferro/Sombra/Centelha` e resultados `Sucesso Forte/Fraco`).
