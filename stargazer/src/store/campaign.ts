import { defineStore } from 'pinia';
import { ECellStatus, ICampaign, ICellAnnotation, ISectorCell } from 'components/models';
import { NewCampaign, NewCombatState, NewJournal, NewWealthTrack } from 'src/lib/campaign';
import { NewAnnotation } from 'src/lib/sector';
import { NewContaminationTrack, NewScrapLedger, normalizeFactionReputation } from 'src/lib/wasteforgedHelpers';
import { translateKey } from 'src/i18n';
import { useConfig } from './config';
import { exportFile } from 'quasar';
import { db } from 'src/lib/db';
import { now } from 'src/lib/util';

const LEGACY_CELL_KEYS = [
  'factions',
  'notes',
  'stars',
  'planets',
  'settlements',
  'derelicts',
  'ships',
  'npcs',
  'creatures',
  'vaults',
  'sightings',
  'hooks',
  'zoneOverride',
];

const normalizeSectorCell = (rawCell: ISectorCell): void => {
  const record = rawCell as unknown as Record<string, unknown>;
  if (!Array.isArray(rawCell.annotations)) {
    rawCell.annotations = [];
  }
  const legacyNotes = typeof record.notes === 'string' ? record.notes.trim() : '';
  if (legacyNotes) {
    rawCell.annotations.push(NewAnnotation(translateKey('common.notes'), legacyNotes));
  }
  LEGACY_CELL_KEYS.forEach((k) => {
    if (k in record) {
      delete record[k];
    }
  });
};

export const useCampaign = defineStore({
  id: 'campaign',

  state() {
    return {
      data: NewCampaign(),
    };
  },

  actions: {
    ensureCellLocation(sector: number, cell: string | number) {
      const target = this.data.sectors[sector]?.cells[cell];
      if (target && target.stat !== ECellStatus.Location) {
        target.stat = ECellStatus.Location;
      }
    },

    ensureCellAnnotations(sector: number, cell: string): ICellAnnotation[] {
      const target = this.data.sectors[sector]?.cells[cell];
      if (!target) return [];
      if (!Array.isArray(target.annotations)) {
        target.annotations = [];
      }
      return target.annotations;
    },

    addAnnotation(sector: number, cell: string, annotation: ICellAnnotation) {
      const list = this.ensureCellAnnotations(sector, cell);
      list.unshift(annotation);
      this.ensureCellLocation(sector, cell);
    },

    removeAnnotation(sector: number, cell: string, index: number) {
      const list = this.ensureCellAnnotations(sector, cell);
      if (index >= 0 && index < list.length) {
        list.splice(index, 1);
      }
    },

    reorderAnnotation(sector: number, cell: string, fromIndex: number, toIndex: number) {
      const list = this.ensureCellAnnotations(sector, cell);
      if (fromIndex < 0 || fromIndex >= list.length || toIndex < 0 || toIndex >= list.length || fromIndex === toIndex) {
        return;
      }
      const [item] = list.splice(fromIndex, 1);
      list.splice(toIndex, 0, item);
    },

    moveAnnotation(
      annotationId: string,
      from: { sector: number; cell: string },
      to: { sector: number; cell: string }
    ) {
      if (!to.cell || to.cell === '__no-data__') return;
      if (from.sector === to.sector && from.cell === to.cell) return;
      const sourceList = this.ensureCellAnnotations(from.sector, from.cell);
      const targetCell = this.data.sectors[to.sector]?.cells[to.cell];
      if (!targetCell) return;
      const idx = sourceList.findIndex((a) => a.id === annotationId);
      if (idx === -1) return;
      const copy = JSON.parse(JSON.stringify(sourceList[idx])) as ICellAnnotation;
      if (!Array.isArray(targetCell.annotations)) {
        targetCell.annotations = [];
      }
      targetCell.annotations.unshift(copy);
      this.ensureCellLocation(to.sector, to.cell);
      sourceList.splice(idx, 1);
    },

    movePowerArmor(from: { sector: number; cell: string }, to: { sector: number; cell: string }) {
      if (!to.cell || to.cell === '__no-data__') return;
      if (from.sector === to.sector && from.cell === to.cell) return;
      const sourceCell = this.data.sectors[from.sector]?.cells[from.cell];
      const targetCell = this.data.sectors[to.sector]?.cells[to.cell];
      if (!sourceCell || !targetCell) return;
      sourceCell.powerArmor = false;
      targetCell.powerArmor = true;
      this.ensureCellLocation(to.sector, to.cell);
    },

    appendToJournal(index: number, text: string) {
      if (!Array.isArray(this.data.journal) || this.data.journal.length === 0 || !this.data.journal[index]) {
        if (!Array.isArray(this.data.journal)) this.data.journal = [];
        this.data.journal.unshift(NewJournal());
        this.data.journal[0].content += text;
        return;
      }
      this.data.journal[index].content += text;
    },

    exportJournal() {
      const doc = document.implementation.createHTMLDocument('Journal');
      const meta = doc.createElement('meta');
      meta.setAttribute('charset', 'utf-8');
      doc.head.prepend(meta);
      const style = doc.createElement('style');
      style.textContent =
        'body{background:#09170c;color:#18ff62;font-family:monospace,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem;line-height:1.55}' +
        '.entry{border:1px solid #0c4d20;padding:1rem;margin-bottom:1rem;background:#040c06}' +
        '.entry h3{margin-top:0;border-bottom:1px solid #0c4d20;padding-bottom:.4rem}';
      doc.head.append(style);

      this.data.journal.forEach((j) => {
        const div = doc.createElement('div');
        div.classList.add('entry');
        div.innerHTML = `<h3>${j.title}</h3><div class="content">${j.content}</div>`;

        doc.body.prepend(div);
      });

      const text = '<!DOCTYPE html>\n' + new XMLSerializer().serializeToString(doc);
      const status = exportFile(`PipBoy-journal-${now()}.html`, text, {
        mimeType: 'text/html;charset=utf-8',
      });
      if (status != true) alert(status);
    },

    async populateStore() {
      const config = useConfig();
      await config.populateStore();

      if ((await db.campaign.count()) > 0 && config.data.current !== '') {
        try {
          await this.load(config.data.current);
        } catch (err) {
          console.log(err);
        }
      } else {
        await this.new();
        await config.updateIndex();
      }
    },

    async new() {
      const config = useConfig();
      config.data.sector = 0;

      const newCam = NewCampaign();
      this.data = newCam;

      config.data.current = this.data.id;
      config.data.index.push({
        name: this.data?.name,
        id: this.data.id,
      });

      const storeCopy = JSON.parse(JSON.stringify(this.data)) as ICampaign;
      await db.campaign.put(storeCopy).catch((err) => console.log(err));
    },

    async save() {
      const storeCopy = JSON.parse(JSON.stringify(this.data)) as ICampaign;
      await db.campaign.update(this.data.id, storeCopy).catch((err) => console.log(err));

      const config = useConfig();
      await config.updateIndex();
    },

    async loadFirst() {
      const config = useConfig();
      // Set sector ID to 0 to prevent Sector page crash
      config.data.sector = 0;

      const allCampaigns = await db.campaign.toCollection().sortBy('name');
      const nextCampaign = allCampaigns[0];
      const nextCampaignId = nextCampaign?.id;
      if (nextCampaignId) {
        await this.load(nextCampaignId);
        config.data.current = nextCampaignId;
      } else {
        await this.new();
      }

      await config.updateIndex();
    },

    async load(id: string) {
      try {
        const campaign = await db.campaign.get(id);
        if (campaign) {
          // Set sector ID to 0 to prevent Sector page crash
          const config = useConfig();
          config.data.sector = 0;

          // Load campaign data
          if (!campaign.character.wealth) {
            campaign.character.wealth = NewWealthTrack();
          }
          if (!campaign.character.contamination) {
            campaign.character.contamination = NewContaminationTrack();
          }
          if (!campaign.character.scrapLedger) {
            campaign.character.scrapLedger = NewScrapLedger();
          }
          if (!campaign.combat) {
            campaign.combat = NewCombatState();
          } else {
            if (!Array.isArray(campaign.combat.objectives)) campaign.combat.objectives = [];
            if (!Array.isArray(campaign.combat.tensionClocks)) campaign.combat.tensionClocks = [];
            if (!Array.isArray(campaign.combat.foes)) campaign.combat.foes = [];
            if (typeof campaign.combat.notes !== 'string') campaign.combat.notes = '';
            if (!campaign.combat.transientConditions) campaign.combat.transientConditions = {};
          }
          if (!campaign.relationships) {
            campaign.relationships = [];
          }
          if (!Array.isArray(campaign.factions)) {
            campaign.factions = [];
          } else {
            campaign.factions.forEach((f) => {
              f.reputation = normalizeFactionReputation(f.reputation);
              if ('standing' in f) {
                delete (f as unknown as Record<string, unknown>).standing;
              }
            });
          }
          if (Array.isArray(campaign.sectors)) {
            campaign.sectors.forEach((sec) => {
              if (!sec.cells) sec.cells = {};
              Object.values(sec.cells).forEach((cell) => normalizeSectorCell(cell));
            });
          }
          this.data = campaign;
        } else {
          // we've entered bad state, rectify
          await this.loadFirst();
        }
      } catch (err) {
        console.log(err);
      }
    },

    async delete(id: string) {
      try {
        const config = useConfig();

        await db.campaign.delete(id);

        // If the deletion is for the active campaign, switch campaign
        if (config.data.current === id) {
          await this.loadFirst();
        }

        await config.updateIndex();
      } catch (err) {
        console.log(err);
      }
    },

    async exportData() {
      const data = JSON.stringify(await db.campaign.toArray());
      const status = exportFile(`PipBoy-campaign-${now()}.json`, data, {
        mimeType: 'application/json',
      });
      if (status != true) alert(status);
    },

    loadData(file: File | null) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const campaigns = JSON.parse(ev.target?.result as string) as ICampaign[];
        try {
          await db.campaign.bulkPut(campaigns);
          // Repopulate store with updated content
          await this.populateStore();
        } catch (err) {
          alert(err);
        }
      };
      reader.readAsText(file);
    },
  },
});
