---
id: conformidade-movimentos
tipo: regras
fase: F3
referencia: Sundered Isles Moves Reference (pp. 237–254)
---

# Lista de Conformidade dos Movimentos — Wasteforged (F3)

Auditoria completa de todos os movimentos de `stargazer/src/data/wasteforged-core.json` contra o **Sundered Isles Moves Reference (pp. 237–254)**, aplicando as convenções de **Wasteforged**:

- **Tradução de recursos (F3-04):** `supply` = **Suprimentos** · `hold` = **Sucata**
- **Radiação (F3-01):** terminologia padronizada em **Radiação** / **Trilha de Radiação** / **Suportar Radiação** (sem menções residuais a *Contaminação* ou *Descontaminação*)
- **Descoberta & Caos (F3-05):** tabelas alinhadas a `FO4_DISCOVERY` e `FO4_CHAOS` em `stargazer/src/lib/fallout4Oracles.ts`, com redação adaptada a Fallout e sem referências a "bom p/ Estadiar/Reabastecer"

---

## 1. Sessão (*Session Moves*, SI p. 237)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Iniciar uma Sessão | Begin a Session | ✅ Conforme | Inclui sabor Wasteforged (*Sintonizando a Rádio do Ermo*) e tabela 1–100 fiel. |
| Sinalizar Conteúdo | Set a Flag | ✅ Conforme | Regras idênticas a SI. |
| Mudar o Destino | Change Your Fate | ✅ Conforme | 5 opções idênticas a SI. |
| Fazer uma Pausa | Take a Break | ✅ Conforme | Regras idênticas a SI. |
| Encerrar uma Sessão | End a Session | ✅ Conforme | Regras idênticas a SI. |

## 2. Aventura (*Adventure Moves*, SI pp. 238–239)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Enfrentar o Perigo | Face Danger | ✅ Conforme | Atributos padrão (`gume`, `coração`, `ferro`, `sombra`, `centelha`). |
| Garantir uma Vantagem | Secure an Advantage | ✅ Conforme | Regras idênticas a SI. |
| Coletar Informações | Gather Information | ✅ Conforme | Regras idênticas a SI. |
| Compelir | Compel | ✅ Conforme | Regras idênticas a SI. |
| Ajudar um Aliado | Aid Your Ally | ✅ Conforme | Regras idênticas a SI. |
| Conferir Equipamento | Check Your Gear | ✅ Conforme | Usa `+suprimentos` (`+supply`), `Sacrificar Recursos (-1)` e `Perder Ímpeto (-2)`. |

## 3. Propósito (*Quest Moves*, SI p. 240)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Assumir um Propósito | Swear an Iron Vow | ✅ Conforme | Adaptado para *Propósito* (sem temática de Ferro). |
| Alcançar um Marco | Reach a Milestone | ✅ Conforme | 6 gatilhos idênticos a SI. |
| Cumprir Seu Propósito | Fulfill Your Vow | ✅ Conforme | Escala de legado idêntica a SI (`1m / 2m / 1c / 2c / 3c`). |
| Abandonar Seu Propósito | Forsake Your Vow | ✅ Conforme | 6 custos idênticos a SI. |

## 4. Conexão (*Connection Moves*, SI p. 241)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Fazer uma Conexão | Make a Connection | ✅ Conforme | Regras idênticas a SI. |
| Desenvolver Relação | Develop Your Relationship | ✅ Conforme | Inclui rolagem `+ranque` com Vínculo idêntica a SI. |
| Testar Seu Relacionamento | Test Your Relationship | ✅ Conforme | Regras idênticas a SI. |
| Forjar um Vínculo | Forge a Bond | ✅ Conforme | Recompensa e opções idênticas a SI. |

## 5. Exploração (*Exploration Moves*, SI pp. 242–243)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Empreender uma Expedição | Undertake an Expedition | ✅ Conforme | Adaptado para o Ermo; mecânica idêntica a SI. |
| Explorar um Ponto de Rota | Explore a Waypoint | ✅ Conforme | Regras idênticas a SI. |
| Fazer uma Descoberta | Make a Discovery | ✅ Atualizado (F3-05) | Tabela sci-fi substituída pela tabela Fallout (`FO4_DISCOVERY`, 23 faixas 1–100), removida menção a "bom p/ Estadiar" e "bom p/ Reabastecer". |
| Enfrentar o Caos | Confront Chaos | ✅ Atualizado (F3-05) | Tabela sci-fi substituída pela tabela Fallout (`FO4_CHAOS`, 23 faixas 1–100). |
| Concluir uma Expedição | Finish an Expedition | ✅ Conforme | Regras idênticas a SI. |
| Traçar um Curso | Set a Course | ✅ Conforme | Usa `role +suprimentos` (`roll +supply`). |

## 6. Combate (*Combat Moves*, SI pp. 244–245)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Entrar em Combate | Enter the Fray | ✅ Conforme | Regras idênticas a SI. |
| Ganhar Terreno | Gain Ground | ✅ Conforme | Regras idênticas a SI. |
| Reagir sob Fogo | React Under Fire | ✅ Conforme | Regras idênticas a SI. |
| Atacar | Strike | ✅ Conforme | Regras idênticas a SI. |
| Confrontar | Clash | ✅ Conforme | Regras idênticas a SI. |
| Tomar Ação Decisiva | Take Decisive Action | ✅ Conforme | Regra de posição (`em apuros`) e tabela 1–100 idênticas a SI. |
| Encarar a Derrota | Face Defeat | ✅ Conforme | Regras idênticas a SI. |
| Batalhar | Battle | ✅ Conforme | Regras idênticas a SI. |

## 7. Sofrimento (*Suffer Moves*, SI pp. 246–247)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Perder Ímpeto | Lose Momentum | ✅ Conforme | Regras idênticas a SI. |
| Suportar Ferimentos | Endure Harm | ✅ Conforme | Tabela 1–100 e regras idênticas a SI. |
| Suportar Radiação | *(Exclusivo Wasteforged)* | ✅ Revisado (F3-01) | Terminologia 100% em Radiação, escala crescente `1m / 2m / 1c / 2c / 3c` e Colapso Celular / Surto Feral. |
| Suportar Estresse | Endure Stress | ✅ Conforme | Tabela 1–100 e regras idênticas a SI. |
| Companheiro Sofre Dano | Companion Takes a Hit | ✅ Conforme | Regras idênticas a SI. |
| Sacrificar Recursos | Sacrifice Resources | ✅ Conforme | Usa `suprimentos` (`supply`). |
| Resistir a Danos | Withstand Damage | ✅ Atualizado (F3-04) | Faixa `11–25` alinhada à redação de SI (*todos a bordo devem encontrar uma forma de escapar em segurança*) e `41–55` para *peças ou materiais cruciais*. |

## 8. Limiar (*Threshold Moves*, SI p. 250)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Encarar a Morte | Face Death | ✅ Conforme | Regras idênticas a SI. |
| Encarar a Desolação | Face Desolation | ✅ Conforme | Regras idênticas a SI. |
| Superar a Destruição | Overcome Destruction | ✅ Conforme | Regras idênticas a SI. |

## 9. Recuperação (*Recover Moves*, SI pp. 248–249)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Estadiar | Sojourn | ✅ Atualizado (F3-01) | Corrigido `*(ferimentos ou contaminação)*` → `*(ferimentos ou radiação)*`. |
| Curar | Heal | ✅ Atualizado (F3-01) | Corrigidas todas as ocorrências de *contaminação*/*descontaminação* para **radiação** / **Trilha de Radiação**. |
| Reconfortar | Hearten | ✅ Conforme | Regras idênticas a SI; sem menção indevida a radiação. |
| Vasculhar & Negociar Sucata | *(Exclusivo Wasteforged)* | ✅ Conforme | Integrado ao Registro de Sucata (*Ledger*). |
| Reabastecer | Resupply | ✅ Atualizado (F3-04) | Alinhado a SI (`Roll +supply (hold)` → `Role +suprimentos (sucata)`). |
| Reparar | Repair | ✅ Atualizado (F3-04) | Alinhado a SI (`Sacrifice Resources (hold)` → `Sacrificar Recursos (sucata)`). Tabela de pontos de reparo idêntica a SI. |

## 10. Legado (*Legacy Moves*, SI p. 251)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Ganhar Experiência | Earn Experience | ✅ Conforme | Regras idênticas a SI. |
| Avançar | Advance | ✅ Conforme | Regras idênticas a SI (inclui Veículo de Comando). |
| Continuar um Legado | Continue a Legacy | ✅ Conforme | Regras idênticas a SI. |

## 11. Destino (*Fate Moves*, SI pp. 252–253)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Consultar o Oráculo | Ask the Oracle | ✅ Conforme | Tabela de probabilidades idêntica a SI. |
| Pagar o Preço | Pay the Price | ✅ Revisado (F3-01) | Faixa `42–44` alinhada a **Suportar Radiação** tanto no texto do movimento quanto no oráculo em `lib/dataforged.ts`. |

## 12. Desafio de Cena (*Scene Challenges*, SI p. 254)

| Movimento | Referência SI | Status | Observações |
| :--- | :--- | :---: | :--- |
| Iniciar a Cena | Begin the Scene | ✅ Conforme | Regras idênticas a SI. |
| Enfrentar o Perigo (desafio de Cena) | Face Danger (Scene Challenge) | ✅ Conforme | Regras idênticas a SI. |
| Garantir uma Vantagem (desafio de Cena) | Secure an Advantage (Scene Challenge) | ✅ Conforme | Regras idênticas a SI. |
| Concluir a Cena | Finish the Scene | ✅ Conforme | Regras idênticas a SI. |
