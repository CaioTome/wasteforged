<template>
  <q-input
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
      <q-btn v-if="!hideRoll" flat dense icon="mdi-dice-6" @click.stop="rollRandom">
        <q-tooltip>{{ $t('names.rollTip') }}</q-tooltip>
      </q-btn>
      <q-btn flat dense icon="mdi-format-list-bulleted" @click.stop="openPicker">
        <q-tooltip>{{ $t('names.listTip') }}</q-tooltip>

        <q-menu v-if="!$q.screen.lt.sm" v-model="menuOpen" anchor="bottom right" self="top right" @before-show="refreshList">
          <q-card class="card-bg" style="width: 300px; max-width: 90vw">
            <q-card-section class="q-pa-xs row items-center q-gutter-xs bg-secondary">
              <q-input
                v-model="search"
                dense
                borderless
                autofocus
                clearable
                class="col"
                :placeholder="$t('names.filterPlaceholder')"
              >
                <template v-slot:prepend>
                  <q-icon name="search" size="xs" />
                </template>
              </q-input>
              <q-btn
                v-if="isComposite"
                flat
                dense
                size="sm"
                icon="mdi-dice-multiple"
                color="primary"
                @click="addFiveCombinations"
              >
                <q-tooltip>{{ $t('names.generate5') }}</q-tooltip>
              </q-btn>
            </q-card-section>

            <q-list dense separator style="max-height: 260px; overflow-y: auto">
              <q-item v-if="filteredNames.length === 0">
                <q-item-section class="text-caption text-grey-5">{{ $t('names.empty') }}</q-item-section>
              </q-item>
              <q-item v-for="(item, idx) in filteredNames" :key="`${item}-${idx}`" clickable v-close-popup @click="pickName(item)">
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
        <div class="text-h6 sf-header">{{ $t('names.recommendedTitle') }}</div>
        <q-btn flat dense icon="close" @click="dialogOpen = false" />
      </q-card-section>

      <q-card-section class="q-pa-sm row items-center q-gutter-xs">
        <q-input
          v-model="search"
          dense
          outlined
          clearable
          class="col"
          :placeholder="$t('names.filterPlaceholder')"
        >
          <template v-slot:prepend>
            <q-icon name="search" size="xs" />
          </template>
        </q-input>
        <q-btn
          outline
          dense
          icon="mdi-dice-multiple"
          color="primary"
          :label="$t('names.generate5')"
          @click="addFiveCombinations"
        />
      </q-card-section>

      <q-card-section class="col q-pa-none" style="overflow-y: auto">
        <q-list separator>
          <q-item v-if="filteredNames.length === 0">
            <q-item-section class="text-caption text-grey-5">{{ $t('names.empty') }}</q-item-section>
          </q-item>
          <q-item v-for="(item, idx) in filteredNames" :key="`m-${item}-${idx}`" clickable @click="pickName(item)">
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

import {
  generateNameBatch,
  isCompositeNameKind,
  listRecommendedNames,
  NameKind,
  rollName,
} from 'src/lib/names';
import { EPClass } from 'src/components/models';

export default defineComponent({
  name: 'NameInput',
  props: {
    modelValue: {
      type: String,
      default: '',
    },
    label: {
      type: String,
      default: '',
    },
    kind: {
      type: String as PropType<NameKind>,
      required: true,
    },
    planetClass: {
      type: String as PropType<EPClass | string>,
      default: '',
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
    hideRoll: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const $q = useQuasar();
    const data = ref(props.modelValue || '');
    const search = ref('');
    const menuOpen = ref(false);
    const dialogOpen = ref(false);
    const suggestions = ref<string[]>([]);

    watch(
      () => props.modelValue,
      (v) => {
        data.value = v || '';
      }
    );

    watch(data, (v) => {
      emit('update:modelValue', v);
    });

    const isComposite = computed(() => isCompositeNameKind(props.kind));

    const refreshList = () => {
      search.value = '';
      suggestions.value = listRecommendedNames(props.kind, { planetClass: props.planetClass });
    };

    watch(
      () => [props.kind, props.planetClass],
      () => {
        if (menuOpen.value || dialogOpen.value) {
          refreshList();
        }
      }
    );

    const filteredNames = computed(() => {
      const q = (search.value || '').trim().toLowerCase();
      if (!q) return suggestions.value;
      return suggestions.value.filter((n) => n.toLowerCase().includes(q));
    });

    const rollRandom = () => {
      data.value = rollName(props.kind, { planetClass: props.planetClass });
    };

    const openPicker = () => {
      if ($q.screen.lt.sm) {
        refreshList();
        dialogOpen.value = true;
      }
    };

    const addFiveCombinations = () => {
      const batch = generateNameBatch(props.kind, 5, { planetClass: props.planetClass });
      const merged = Array.from(new Set([...batch, ...suggestions.value]));
      suggestions.value = merged;
    };

    const pickName = (name: string) => {
      data.value = name;
      menuOpen.value = false;
      dialogOpen.value = false;
    };

    return {
      data,
      search,
      menuOpen,
      dialogOpen,
      isComposite,
      filteredNames,
      refreshList,
      rollRandom,
      openPicker,
      addFiveCombinations,
      pickName,
    };
  },
});
</script>
