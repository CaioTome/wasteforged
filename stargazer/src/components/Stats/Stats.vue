<template>
  <div>
    <div class="row justify-evenly q-col-gutter-xs">
      <div v-for="key in statKeys" :key="key" class="col" style="min-width: 56px">
        <stat
          v-model.number="data[key]"
          :label="$t(`stats.${key}`)"
          :progression-mode="progressionMode"
          :units="getProg(key).units"
          :marked="getProg(key).marked"
          @update:units="(u: number) => setProg(key, { units: u })"
          @update:marked="(m: boolean) => setProg(key, { marked: m })"
        />
      </div>
    </div>

    <div v-if="progressionMode" class="row justify-end q-mt-xs">
      <q-btn
        flat
        dense
        no-caps
        size="sm"
        color="primary"
        icon="mdi-trending-up"
        :label="$t('stats.improveAttributes')"
        class="pip-mono"
        @click="improveAttributes"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import Stat from 'src/components/Stats/Stat.vue';
import { useConfig } from 'src/store/config';
import { IStatProgress, IStats, StatKey } from '../models';

const STAT_KEYS: StatKey[] = ['edge', 'heart', 'iron', 'shadow', 'wits'];

export default defineComponent({
  name: 'Stats',
  components: { Stat },
  props: {
    modelValue: {
      type: Object as PropType<IStats>,
      required: true,
    },
    progression: {
      type: Object as PropType<Partial<Record<StatKey, IStatProgress>>>,
      default: undefined,
    },
  },
  emits: ['update:modelValue', 'update:progression'],
  setup(props, ctx) {
    const $q = useQuasar();
    const { t } = useI18n();
    const config = useConfig();
    const data = ref(props.modelValue);

    watch(
      () => props.modelValue,
      () => (data.value = props.modelValue),
      { deep: true }
    );

    const progressionMode = computed(() => Boolean(config.data.attributeProgression));

    const getProg = (key: StatKey): IStatProgress => {
      return props.progression?.[key] ?? { units: 0, marked: false };
    };

    const setProg = (key: StatKey, patch: Partial<IStatProgress>) => {
      const next: Partial<Record<StatKey, IStatProgress>> = { ...(props.progression || {}) };
      const prev = getProg(key);
      next[key] = {
        units: patch.units ?? prev.units,
        marked: patch.marked ?? prev.marked,
      };
      ctx.emit('update:progression', next);
    };

    const improveAttributes = () => {
      const markedKeys = STAT_KEYS.filter((k) => getProg(k).marked);
      if (markedKeys.length === 0) {
        $q.notify({
          message: t('stats.noMarkedAttributes'),
          color: 'warning',
          position: 'top',
          timeout: 2500,
        });
        return;
      }

      const nextProg: Partial<Record<StatKey, IStatProgress>> = { ...(props.progression || {}) };
      const lines: string[] = [];
      for (const key of markedKeys) {
        const tens = Math.max(0, Math.floor(Number(data.value[key]) || 0));
        const prog = getProg(key);
        const units = Math.max(0, Math.min(9, Math.floor(Number(prog.units) || 0)));
        const target = tens * 10 + units;
        const d100 = Math.floor(Math.random() * 100) + 1;
        const label = t(`stats.${key}`);

        if (d100 > target) {
          const d10 = Math.floor(Math.random() * 10) + 1;
          const total = target + d10;
          const newTens = Math.floor(total / 10);
          const newUnits = total % 10;
          data.value[key] = newTens;
          nextProg[key] = { units: newUnits, marked: false };
          lines.push(`${label}: d100=${d100} > ${target} → +${d10} (${newTens}${newUnits})`);
        } else {
          nextProg[key] = { units: prog.units, marked: false };
          lines.push(`${label}: d100=${d100} ≤ ${target}`);
        }
      }

      ctx.emit('update:progression', nextProg);
      ctx.emit('update:modelValue', data.value);
      $q.notify({
        message: lines.join(' | '),
        color: 'primary',
        position: 'top',
        timeout: 6000,
        multiLine: true,
      });
    };

    return {
      statKeys: STAT_KEYS,
      progressionMode,
      getProg,
      setProg,
      improveAttributes,
      data,
    };
  },
});
</script>
