<template>
  <q-card class="card-bg q-mb-md" flat bordered>
    <q-card-section
      class="row items-center justify-between bg-secondary q-py-xs q-px-sm cursor-pointer"
      @click="expanded = !expanded"
    >
      <div class="row items-center q-gutter-xs col">
        <q-icon :name="expanded ? 'expand_less' : 'expand_more'" size="xs" />
        <span class="text-h6 sf-header ellipsis">{{ data.name || $t('faction.unnamed') }}</span>
        <q-badge v-if="data.type" outline color="primary" :label="data.type" />
      </div>
      <div class="row items-center q-gutter-xs col-shrink">
        <q-btn flat dense icon="mdi-dice-6" color="primary" @click.stop="rerollAll">
          <q-tooltip>{{ $t('faction.rerollAll') }}</q-tooltip>
        </q-btn>
        <q-btn v-if="config.data.edit" flat dense icon="delete" @click.stop="$emit('delete')" />
      </div>
    </q-card-section>

    <q-slide-transition>
      <q-card-section v-show="expanded" class="q-pa-sm q-gutter-y-sm">
      <div class="row q-col-gutter-sm">
        <div class="col-12 col-md-6">
          <name-input kind="faction" :label="$t('common.name')" v-model="data.name" />
        </div>
        <div class="col-12 col-md-6">
          <i-input :label="$t('common.type')" v-model="data.type">
            <template v-slot:append>
              <q-btn flat dense icon="mdi-dice-6" @click="reroll('type')">
                <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
              </q-btn>
            </template>
          </i-input>
        </div>
      </div>

      <div class="row q-col-gutter-sm">
        <div class="col-12 col-md" v-if="isDominion">
          <i-input :label="$t('faction.leadership')" v-model="data.leadership">
            <template v-slot:append>
              <q-btn flat dense icon="mdi-dice-6" @click="reroll('leadership')">
                <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
              </q-btn>
            </template>
          </i-input>
        </div>
        <div class="col-12 col-md">
          <i-input :label="$t('faction.influence')" v-model="data.influence">
            <template v-slot:append>
              <q-btn flat dense icon="mdi-dice-6" @click="reroll('influence')">
                <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
              </q-btn>
            </template>
          </i-input>
        </div>
        <div class="col-12 col-md">
          <i-input :label="$t('faction.sphere')" v-model="data.sphere">
            <template v-slot:append>
              <q-btn flat dense icon="mdi-dice-6" @click="reroll('sphere')">
                <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
              </q-btn>
              <q-btn flat dense icon="add" @click="reroll('sphere', true)">
                <q-tooltip>{{ $t('faction.appendTip') }}</q-tooltip>
              </q-btn>
            </template>
          </i-input>
        </div>
      </div>

      <i-input :label="$t('faction.projects')" v-model="data.projects">
        <template v-slot:append>
          <q-btn flat dense icon="mdi-dice-6" @click="reroll('projects')">
            <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
          </q-btn>
          <q-btn flat dense icon="add" @click="reroll('projects', true)">
            <q-tooltip>{{ $t('faction.appendTip') }}</q-tooltip>
          </q-btn>
        </template>
      </i-input>

      <i-input :label="$t('faction.relationships')" v-model="data.relationships">
        <template v-slot:append>
          <q-btn flat dense icon="mdi-dice-6" @click="reroll('relationships')">
            <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
          </q-btn>
          <q-btn flat dense icon="add" @click="reroll('relationships', true)">
            <q-tooltip>{{ $t('faction.appendTip') }}</q-tooltip>
          </q-btn>
        </template>
      </i-input>

      <i-input :label="$t('faction.quirks')" v-model="data.quirks">
        <template v-slot:append>
          <q-btn flat dense icon="mdi-dice-6" @click="reroll('quirks')">
            <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
          </q-btn>
          <q-btn flat dense icon="add" @click="reroll('quirks', true)">
            <q-tooltip>{{ $t('faction.appendTip') }}</q-tooltip>
          </q-btn>
        </template>
      </i-input>

      <i-input :label="$t('faction.rumors')" v-model="data.rumors">
        <template v-slot:append>
          <q-btn flat dense icon="mdi-dice-6" @click="reroll('rumors')">
            <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
          </q-btn>
          <q-btn flat dense icon="add" @click="reroll('rumors', true)">
            <q-tooltip>{{ $t('faction.appendTip') }}</q-tooltip>
          </q-btn>
        </template>
      </i-input>

      <i-input :label="$t('common.notes')" v-model="data.notes" autogrow />
      </q-card-section>
    </q-slide-transition>
  </q-card>
</template>

<script lang="ts">
import { defineComponent, ref, watch, PropType, computed } from 'vue';

import { IFaction } from './models';

import { useConfig } from 'src/store/config';
import {
  FactionFieldKey,
  generateFaction,
  isDominionType,
  rerollFactionField,
} from 'src/lib/generators';

import IInput from 'src/components/Widgets/IInput.vue';
import NameInput from 'src/components/Widgets/NameInput.vue';

export default defineComponent({
  name: 'Faction',
  components: { IInput, NameInput },
  props: {
    modelValue: {
      type: Object as PropType<IFaction>,
      required: true,
    },
    initialOpen: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue', 'delete'],
  setup(props, { emit }) {
    const expanded = ref(props.initialOpen);
    const data = ref(props.modelValue);
    watch(
      () => data.value,
      () => emit('update:modelValue', data.value),
      { deep: true }
    );
    watch(
      () => props.modelValue,
      () => (data.value = props.modelValue),
      { deep: true }
    );

    const isDominion = computed((): boolean => isDominionType(data.value.type));

    const reroll = (field: FactionFieldKey, append = false) => {
      rerollFactionField(data.value, field, append);
    };

    const rerollAll = () => {
      const generated = generateFaction(data.value.colour || 'red');
      data.value.name = generated.name;
      data.value.type = generated.type;
      data.value.influence = generated.influence;
      data.value.leadership = generated.leadership;
      data.value.sphere = generated.sphere;
      data.value.projects = generated.projects;
      data.value.relationships = generated.relationships;
      data.value.quirks = generated.quirks;
      data.value.rumors = generated.rumors;
    };

    const config = useConfig();

    return {
      expanded,
      data,
      isDominion,
      reroll,
      rerollAll,
      config,
    };
  },
});
</script>
