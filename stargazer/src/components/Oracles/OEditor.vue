<template>
  <q-card>
    <!-- editor column-->
    <q-card-section class="row full-width items-baseline">
      <q-input class="col-xs-12 col-md-6" :label="$t('common.name')" v-model="data.Name" />
      <div class="col-xs-12 col-md-6">
        <div class="row items-baseline q-gutter-xs">
          <span class="col-shrink">{{ $t('oracles.editor.dice') }}</span>
          <q-select class="col" :options="[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]" v-model.number="diceNum" dense outlined />
          <span class="col-shrink">d</span>
          <q-select class="col" :options="[2, 4, 6, 8, 10, 12, 20, 100]" v-model.number="diceSize" dense outlined />
        </div>
        <div class="col-12 q-mt-xs">
          <div class="text-subtitle2 text-right">
            {{ $t('oracles.editor.diceRange', { min: diceNum, max: diceNum * diceSize }) }}
          </div>
        </div>
      </div>
    </q-card-section>

    <q-card-section>
      <div class="row q-ml-sm items-center q-mb-sm" v-for="(row, index) of data.Table" :key="index">
        <q-input class="col-2" type="number" v-model.number="data.Table![index].Floor" :label="$t('oracles.editor.floor')" dense />
        <q-input class="col-2" type="number" v-model.number="data.Table![index].Ceiling" :label="$t('oracles.editor.ceiling')" dense />
        <q-input class="col" v-model="data.Table![index].Result" :label="$t('oracles.editor.resultText')" dense />
        <q-icon class="col-shrink q-px-xs" v-if="badRows[index]" name="error" color="negative" size="sm">
          <q-tooltip>{{ badRows[index].join(', ') }}</q-tooltip>
        </q-icon>
        <q-btn class="col-shrink" icon="delete" flat dense @click="removeRow(index)">
          <q-tooltip>{{ $t('oracles.editor.removeRow') }}</q-tooltip>
        </q-btn>
      </div>
      <div class="row justify-between items-center q-ml-sm">
        <div class="col-grow text-bold">{{ $t('oracles.editor.addRow') }}</div>
        <q-btn class="col-shrink" icon="add_circle" flat dense @click="addRow" />
      </div>

      <div v-if="diceWasInvalid" class="q-mt-sm q-pa-xs rounded-borders bg-warning text-dark text-caption">
        <q-icon name="warning" class="q-mr-xs" />{{ $t('oracles.editor.invalidDice') }}
      </div>

      <div v-if="isEmptyTable" class="q-mt-sm q-pa-xs rounded-borders bg-negative text-white text-caption">
        <q-icon name="error" class="q-mr-xs" />{{ $t('oracles.editor.emptyTable') }}
      </div>

      <div v-else-if="missingGapsText" class="q-mt-sm q-pa-xs rounded-borders bg-warning text-dark text-caption">
        <q-icon name="warning" class="q-mr-xs" />{{ $t('oracles.editor.missingGaps', { gaps: missingGapsText }) }}
      </div>
    </q-card-section>
    <q-card-actions class="justify-between row">
      <div class="col-shrink">
        <q-btn :label="$t('common.delete')" flat class="self-start" color="warning" @click="del" v-if="isExistingOracle" />
      </div>
      <div class="col-shrink">
        <q-btn
          :label="$t('common.save')"
          flat
          color="positive"
          :disable="hasErrors"
          @click="save"
        />
        <q-btn :label="$t('common.close')" flat color="negative" @click="$emit('close')" />
      </div>
    </q-card-actions>
  </q-card>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { ICustomOracle } from '../models';

import { useOracles } from 'src/store/oracles';
import { useQuasar } from 'quasar';

const ALLOWED_DICE_NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const ALLOWED_DICE_SIZES = [2, 4, 6, 8, 10, 12, 20, 100];

function parseDice(raw?: string): { num: number; size: number; invalid: boolean } {
  const m = /^(\d+)d(\d+)$/i.exec((raw || '').trim());
  if (!m) return { num: 1, size: 100, invalid: true };
  const num = Number(m[1]);
  const size = Number(m[2]);
  if (!ALLOWED_DICE_NUMS.includes(num) || !ALLOWED_DICE_SIZES.includes(size)) {
    return { num: 1, size: 100, invalid: true };
  }
  return { num, size, invalid: false };
}

function formatGapRanges(values: number[]): string {
  if (values.length === 0) return '';
  const ranges: string[] = [];
  let start = values[0];
  let prev = values[0];
  for (let i = 1; i < values.length; i++) {
    if (values[i] === prev + 1) {
      prev = values[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = values[i];
      prev = values[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
  return ranges.join(', ');
}

export default defineComponent({
  name: 'OEditor',
  props: {
    oracle: {
      type: Object as PropType<ICustomOracle>,
      required: true,
    },
  },
  emits: ['close'],
  setup(props, { emit }) {
    const $q = useQuasar();
    const { t } = useI18n();
    const oracles = useOracles();
    const data = ref(props.oracle);
    if (!Array.isArray(data.value.Table)) {
      data.value.Table = [];
    }

    const parsedDice = parseDice(data.value.Dice);
    const diceWasInvalid = ref(parsedDice.invalid);
    const diceNum = ref(parsedDice.num);
    const diceSize = ref(parsedDice.size);
    if (parsedDice.invalid) {
      data.value.Dice = `${diceNum.value}d${diceSize.value}`;
    }

    watch(
      () => [diceNum.value, diceSize.value],
      () => {
        diceWasInvalid.value = false;
        data.value.Dice = `${diceNum.value}d${diceSize.value}`;
      }
    );

    const addRow = () => {
      if (!Array.isArray(data.value.Table)) {
        data.value.Table = [];
      }
      const min = diceNum.value;
      const max = diceNum.value * diceSize.value;
      if (data.value.Table.length === 0) {
        data.value.Table.push({ Floor: min, Ceiling: min, Result: '' });
      } else {
        const lastCeiling = Number(data.value.Table[data.value.Table.length - 1].Ceiling);
        const nextVal = Number.isFinite(lastCeiling) ? Math.min(max, Math.max(min, lastCeiling + 1)) : min;
        data.value.Table.push({
          Floor: nextVal,
          Ceiling: nextVal,
          Result: '',
        });
      }
    };
    const removeRow = (index: number) =>
      $q
        .dialog({
          title: t('oracles.editor.deleteRowConfirm'),
          cancel: true,
        })
        .onOk(() => data.value.Table?.splice(index, 1));

    interface IBadRows {
      [index: number]: string[];
    }
    const validation = computed((): { badRows: IBadRows; missing: number[] } => {
      const rows: IBadRows = {};
      const min = diceNum.value;
      const max = diceNum.value * diceSize.value;

      const numbers: { [index: number]: number } = {};

      data.value.Table?.forEach((r, i) => {
        const f = r.Floor != null ? +r.Floor : 0;
        const c = r.Ceiling != null ? +r.Ceiling : 0;

        if (c < f) {
          if (!rows[i]) rows[i] = [];
          rows[i].push(t('oracles.editor.ceilingLowerThanFloor'));
        }

        // Check floor/ceiling don't fall outside of min/max
        if (f < min || f > max) {
          if (!rows[i]) rows[i] = [];
          rows[i].push(t('oracles.editor.cannotRoll', { val: f, dice: `${diceNum.value}d${diceSize.value}` }));
        }

        if (c < min || c > max) {
          if (!rows[i]) rows[i] = [];
          rows[i].push(t('oracles.editor.cannotRoll', { val: c, dice: `${diceNum.value}d${diceSize.value}` }));
        }

        // Collate every possible result range to check for overlaps
        if (c >= f && f >= min && c <= max) {
          for (let n = f; n <= c; n++) {
            numbers[n] ? numbers[n]++ : (numbers[n] = 1);

            if (numbers[n] > 1) {
              if (!rows[i]) rows[i] = [];
              rows[i].push(t('oracles.editor.duplicateResult', { n }));
            }
          }
        }
      });

      const missing: number[] = [];
      for (let n = min; n <= max; n++) {
        if (!numbers[n]) missing.push(n);
      }

      return { badRows: rows, missing };
    });

    const badRows = computed(() => validation.value.badRows);
    const missingGapsText = computed(() => formatGapRanges(validation.value.missing));
    const isEmptyTable = computed(() => !data.value.Table || data.value.Table.length === 0);
    const hasErrors = computed(() => isEmptyTable.value || Object.keys(badRows.value).length > 0);

    const save = () => {
      if (hasErrors.value) return;
      void oracles.save(data.value);
      emit('close');
    };

    const del = () =>
      $q
        .dialog({
          title: t('oracles.editor.deleteOracleConfirm'),
          cancel: true,
        })
        .onOk(() => {
          oracles.delete(data.value).catch((err) => console.log(err));
          emit('close');
        });

    const isExistingOracle = computed((): boolean => {
      return oracles.data.findIndex((oracle) => oracle.$id == data.value.$id) != -1;
    });

    return {
      data,
      diceNum,
      diceSize,
      diceWasInvalid,
      addRow,
      removeRow,
      save,
      del,
      badRows,
      missingGapsText,
      isEmptyTable,
      hasErrors,
      isExistingOracle,
    };
  },
});
</script>
