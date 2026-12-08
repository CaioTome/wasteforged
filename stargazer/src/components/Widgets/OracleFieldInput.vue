<template>
  <q-input
    v-bind="$attrs"
    :label="label"
    v-model="data"
    :autogrow="autogrow"
    :clearable="clearable"
    dense
    outlined
    :input-class="inputClass"
    debounce="500"
  >
    <template v-slot:append>
      <slot name="append" />
      <q-btn v-if="!hasValue" flat dense icon="mdi-dice-6" @click.stop="rollValue">
        <q-tooltip>{{ $t('oracles.fields.rollOracleTip') }}</q-tooltip>
      </q-btn>
      <q-btn v-else flat dense icon="mdi-format-list-bulleted" @click.stop="openPicker">
        <q-tooltip>{{ $t('oracles.fields.listOracleTip') }}</q-tooltip>

        <q-menu
          v-if="!$q.screen.lt.sm"
          v-model="menuOpen"
          anchor="bottom right"
          self="top right"
          @before-show="refreshList"
        >
          <q-card class="card-bg" style="width: 320px; max-width: 90vw">
            <q-card-section class="q-pa-xs row items-center q-gutter-xs bg-secondary">
              <q-input
                v-model="search"
                dense
                borderless
                autofocus
                clearable
                class="col"
                :placeholder="$t('oracles.fields.filterOraclePlaceholder')"
              >
                <template v-slot:prepend>
                  <q-icon name="search" size="xs" />
                </template>
              </q-input>
            </q-card-section>

            <q-list dense separator style="max-height: 260px; overflow-y: auto">
              <q-item v-if="filteredOptions.length === 0">
                <q-item-section class="text-caption text-grey-5">{{ $t('oracles.fields.noOracleOptions') }}</q-item-section>
              </q-item>
              <q-item
                v-for="(item, idx) in filteredOptions"
                :key="`${idx}-${item}`"
                clickable
                v-close-popup
                @click="pickOption(item)"
              >
                <q-item-section>{{ item }}</q-item-section>
              </q-item>
            </q-list>
          </q-card>
        </q-menu>
      </q-btn>
    </template>
  </q-input>

  <q-dialog v-if="$q.screen.lt.sm" v-model="dialogOpen" maximized>
    <q-card class="card-bg column no-wrap">
      <q-card-section class="row items-center justify-between bg-secondary q-py-sm">
        <div class="text-h6 sf-header">{{ label }}</div>
        <q-btn flat dense icon="close" @click="dialogOpen = false" />
      </q-card-section>

      <q-card-section class="q-pa-sm">
        <q-input
          v-model="search"
          dense
          outlined
          clearable
          :placeholder="$t('oracles.fields.filterOraclePlaceholder')"
        >
          <template v-slot:prepend>
            <q-icon name="search" size="xs" />
          </template>
        </q-input>
      </q-card-section>

      <q-card-section class="col q-pa-none" style="overflow-y: auto">
        <q-list separator>
          <q-item v-if="filteredOptions.length === 0">
            <q-item-section class="text-caption text-grey-5">{{ $t('oracles.fields.noOracleOptions') }}</q-item-section>
          </q-item>
          <q-item
            v-for="(item, idx) in filteredOptions"
            :key="`m-${idx}-${item}`"
            clickable
            @click="pickOption(item)"
          >
            <q-item-section>{{ item }}</q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { useQuasar } from 'quasar';

import * as oracle from 'src/lib/oracles';

const cleanResult = (raw: string): string => raw.replace(/⏵/g, '').replace(/\s+/g, ' ').trim();

export default defineComponent({
  name: 'OracleFieldInput',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: String,
      default: '',
    },
    label: {
      type: String,
      default: '',
    },
    oracleId: {
      type: String,
      default: '',
    },
    options: {
      type: Array as PropType<string[]>,
      default: () => [],
    },
    rollFn: {
      type: Function as PropType<() => string>,
      default: undefined,
    },
    autogrow: {
      type: Boolean,
      default: false,
    },
    clearable: {
      type: Boolean,
      default: false,
    },
    inputClass: {
      type: String,
      default: '',
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const $q = useQuasar();
    const data = ref(props.modelValue || '');
    const search = ref('');
    const menuOpen = ref(false);
    const dialogOpen = ref(false);

    watch(
      () => props.modelValue,
      (v) => {
        data.value = v || '';
      }
    );

    watch(data, (v) => {
      emit('update:modelValue', v);
    });

    const hasValue = computed(() => (data.value || '').trim().length > 0);

    const allOptions = computed((): string[] => {
      if (props.options && props.options.length > 0) {
        return props.options;
      }
      if (props.oracleId) {
        return oracle.options(props.oracleId);
      }
      return [];
    });

    const filteredOptions = computed((): string[] => {
      const q = (search.value || '').trim().toLowerCase();
      if (!q) return allOptions.value;
      return allOptions.value.filter((opt) => opt.toLowerCase().includes(q));
    });

    const refreshList = () => {
      search.value = '';
    };

    const rollValue = () => {
      if (props.rollFn) {
        data.value = cleanResult(props.rollFn());
        return;
      }
      if (props.oracleId) {
        data.value = cleanResult(oracle.roll(props.oracleId));
        return;
      }
      if (allOptions.value.length > 0) {
        const idx = Math.floor(Math.random() * allOptions.value.length);
        data.value = allOptions.value[idx];
      }
    };

    const openPicker = () => {
      if ($q.screen.lt.sm) {
        refreshList();
        dialogOpen.value = true;
      }
    };

    const pickOption = (option: string) => {
      data.value = option;
      menuOpen.value = false;
      dialogOpen.value = false;
    };

    return {
      data,
      search,
      menuOpen,
      dialogOpen,
      hasValue,
      filteredOptions,
      refreshList,
      rollValue,
      openPicker,
      pickOption,
    };
  },
});
</script>
