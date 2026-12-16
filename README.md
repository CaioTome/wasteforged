# Wasteforged — Crônicas do Ermo

> ⚠️ **AVISO DE MIGRAÇÃO:** Este repositório (`wasteforged`) será tornado **privado na próxima semana**.
> Se você utiliza esta aplicação, acesse a nova versão limpa online em **[Pip-Boy Online](https://caiotome.github.io/pip-boy/)** (repositório: [CaioTome/pip-boy](https://github.com/CaioTome/pip-boy)).
> Antes de migrar, **exporte seu personagem/campanha** no menu **Configurações → Exportar Dados (`.json`)** e importe o arquivo no Pip-Boy Online para continuar jogando sem perder seu progresso.

Aplicação web offline-first (PWA) e coleção modular de regras, ativos, Estruturas e oráculos para **Wasteforged**, um RPG solo, cooperativo ou guiado de sobrevivência pós-apocalíptica construído sobre ***Ironsworn: Starforged*** e ***Sundered Isles*** (Shawn Tomkin — **CC BY 4.0**) e uma adaptação do **Stargazer** + **Dataforged**.

---

## Principais Funcionalidades

- **Ficha Pós-Apocalíptica Completa (`stargazer/`):**
  - Atributos adaptados (**Agilidade, Carisma, Corpo, Sombra, Mente**), **Ímpeto**, **Propósitos** e 5 paletas temáticas (*Ferrugem & Âmbar*, *Fósforo de Bunker*, *Quarentena Noturna*, *Terra Renascida*, *Cinzas & Alerta*) + modo CRT suave opcional.
  - **Trilha de Contaminação (`10 caixas / 40 marcas`):** escala inversa (`1m` a `3c`), proteção (`-2` / `-3` ranques), bloqueios `X` na ponta direita da Saúde Máxima, suporte automático ao ativo **Ghoul** (*2X ignorados* + *Metabolismo Irradiado 1×/cena*) e alerta de *Colapso Celular / Surto Feral*.
  - **Registro de Sucata & Manutenção (`ScrapLedger`):** lotes `Valor 1–5`, tags `[Mecânica]` / `[Eletrônica/Nuclear]` / `[Química/Médica]` (`+1 Ímpeto`), liquidação `-1 passo`, `Upkeep` e compra limitada `1×/Estadia`.
  - **Fármacos (*Chems*) & Assistente `Estadiar no Enclave`:** atalhos para *Stimpak*, *RadAway*, *Rad-X*, *Fármaco de Combate* e fluxo guiado de Estadia.
- **Catálogo de Ativos Embutido:**
  - **16 ativos nativos de Wasteforged** com controles táticos diretos na ficha + toggle **`Somente Recomendados`** para ativos de *Starforged* e *Sundered Isles* + renomeação livre in-place.
- **Motor de Estruturas, Rádio do Ermo & Verdades Vivas:**
  - Compilador [`scripts/build_structures_json.py`](scripts/build_structures_json.py) + [`scripts/build_wasteforged_core.py`](scripts/build_wasteforged_core.py) gerando dados estáticos validados para Missões, Exploração, Interação Social, Encontros Combinatórios, **Rádio do Ermo** e **Dado de Bizarrices** sem cascata (`depth === 0`).
  - **13 Verdades do Ermo** + 4 predefinições de cenário (*Fallout*, *Dying Light*, *Horizon*, *Realismo Sombrio*) e termômetro de **Reputação de Facções (`-2` a `+2`)**.
- **Mapa Hexagonal do Ermo & PWA Offline:**
  - Grade topográfica/radar, ícones locais offline (sem requisições externas) e banco `IndexedDB` isolado (`WasteforgedDB`).

---

## Como executar localmente

```bash
# 1. Compilar o dataforged local
cd dataforged
npm install
npm run build

# 2. Compilar Estruturas, Oráculos e Verdades/Movimentos de Wasteforged
cd ..
python3 scripts/build_structures_json.py
python3 scripts/build_wasteforged_core.py

# 3. Rodar o app web em modo dev ou PWA offline
cd stargazer
npm install
npm run dev       # servidor local de desenvolvimento
# ou:
npm run build:pwa # gera dist/pwa offline-first
```

### Verificações locais

```bash
./verify-pr.sh
```

---

## Licença e Créditos (CC BY 4.0)

- ***Ironsworn: Starforged*** e ***Sundered Isles*** criados por **Shawn Tomkin** ([ironswornrpg.com](https://www.ironswornrpg.com/)) — licenciados sob **CC BY 4.0**.
- **Stargazer** criado originalmente por **Nick Boughton** ([`nboughton/stargazer`](https://github.com/nboughton/stargazer) / `@tiberianpun`).
- **Dataforged** criado originalmente por **rsek** ([`rsek/dataforged`](https://github.com/rsek/dataforged)).
- **PRs #33 e #34** por **Peter Csaki** ([`@csakip`](https://github.com/csakip)).
- Inspiração estrutural de geração procedural por *Ashes Without Number* (sem cópia literal de texto protegido).
