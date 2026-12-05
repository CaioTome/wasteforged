<template>
  <div class="q-gutter-y-sm">
    <!-- Barra de Modo do Dado de Bizarrices & Verdades Vivas -->
    <div class="q-pa-xs rounded-borders bg-dark q-gutter-y-xs">
      <div class="row items-center justify-between q-gutter-xs">
        <span class="text-caption text-grey-4">☢ Dado de Bizarrices (depth === 0):</span>
        <q-select
          dense
          outlined
          v-model="weirdnessMode"
          :options="weirdnessOptions"
          map-options
          emit-value
          style="min-width: 170px"
        />
      </div>
      <div v-if="truthBadges.length > 0" class="row items-center q-gutter-xs">
        <q-badge v-for="b in truthBadges" :key="b" outline color="info">{{ b }}</q-badge>
      </div>
    </div>

    <!-- Navegação das Abas de Estruturas -->
    <q-tabs v-model="activeTab" dense no-caps align="justify" active-color="primary" indicator-color="primary">
      <q-tab name="missoes" label="Missões" />
      <q-tab name="exploracao" label="Exploração" />
      <q-tab name="social" label="Social" />
      <q-tab name="encontros" label="Encontros" />
      <q-tab name="radio" label="📻 Rádio" />
    </q-tabs>

    <q-tab-panels v-model="activeTab" animated class="bg-transparent">
      <!-- ABA MISSÕES -->
      <q-tab-panel name="missoes" class="q-pa-none q-gutter-y-sm">
        <div class="row q-gutter-xs">
          <q-btn
            unelevated
            dense
            no-caps
            color="primary"
            text-color="dark"
            icon="mdi-dice-6"
            label="Gerar Contrato Aleatório"
            @click="executeStructure('estruturas/missoes/tabela-mestra')"
          />
          <q-btn
            v-for="m in missionFiles"
            :key="m.path"
            outline
            dense
            no-caps
            size="sm"
            color="grey-3"
            :label="shortMissionLabel(m.title)"
            @click="executeStructure(m.path)"
          />
        </div>
      </q-tab-panel>

      <!-- ABA EXPLORAÇÃO -->
      <q-tab-panel name="exploracao" class="q-pa-none q-gutter-y-sm">
        <div class="row q-gutter-xs">
          <q-btn
            unelevated
            dense
            no-caps
            color="primary"
            text-color="dark"
            icon="mdi-door-closed-lock"
            label="Ruína Selada Rápida"
            @click="executeStructure('estruturas/exploracao/ruina-selada')"
          />
          <q-btn
            outline
            dense
            no-caps
            color="warning"
            icon="mdi-flash"
            label="Reviravolta de Pagar o Preço"
            @click="executeStructure('estruturas/exploracao/reviravolta-pagar-o-preco')"
          />
        </div>

        <!-- Explorador de Complexos por Zona -->
        <div class="q-pa-xs rounded-borders bg-dark q-gutter-y-xs">
          <div class="text-caption text-weight-bold text-grey-3">Explorador de Complexos por Zona (Derelicts)</div>
          <div class="row items-center q-gutter-xs">
            <q-select
              dense
              outlined
              v-model="selectedZone"
              :options="zoneOptions"
              map-options
              emit-value
              class="col"
            />
            <q-btn outline dense no-caps color="info" icon="mdi-compass" label="Explorar Ala" @click="exploreComplexZone" />
          </div>
          <div v-if="zoneResult" class="text-caption text-grey-2 q-pa-xs rounded-borders" style="background: rgba(255,255,255,0.04)">
            <div><b>Área:</b> {{ zoneResult.area }}</div>
            <div><b>Característica:</b> {{ zoneResult.feature }}</div>
            <div><b>Perigo:</b> {{ zoneResult.peril }}</div>
            <div><b>Oportunidade:</b> {{ zoneResult.opportunity }}</div>
          </div>
        </div>
      </q-tab-panel>

      <!-- ABA SOCIAL -->
      <q-tab-panel name="social" class="q-pa-none q-gutter-y-sm">
        <div class="row q-gutter-xs">
          <q-btn
            unelevated
            dense
            no-caps
            color="primary"
            text-color="dark"
            icon="mdi-home-group"
            label="Chegada em Enclave"
            @click="executeStructure('estruturas/interacao-social/chegada-em-enclave')"
          />
          <q-btn
            outline
            dense
            no-caps
            color="info"
            icon="mdi-handshake"
            label="Negociação / Conflito Social"
            @click="executeStructure('estruturas/interacao-social/negociacao-e-conflito-social')"
          />
        </div>
      </q-tab-panel>

      <!-- ABA ENCONTROS COMBINATÓRIOS -->
      <q-tab-panel name="encontros" class="q-pa-none q-gutter-y-sm">
        <div class="row items-center q-gutter-xs">
          <q-select
            dense
            outlined
            v-model="encounterCategory"
            :options="encounterCategoryOptions"
            map-options
            emit-value
            class="col"
          />
          <q-checkbox dense v-model="includeBossTrait" label="Traço Chefe/Nêmesis" />
          <q-btn
            unelevated
            dense
            no-caps
            color="negative"
            icon="mdi-skull-crossbones"
            label="Gerar Encontro"
            @click="generateEncounter"
          />
        </div>

        <q-card v-if="encounterResult" flat bordered class="card-bg q-pa-sm q-gutter-y-xs">
          <div class="text-subtitle2 text-weight-bold text-primary">{{ encounterResult.category }}</div>
          <div class="text-caption"><b>Escala / Ranque:</b> {{ encounterResult.scale }}</div>
          <div class="text-caption"><b>Modificador:</b> {{ encounterResult.modifier }}</div>
          <div class="text-caption"><b>Motivação:</b> {{ encounterResult.motivation }}</div>
          <div v-if="encounterResult.bossTrait" class="text-caption text-warning">
            <b>Chefe/Nêmesis:</b> {{ encounterResult.bossTrait }}
          </div>
          <div v-if="encounterResult.weirdness?.triggered" class="q-pa-xs rounded-borders bg-dark text-light-green-4 text-caption">
            <b>☢ BIZARRICE ({{ encounterResult.weirdness.dice }}: {{ encounterResult.weirdness.roll }}):</b>
            {{ encounterResult.weirdness.text }}
          </div>
          <div v-for="n in encounterResult.livingTruthNotes" :key="n" class="text-caption text-info">{{ n }}</div>

          <div class="row q-gutter-xs q-pt-xs">
            <q-btn
              outline
              dense
              no-caps
              size="xs"
              color="negative"
              icon="mdi-sword-cross"
              label="Criar Objetivo de Combate"
              @click="createCombatObjectiveFromEncounter"
            />
            <q-btn
              outline
              dense
              no-caps
              size="xs"
              color="primary"
              icon="mdi-notebook-plus"
              label="Salvar no Diário"
              @click="saveEncounterToJournal"
            />
          </div>
        </q-card>
      </q-tab-panel>

      <!-- ABA RÁDIO DO ERMO -->
      <q-tab-panel name="radio" class="q-pa-none q-gutter-y-sm">
        <div class="row items-center justify-between">
          <q-btn
            unelevated
            dense
            no-caps
            color="primary"
            text-color="dark"
            icon="mdi-radio-tower"
            label="📻 Sintonizar Rádio do Ermo"
            @click="tuneRadio"
          />
        </div>
        <q-card v-if="radioResult" flat bordered class="card-bg q-pa-sm q-gutter-y-xs wf-tactical-card">
          <div class="text-caption"><b>Rumor:</b> {{ radioResult.rumor }}</div>
          <div class="text-caption"><b>Pulso Regional:</b> {{ radioResult.clockLine }}</div>
          <div class="text-caption text-italic text-grey-3"><b>Eco:</b> {{ radioResult.echo }}</div>
          <div class="row justify-end q-pt-xs">
            <q-btn
              outline
              dense
              no-caps
              size="xs"
              color="positive"
              icon="mdi-notebook-plus"
              label="Colar Abertura no Diário"
              @click="saveRadioToJournal"
            />
          </div>
        </q-card>
      </q-tab-panel>
    </q-tab-panels>

    <!-- RESULTADO DA ESTRUTURA ATIVA (Missões / Exploração / Social) -->
    <q-card v-if="currentResult && activeTab !== 'encontros' && activeTab !== 'radio'" flat bordered class="card-bg q-pa-sm q-gutter-y-sm wf-tactical-card">
      <div class="row items-center justify-between">
        <div class="text-subtitle2 text-weight-bold text-primary">{{ currentResult.file.title }}</div>
        <q-btn flat dense round size="xs" icon="mdi-refresh" @click="executeStructure(currentResult.file.path)">
          <q-tooltip>Rerrolar Estrutura completa</q-tooltip>
        </q-btn>
      </div>

      <div class="text-body2 q-pa-xs rounded-borders bg-dark">
        {{ currentResult.narrative }}
      </div>

      <!-- Dado de Bizarrices -->
      <div
        v-if="currentResult.weirdness?.triggered"
        class="q-pa-xs rounded-borders text-caption"
        style="background: rgba(139, 195, 74, 0.16); border: 1px solid rgba(139, 195, 74, 0.65)"
      >
        <b>☢ BIZARRICE DO ERMO ({{ currentResult.weirdness.dice }}: {{ currentResult.weirdness.roll }}):</b>
        {{ currentResult.weirdness.text }}
      </div>
      <div v-else-if="currentResult.weirdness && weirdnessMode !== 'desligado'" class="text-caption text-grey-5 wf-mono">
        Dado de Bizarrices ({{ currentResult.weirdness.dice }}): {{ currentResult.weirdness.roll }} — normal
      </div>

      <div v-for="n in currentResult.livingTruthNotes" :key="n" class="text-caption text-info">{{ n }}</div>

      <!-- Campos Individuais com botão Rerrolar -->
      <div class="q-gutter-y-xs">
        <div
          v-for="(field, idx) in currentResult.fields"
          :key="field.name"
          class="row items-center justify-between no-wrap text-caption q-px-xs"
          style="border-bottom: 1px solid rgba(255,255,255,0.06)"
        >
          <div class="col">
            <b>{{ field.name }}:</b> {{ field.value }}
          </div>
          <q-btn flat dense round size="xs" icon="mdi-dice-6" @click="rerollField(idx)">
            <q-tooltip>Rerrolar {{ field.name }}</q-tooltip>
          </q-btn>
        </div>
      </div>

      <!-- Ações de Integração com Ficha & Diário -->
      <div class="row q-gutter-xs">
        <q-btn
          v-if="currentResult.file.categoria === 'missoes'"
          unelevated
          dense
          no-caps
          size="sm"
          color="positive"
          text-color="dark"
          icon="mdi-flag-plus"
          label="Assumir Propósito + Diário"
          @click="assumeVowAndLog"
        />
        <q-btn
          v-if="currentResult.file.path === 'estruturas/interacao-social/chegada-em-enclave'"
          outline
          dense
          no-caps
          size="sm"
          color="warning"
          icon="mdi-clock-plus-outline"
          label="Criar Relógio de Campanha"
          @click="createClockFromEnclave"
        />
        <q-btn
          outline
          dense
          no-caps
          size="sm"
          color="primary"
          icon="mdi-notebook-plus"
          label="Registrar no Diário"
          @click="logStructureToJournal"
        />
      </div>

      <!-- Fluxograma / Passos Jogáveis -->
      <q-expansion-item
        v-if="currentResult.flowMarkdown"
        dense
        header-class="text-caption text-grey-4"
        label="Passos & Ganchos da Estrutura"
      >
        <div class="q-pa-xs text-caption asset-text" v-html="mdToHtml(currentResult.flowMarkdown)" />
      </q-expansion-item>
    </q-card>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from 'vue';
import { useQuasar } from 'quasar';

import { WeirdnessMode } from 'src/components/models';
import { useCampaign } from 'src/store/campaign';
import { NewClock, NewProgressTrack } from 'src/lib/tracks';
import { mdToHtml } from 'src/lib/util';
import { evaluateLivingTruths } from 'src/lib/livingTruths';
import {
  ICombinatorialEncounterResult,
  IStructureRunResult,
  STRUCTURE_FILES,
  rerollStructureField,
  resolveTag,
  rollCombinatorialEncounter,
  runStructure,
  tuneWastelandRadio,
} from 'src/lib/structures';

export default defineComponent({
  name: 'WasteforgedStructures',
  setup() {
    const campaign = useCampaign();
    const $q = useQuasar();

    const activeTab = ref<'missoes' | 'exploracao' | 'social' | 'encontros' | 'radio'>('missoes');
    const currentResult = ref<IStructureRunResult | null>(null);

    const livingTruths = computed(() => evaluateLivingTruths(campaign.data));

    const weirdnessMode = computed<WeirdnessMode>({
      get: () => campaign.data.weirdnessMode || livingTruths.value.weirdnessMode || 'padrao',
      set: (val: WeirdnessMode) => {
        campaign.data.weirdnessMode = val;
      },
    });

    const weirdnessOptions = [
      { label: 'Desligado (0%)', value: 'desligado' },
      { label: 'Sombrio (1d20=20, 5%)', value: 'sombrio' },
      { label: 'Padrão (1d10=10, 10%)', value: 'padrao' },
      { label: 'Ermo Insólito (9–10, 20%)', value: 'wild-wasteland' },
      { label: 'Anômalo (1d4=4, 25%)', value: 'anomalo' },
    ];

    const truthBadges = computed(() => {
      const out: string[] = [];
      if (livingTruths.value.filterMutants) out.push('Verdade 8: Sem Mutantes');
      if (livingTruths.value.nightPredatorsActive) out.push('🌙 Predadores Noturnos');
      if (livingTruths.value.persistentHazardActive) out.push('☢ Ameaça Ambiental Ativa');
      return out;
    });

    const missionFiles = computed(() =>
      STRUCTURE_FILES.filter((f) => f.categoria === 'missoes' && f.tipo === 'estrutura-missao')
    );

    const shortMissionLabel = (title: string): string => {
      return title.replace(/^Estrutura de Missão\s*[—-]\s*/i, '');
    };

    const getCtx = () => ({
      livingTruths: livingTruths.value,
      weirdnessMode: weirdnessMode.value,
    });

    const executeStructure = (path: string) => {
      const res = runStructure(path, getCtx());
      if (res) currentResult.value = res;
    };

    const rerollField = (idx: number) => {
      if (!currentResult.value) return;
      currentResult.value = rerollStructureField(currentResult.value, idx, getCtx());
    };

    // Explorador de complexos
    const selectedZone = ref('engenharia');
    const zoneOptions = [
      { label: 'Acesso', value: 'acesso' },
      { label: 'Comunidade', value: 'comunidade' },
      { label: 'Engenharia', value: 'engenharia' },
      { label: 'Habitação', value: 'habitacao' },
      { label: 'Médica', value: 'medica' },
      { label: 'Operações', value: 'operacoes' },
      { label: 'Produção', value: 'producao' },
      { label: 'Pesquisa', value: 'pesquisa' },
    ];
    const zoneResult = ref<{ area: string; feature: string; peril: string; opportunity: string } | null>(null);

    const exploreComplexZone = () => {
      const z = selectedZone.value;
      const ctx = getCtx();
      zoneResult.value = {
        area: resolveTag(`[ironsworn-base/ruinas-derelicts#${z}-area]`, 1, ctx).text,
        feature: resolveTag(`[ironsworn-base/ruinas-derelicts#${z}-caracteristica]`, 1, ctx).text,
        peril: resolveTag(`[ironsworn-base/ruinas-derelicts#${z}-perigo]`, 1, ctx).text,
        opportunity: resolveTag(`[ironsworn-base/ruinas-derelicts#${z}-oportunidade]`, 1, ctx).text,
      };
    };

    // Encontros combinatórios
    const encounterCategory = ref('');
    const encounterCategoryOptions = [
      { label: 'Aleatória (Tabela Mestra)', value: '' },
      { label: 'Humanos', value: '[ashes-inspired/inimigos-humanos]' },
      { label: 'Mutantes', value: '[ashes-inspired/inimigos-mutantes]' },
      { label: 'Robôs', value: '[ashes-inspired/inimigos-robos]' },
    ];
    const includeBossTrait = ref(false);
    const encounterResult = ref<ICombinatorialEncounterResult | null>(null);

    const generateEncounter = () => {
      encounterResult.value = rollCombinatorialEncounter(
        {
          categoryRef: encounterCategory.value || undefined,
          includeBossTrait: includeBossTrait.value,
        },
        getCtx()
      );
    };

    const createCombatObjectiveFromEncounter = () => {
      if (!encounterResult.value) return;
      if (!campaign.data.combat) return;
      const track = NewProgressTrack(encounterResult.value.category);
      if (/Extremo/i.test(encounterResult.value.scale)) track.difficulty = 4;
      else if (/Formidável/i.test(encounterResult.value.scale)) track.difficulty = 3;
      else if (/Perigoso/i.test(encounterResult.value.scale)) track.difficulty = 2;
      else track.difficulty = 1;
      campaign.data.combat.objectives.unshift(track);
      $q.notify({ message: `Objetivo "${track.name}" criado em Combate!`, color: 'positive', timeout: 1600 });
    };

    const saveEncounterToJournal = () => {
      if (!encounterResult.value) return;
      const e = encounterResult.value;
      campaign.appendToJournal(
        0,
        `<div class="note oracle"><b>[⚔ Encontro: ${e.category}]</b> ${e.scale} · ${e.modifier} · Motivação: ${e.motivation}${
          e.bossTrait ? ` · Chefe: ${e.bossTrait}` : ''
        }${e.weirdness?.triggered && e.weirdness.text ? `<br/><i>☢ Bizarrice: ${e.weirdness.text}</i>` : ''}</div>`
      );
      $q.notify({ message: 'Encontro registrado no Diário.', color: 'positive', timeout: 1400 });
    };

    // Rádio do Ermo
    const radioResult = ref<ReturnType<typeof tuneWastelandRadio> | null>(null);
    const tuneRadio = () => {
      radioResult.value = tuneWastelandRadio(campaign.data.character.clocks || [], getCtx());
    };
    const saveRadioToJournal = () => {
      if (!radioResult.value) return;
      campaign.appendToJournal(0, radioResult.value.formattedHtml);
      $q.notify({ message: 'Transmissão colada no Diário!', color: 'positive', timeout: 1400 });
    };

    // Integração Estrutura -> Propósito / Relógio / Diário
    const assumeVowAndLog = () => {
      if (!currentResult.value) return;
      const title = shortMissionLabel(currentResult.value.file.title);
      const track = NewProgressTrack(title);
      track.difficulty = 2;
      track.notes = currentResult.value.narrative;
      campaign.data.character.vows.unshift(track);
      logStructureToJournal();
      $q.notify({ message: `Propósito "${title}" criado em Desafios!`, color: 'positive', timeout: 1800 });
    };

    const createClockFromEnclave = () => {
      if (!currentResult.value) return;
      const crisisField = currentResult.value.fields.find((f) => /Crise/i.test(f.name));
      const clk = NewClock();
      clk.name = crisisField ? crisisField.value.slice(0, 48) : 'Crise do Enclave';
      clk.segments = 4;
      if (!campaign.data.character.clocks) campaign.data.character.clocks = [];
      campaign.data.character.clocks.unshift(clk);
      $q.notify({ message: `Relógio "${clk.name}" criado!`, color: 'warning', timeout: 1600 });
    };

    const logStructureToJournal = () => {
      if (!currentResult.value) return;
      const r = currentResult.value;
      const weirdHtml =
        r.weirdness?.triggered && r.weirdness.text
          ? `<br/><i>☢ BIZARRICE (${r.weirdness.dice}: ${r.weirdness.roll}): ${r.weirdness.text}</i>`
          : '';
      campaign.appendToJournal(
        0,
        `<div class="note oracle"><b>[${r.file.title}]</b> ${r.narrative}${weirdHtml}</div>`
      );
      $q.notify({ message: 'Estrutura registrada no Diário.', color: 'positive', timeout: 1400 });
    };

    return {
      activeTab,
      weirdnessMode,
      weirdnessOptions,
      truthBadges,
      missionFiles,
      shortMissionLabel,
      currentResult,
      executeStructure,
      rerollField,
      selectedZone,
      zoneOptions,
      zoneResult,
      exploreComplexZone,
      encounterCategory,
      encounterCategoryOptions,
      includeBossTrait,
      encounterResult,
      generateEncounter,
      createCombatObjectiveFromEncounter,
      saveEncounterToJournal,
      radioResult,
      tuneRadio,
      saveRadioToJournal,
      assumeVowAndLog,
      createClockFromEnclave,
      logStructureToJournal,
      mdToHtml,
    };
  },
});
</script>
