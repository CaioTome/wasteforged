import { defineStore } from 'pinia';
import { ICustomOracle } from 'src/components/models';
import { db } from 'src/lib/db';
import { exportFile, Notify } from 'quasar';
import { stripTags, now } from 'src/lib/util';
import { translateKey } from 'src/i18n';

const DICE_RE = /^\d+d\d+$/i;
const CUSTOM_ORACLE_PREFIX = 'Stargazer/Oracles/Custom/';

function validateAndNormalizeOracle(raw: unknown, idx: number): ICustomOracle | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.Name !== 'string' || !obj.Name.trim()) return null;
  if (typeof obj.Dice !== 'string' || !DICE_RE.test(obj.Dice.trim())) return null;
  if (!Array.isArray(obj.Table) || obj.Table.length === 0) return null;

  const validTable = obj.Table.every((row) => {
    if (!row || typeof row !== 'object') return false;
    const r = row as Record<string, unknown>;
    return (
      typeof r.Floor === 'number' &&
      Number.isFinite(r.Floor) &&
      typeof r.Ceiling === 'number' &&
      Number.isFinite(r.Ceiling) &&
      typeof r.Result === 'string'
    );
  });
  if (!validTable) return null;

  let id = typeof obj.$id === 'string' ? obj.$id.trim() : '';
  if (!id || !id.startsWith(CUSTOM_ORACLE_PREFIX)) {
    const slug = obj.Name.trim().replace(/\s+/g, '_') || `Oracle_${Date.now()}_${idx}`;
    id = `${CUSTOM_ORACLE_PREFIX}${slug}`;
  }

  return {
    ...(obj as unknown as ICustomOracle),
    $id: id,
    Name: obj.Name.trim(),
    Dice: obj.Dice.trim().toLowerCase(),
  };
}

const strip = (oracles: ICustomOracle[]): ICustomOracle[] => {
  oracles.forEach((o, i) => {
    oracles[i].Table?.forEach((item, index) => {
      if (oracles[i].Table)
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        oracles[i].Table![index].Result = stripTags(item.Result);
    });
  });

  return oracles;
};

export const useOracles = defineStore({
  id: 'oracles',

  state() {
    return {
      data: <ICustomOracle[]>[],
    };
  },

  actions: {
    async populateStore() {
      await db.oracles.count(); // This is a hack that pokes the db after a data load
      if ((await db.oracles.count()) > 0) {
        try {
          const oracles = await db.oracles.toArray();

          this.data = strip(oracles);
        } catch (err) {
          console.log(err);
        }
      }
    },

    async save(oracle: ICustomOracle) {
      // Strip script tags from item texts
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      oracle.Table?.forEach((r, i) => (oracle.Table![i].Result = stripTags(r.Result)));

      const storeCopy = JSON.parse(JSON.stringify(oracle)) as ICustomOracle;
      await db.oracles.put(storeCopy).catch((err) => console.log(err));

      // repopulate store
      await this.populateStore();
    },

    async delete(oracle: ICustomOracle) {
      const id = oracle.$id;
      await db.oracles.delete(id);
      this.data.forEach((oracle, index) => {
        if (oracle.$id === id) {
          this.data.splice(index, 1);
        }
      });
    },

    async exportData() {
      const oracles = await db.oracles.toArray();

      const data = JSON.stringify(strip(oracles));
      const status = exportFile(`PipBoy-oracles-${now()}.json`, data, {
        mimeType: 'application/json',
      });
      if (status != true) alert(status);
    },

    loadData(file: File | null) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(String(ev.target?.result || ''));
        } catch {
          Notify.create({
            type: 'negative',
            message: translateKey('oracles.editor.importInvalidJson'),
          });
          return;
        }

        if (!Array.isArray(parsed)) {
          Notify.create({
            type: 'negative',
            message: translateKey('oracles.editor.importInvalidFormat'),
          });
          return;
        }

        const valid: ICustomOracle[] = [];
        let skipped = 0;
        parsed.forEach((item, idx) => {
          const normalized = validateAndNormalizeOracle(item, idx);
          if (normalized) valid.push(normalized);
          else skipped++;
        });

        if (valid.length === 0) {
          Notify.create({
            type: 'negative',
            message: translateKey('oracles.editor.importInvalidFormat'),
          });
          return;
        }

        try {
          await db.oracles.bulkPut(strip(valid));
          // Repopulate store with updated content
          await this.populateStore();
          Notify.create({
            type: 'positive',
            message: translateKey('oracles.editor.importSuccess', { count: valid.length }),
          });
          if (skipped > 0) {
            Notify.create({
              type: 'warning',
              message: translateKey('oracles.editor.importSkipped', { count: skipped }),
            });
          }
        } catch (err) {
          console.log(err);
          Notify.create({
            type: 'negative',
            message: translateKey('oracles.editor.importInvalidFormat'),
          });
        }
      };
      reader.readAsText(file);
    },
  },
});
