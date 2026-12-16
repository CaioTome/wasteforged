<template>
  <div class="hexmap-shell q-mx-auto" :style="{ width: '100%', maxWidth: `${config.data.map.width}px` }">
    <div class="hexmap-controls row items-center q-gutter-xs">
      <q-btn round dense size="xs" color="secondary" icon="mdi-minus" :disable="zoom <= 1" @click="adjustZoom(-0.25)">
        <q-tooltip>{{ $t('sector.zoomOut') }}</q-tooltip>
      </q-btn>
      <q-badge color="dark" text-color="white" class="text-caption">{{ Math.round(zoom * 100) }}%</q-badge>
      <q-btn round dense size="xs" color="secondary" icon="mdi-plus" :disable="zoom >= 3" @click="adjustZoom(0.25)">
        <q-tooltip>{{ $t('sector.zoomIn') }}</q-tooltip>
      </q-btn>
      <q-btn v-if="zoom > 1 || panX !== 0 || panY !== 0" round dense size="xs" color="secondary" icon="mdi-restore" @click="resetView">
        <q-tooltip>{{ $t('sector.zoomReset') }}</q-tooltip>
      </q-btn>
    </div>

    <div
      class="hexmap"
      ref="hexmap"
      :style="{
        width: '100%',
        aspectRatio: `${config.data.map.width} / ${config.data.map.height}`,
        touchAction: zoom > 1 ? 'none' : 'pan-y',
      }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @click="click($event)"
    ></div>
  </div>

  <q-dialog v-model="showDialog" transition-show="fade" transition-hide="fade" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
    <q-card v-if="selectedCell" class="card-bg" style="min-width: 44%">
      <q-card-section class="row justify-between items-center bg-secondary text-h5 q-gutter-x-sm no-wrap">
        <img
          :src="selectedCellMarkerUrl"
          alt=""
          class="pip-icon cursor-pointer"
          style="width: 28px; height: 28px; object-fit: contain"
          @click="showMarkerPicker = true"
        />
        <q-input
          class="col"
          :label="$t('sector.cellName')"
          v-model="selectedCell.name"
          dense
          borderless
        />
        <q-btn class="col-shrink" icon="close" flat dense @click="showDialog = false" />
      </q-card-section>

      <q-card-section class="q-pa-sm q-gutter-y-sm">
        <div class="row q-gutter-sm items-center">
          <q-select
            class="col-grow"
            :label="$t('sector.setCellStatus')"
            :hint="$t('sector.setCellStatusHint')"
            v-model="selectedCell.stat"
            :options="cellStatusOpts"
            map-options
            emit-value
            dense
            outlined
          />
          <q-btn
            class="col-shrink"
            dense
            outline
            color="primary"
            :label="$t('sector.goHere')"
            @click="setPlayerHere"
          />
        </div>

        <div class="row q-gutter-xs items-center">
          <q-btn
            dense
            outline
            size="sm"
            color="primary"
            icon="mdi-map-marker-radius"
            :label="$t('sector.changeMarker')"
            @click="showMarkerPicker = true"
          />
          <q-btn-toggle
            :model-value="selectedCell.markerDiscovered !== false"
            @update:model-value="onToggleDiscovered"
            dense
            size="sm"
            no-caps
            unelevated
            toggle-color="primary"
            toggle-text-color="dark"
            :options="[
              { label: $t('sector.markerDiscovered'), value: true },
              { label: $t('sector.markerRumor'), value: false },
            ]"
          />
          <q-btn
            dense
            size="sm"
            :outline="!selectedCell.powerArmor"
            :color="selectedCell.powerArmor ? 'primary' : 'grey-6'"
            :text-color="selectedCell.powerArmor ? 'dark' : 'primary'"
            :label="$t('sector.powerArmorHere')"
            @click="togglePowerArmor"
          >
            <template v-slot:default>
              <img
                :src="powerArmorIconUrl"
                alt=""
                class="pip-icon q-ml-xs"
                style="width: 16px; height: 16px; object-fit: contain"
              />
            </template>
          </q-btn>
          <q-btn
            v-if="selectedCell.powerArmor"
            dense
            outline
            size="sm"
            color="primary"
            icon="mdi-transfer-right"
            :label="$t('sector.movePowerArmor')"
            @click="showMovePowerArmor = true"
          />
        </div>
      </q-card-section>

      <q-card-section class="q-pa-sm">
        <cell :sectorID="config.data.sector" :cellID="selectedID" />
      </q-card-section>
    </q-card>
  </q-dialog>

  <f-o-4-marker-picker
    v-if="selectedCell"
    v-model="showMarkerPicker"
    :marker-id="selectedCell.markerId || ''"
    :discovered="selectedCell.markerDiscovered !== false"
    @update:marker-id="onSelectMarker"
    @update:discovered="onToggleDiscovered"
  />

  <q-dialog v-model="showMovePowerArmor">
    <q-card class="card-bg" style="width: 420px; max-width: 94vw">
      <q-card-section class="row items-center justify-between bg-secondary q-py-xs q-px-sm">
        <div class="text-h6 sf-header">{{ $t('sector.movePowerArmor') }}</div>
        <q-btn flat dense icon="close" @click="showMovePowerArmor = false" />
      </q-card-section>
      <q-card-section class="q-pa-sm">
        <location-select icon="mdi-transfer-right" @selected="onMovePowerArmor" />
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted, ref, watch, PropType } from 'vue';

import { ECellStatus, ISearchResults, ISectorCell } from '../models';

import { useCampaign } from 'src/store/campaign';
import { useConfig } from 'src/store/config';

import { CellLabel, hasCellContent, NewCell, resolveCellMarkerUrl } from 'src/lib/sector';
import { enumOptions } from 'src/i18n';
import { Svg, SVG } from '@svgdotjs/svg.js';
import { extendHex, defineGrid } from 'honeycomb-grid';
import { icon } from 'src/lib/icons';

import Cell from './Cell.vue';
import FO4MarkerPicker from './FO4MarkerPicker.vue';
import LocationSelect from 'src/components/Widgets/LocationSelect.vue';

export default defineComponent({
  components: { Cell, FO4MarkerPicker, LocationSelect },
  name: 'HexMap',
  props: {
    searchResults: {
      type: Object as PropType<ISearchResults>,
      default: <ISearchResults>{},
    },
  },
  setup(props) {
    const campaign = useCampaign();
    const config = useConfig();
    const showDialog = ref(false);
    const showMarkerPicker = ref(false);
    const showMovePowerArmor = ref(false);
    const selectedID = ref('');
    const cellStatusOpts = computed(() => enumOptions(Object.values(ECellStatus), 'enums.cellStatus'));
    const powerArmorIconUrl = icon.powerArmor();

    const selectedCell = computed((): ISectorCell | null => {
      if (!selectedID.value) return null;
      return campaign.data.sectors[config.data.sector]?.cells[selectedID.value] || null;
    });

    const selectedCellMarkerUrl = computed((): string => {
      if (!selectedCell.value) return icon.marker('waypoint', true);
      return resolveCellMarkerUrl(selectedCell.value);
    });

    const setPlayerHere = () => {
      if (!selectedID.value) return;
      campaign.data.character.location = selectedID.value;
      campaign.data.character.locationSector = config.data.sector;
    };

    const onSelectMarker = (id: string) => {
      if (!selectedCell.value) return;
      selectedCell.value.markerId = id;
      if (id && selectedCell.value.stat !== ECellStatus.Location) {
        selectedCell.value.stat = ECellStatus.Location;
      }
    };

    const onToggleDiscovered = (val: boolean) => {
      if (!selectedCell.value) return;
      selectedCell.value.markerDiscovered = val;
    };

    const togglePowerArmor = () => {
      if (!selectedCell.value) return;
      selectedCell.value.powerArmor = !selectedCell.value.powerArmor;
      if (selectedCell.value.powerArmor && selectedCell.value.stat === ECellStatus.Empty) {
        selectedCell.value.stat = ECellStatus.Location;
      }
    };

    const onMovePowerArmor = (target: { sector: number; cell: string }) => {
      if (!selectedID.value || !target?.cell || target.cell === '__no-data__') return;
      campaign.movePowerArmor({ sector: config.data.sector, cell: selectedID.value }, target);
      showMovePowerArmor.value = false;
    };

    const hexmap = ref(null);
    const h = (x: number, y: number): string => {
      return `h-${x}-${y}`;
    };

    const Hex = extendHex({ size: config.data.map.hexSize });
    const Grid = defineGrid(Hex);
    const grid = Grid.rectangle({
      width: Math.floor(config.data.map.width / (config.data.map.hexSize * 2)) + 3,
      height: Math.floor(config.data.map.height / (config.data.map.hexSize * 2)) + 3,
    });
    const corners = Hex().corners();
    const points = corners.map((p) => `${p.x},${p.y}`).join(' ');

    let map: Svg;
    const zoom = ref(1);
    const panX = ref(0);
    const panY = ref(0);

    const clampPan = () => {
      const w = config.data.map.width;
      const hVal = config.data.map.height;
      const vbW = w / zoom.value;
      const vbH = hVal / zoom.value;
      panX.value = Math.max(0, Math.min(w - vbW, panX.value));
      panY.value = Math.max(0, Math.min(hVal - vbH, panY.value));
    };

    const syncViewBox = () => {
      if (!map) return;
      clampPan();
      const vbW = config.data.map.width / zoom.value;
      const vbH = config.data.map.height / zoom.value;
      map.viewbox(panX.value, panY.value, vbW, vbH);
    };

    const adjustZoom = (delta: number) => {
      const next = Math.max(1, Math.min(3, Number((zoom.value + delta).toFixed(2))));
      if (next === zoom.value) return;
      const oldW = config.data.map.width / zoom.value;
      const oldH = config.data.map.height / zoom.value;
      const newW = config.data.map.width / next;
      const newH = config.data.map.height / next;
      panX.value += (oldW - newW) / 2;
      panY.value += (oldH - newH) / 2;
      zoom.value = next;
      syncViewBox();
    };

    const resetView = () => {
      zoom.value = 1;
      panX.value = 0;
      panY.value = 0;
      syncViewBox();
    };

    onMounted(() => {
      map = SVG()
        .addTo(hexmap.value as unknown as HTMLElement)
        .size('100%', '100%')
        .viewbox(0, 0, config.data.map.width, config.data.map.height);
      fullRender();
    });

    /* MAP RENDER FUNCTIONS */
    const getXY = (id: string): { x: number; y: number } => {
      const s = id.split(/-/g);
      if (s.length === 3) {
        const hex = grid.get({ x: +s[1], y: +s[2] });
        if (hex) {
          const { x, y } = hex.toPoint();
          return { x, y };
        }
      }
      return { x: 0, y: 0 };
    };

    const fullRender = () => {
      if (!map) return;
      renderMap();
      renderTopoGrid();
      renderFills();
      renderIcons();
      renderLabels();
      renderSearch();
      renderPlayer();
    };

    const renderFills = () => {
      if (!map) return;
      const cells = campaign.data.sectors[config.data.sector]?.cells || {};
      Object.keys(cells).forEach((id) => {
        map.find(`.${id}`).forEach((cell) => {
          const c = cells[id];
          cell.removeClass('hex-location');
          cell.removeClass('hex-rumor');
          cell.removeClass('hex-passage');

          switch (c.stat) {
            case ECellStatus.Location:
              if (c.markerDiscovered === false) {
                cell.fill('var(--pip-cell-rumor, rgba(24, 255, 98, 0.06))');
                cell.addClass('hex-rumor');
              } else {
                cell.fill('var(--pip-cell-location, rgba(24, 255, 98, 0.16))');
                cell.addClass('hex-location');
              }
              break;

            case ECellStatus.Passage:
              cell.fill('var(--pip-cell-passage, rgba(24, 255, 98, 0.08))');
              cell.addClass('hex-passage');
              break;

            default:
              cell.fill('none');
              break;
          }
        });
      });
    };

    const renderIcons = () => {
      if (!map) return;
      map.find('.icons').forEach((i) => i.remove());

      const icons = SVG().group().addClass('icons');
      const cells = campaign.data.sectors[config.data.sector]?.cells || {};

      Object.keys(cells).forEach((id) => {
        const c = cells[id];
        if (c.stat !== ECellStatus.Location && !c.powerArmor) return;

        const { x, y } = getXY(id);
        const hs = config.data.map.hexSize;

        if (c.stat === ECellStatus.Location && hasCellContent(c)) {
          const path = resolveCellMarkerUrl(c);
          if (path) {
            const img = SVG()
              .image(path)
              .addClass('icon')
              .size(hs, hs)
              .addTo(icons)
              .move(x + (hs / 2) * 0.7, y + hs / 2);

            img.mouseenter(() => {
              img.animate(100).transform({ scale: 1.25 });
            });

            img.mouseleave(() => {
              img.animate(100).transform({ scale: 1 });
            });
          }
        }

        if (c.powerArmor) {
          SVG()
            .image(powerArmorIconUrl)
            .addClass('icon')
            .addClass('power-armor-marker')
            .size(hs * 0.65, hs * 0.65)
            .addTo(icons)
            .move(x + hs * 0.12, y + hs * 0.15);
        }
      });

      icons.addTo(map);
      map.find('.ship').forEach((s) => s.front());
    };

    const renderTopoGrid = () => {
      if (!map) return;
      map.find('.topo-grid').forEach((i) => i.remove());
      if (config.data.map.topoGrid === false) return;

      const topo = SVG().group().addClass('topo-grid');
      const w = config.data.map.width;
      const hVal = config.data.map.height;
      const cx = w / 2;
      const cy = hVal / 2;

      [0.22, 0.44, 0.68].forEach((scale) => {
        SVG()
          .circle(Math.min(w, hVal) * scale)
          .center(cx, cy)
          .fill('none')
          .stroke({ color: 'var(--pip-phosphor)', width: 0.75, opacity: 0.22, dasharray: '4,6' })
          .addTo(topo);
      });
      SVG()
        .line(0, cy, w, cy)
        .stroke({ color: 'var(--pip-phosphor)', width: 0.6, opacity: 0.18 })
        .addTo(topo);
      SVG()
        .line(cx, 0, cx, hVal)
        .stroke({ color: 'var(--pip-phosphor)', width: 0.6, opacity: 0.18 })
        .addTo(topo);

      topo.addTo(map).back();
    };

    const renderLabels = () => {
      if (!map) return;
      map.find('.labels').forEach((i) => i.remove());

      if (config.data.map.showLabels === false) return;

      const labels = SVG().group().addClass('labels');
      const cells = campaign.data.sectors[config.data.sector]?.cells || {};

      Object.keys(cells).forEach((id) => {
        const c = cells[id];
        const { label } = CellLabel(c, id);
        const displayLabel = label?.trim();
        if (!displayLabel || displayLabel === id) return;

        const { x, y } = getXY(id);

        SVG()
          .text(displayLabel)
          .addClass('label')
          .addTo(labels)
          .font({ fill: 'var(--pip-phosphor)', weight: 'bold', size: config.data.map.hexSize * 0.75 })
          .stroke({ color: '#040c06', width: 2 })
          .move(x - config.data.map.hexSize * 0.5, y - config.data.map.hexSize * 0.9);
      });

      labels.addTo(map).front();
    };

    const renderSearch = () => {
      if (!map) return;
      map.find('.search-label').forEach((i) => i.remove());
      map.find('.search-match').forEach((i) => i.removeClass('search-match'));

      const sectorResults = props.searchResults?.[config.data.sector];
      if (!sectorResults) return;

      Object.keys(sectorResults).forEach((id) => {
        if (campaign.data.sectors[config.data.sector]?.cells[id]) {
          map.find(`.${id}`).forEach((hexEl) => hexEl.addClass('search-match'));
        }
      });
    };

    const renderPlayer = () => {
      if (!map) return;
      map.find('.ship').forEach((i) => i.remove());

      const loc = (campaign.data.character.location || '').trim();
      if (!loc) return;

      const locSector = campaign.data.character.locationSector;
      if (locSector !== undefined && locSector !== config.data.sector) return;

      const { x, y } = getXY(loc);
      SVG()
        .image(icon.player())
        .addClass('ship')
        .size(config.data.map.hexSize * 0.9, config.data.map.hexSize * 0.9)
        .addTo(map)
        .move(x + config.data.map.hexSize * 0.95, y)
        .front();
    };

    const renderMap = () => {
      if (!map) return;
      map.clear();

      grid.forEach((hex) => {
        const { x, y } = hex.toPoint();
        const id = h(hex.x, hex.y);
        const cell = map.polygon(points).addClass('hex').addClass(id);
        cell.translate(x, y);
        cell.fill('none');
      });
    };

    let dragging = false;
    let pointerMoved = false;
    let startClientX = 0;
    let startClientY = 0;
    let startPanX = 0;
    let startPanY = 0;

    const onPointerDown = (ev: PointerEvent) => {
      if (zoom.value <= 1) return;
      dragging = true;
      pointerMoved = false;
      startClientX = ev.clientX;
      startClientY = ev.clientY;
      startPanX = panX.value;
      startPanY = panY.value;
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!dragging || zoom.value <= 1) return;
      const dx = ev.clientX - startClientX;
      const dy = ev.clientY - startClientY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        pointerMoved = true;
      }
      if (!pointerMoved) return;
      const el = hexmap.value as HTMLElement | null;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const vbW = config.data.map.width / zoom.value;
      const vbH = config.data.map.height / zoom.value;
      panX.value = startPanX - (dx / rect.width) * vbW;
      panY.value = startPanY - (dy / rect.height) * vbH;
      syncViewBox();
    };

    const onPointerUp = () => {
      dragging = false;
    };

    const onPointerCancel = () => {
      dragging = false;
      pointerMoved = false;
    };

    const toSvgPoint = (ev: MouseEvent): { x: number; y: number } => {
      const svgEl = (hexmap.value as HTMLElement | null)?.querySelector('svg');
      if (svgEl) {
        const ctm = svgEl.getScreenCTM();
        if (ctm) {
          const pt = svgEl.createSVGPoint();
          pt.x = ev.clientX;
          pt.y = ev.clientY;
          const transformed = pt.matrixTransform(ctm.inverse());
          return { x: transformed.x, y: transformed.y };
        }
        const rect = svgEl.getBoundingClientRect();
        if (rect.width && rect.height) {
          const vbW = config.data.map.width / zoom.value;
          const vbH = config.data.map.height / zoom.value;
          return {
            x: panX.value + ((ev.clientX - rect.left) / rect.width) * vbW,
            y: panY.value + ((ev.clientY - rect.top) / rect.height) * vbH,
          };
        }
      }
      return { x: ev.offsetX, y: ev.offsetY };
    };

    const click = (ev: MouseEvent) => {
      if (pointerMoved) {
        pointerMoved = false;
        return;
      }
      const { x, y } = toSvgPoint(ev);
      const hex = grid.get(Grid.pointToHex(x, y));
      if (!hex) return;

      const id = h(hex.x, hex.y);
      const cells = campaign.data.sectors[config.data.sector].cells;

      if (!cells[id] || cells[id].stat === ECellStatus.Empty) {
        map.find(`.${id}`).forEach((c) => c.fill('rgba(18, 184, 71, 0.08)'));

        const c = NewCell(id);
        c.stat = ECellStatus.Passage;
        cells[id] = c;
        return;
      }

      selectedID.value = id;
      showDialog.value = true;
    };

    /* RENDER TRIGGERS */
    watch(
      () => config.data.map.topoGrid,
      () => renderTopoGrid()
    );

    watch(
      () => config.data.map.showLabels,
      () => renderLabels()
    );

    watch(
      () => [campaign.data.character.location, campaign.data.character.locationSector],
      () => renderPlayer()
    );

    watch(
      () => props.searchResults,
      () => renderSearch(),
      { deep: true }
    );

    watch(
      () => campaign.$state.data.sectors[config.data.sector]?.cells,
      () => {
        renderFills();
        renderIcons();
        renderLabels();
      },
      { deep: true }
    );

    watch(
      () => config.data.sector,
      () => fullRender()
    );

    watch(
      () => campaign.data.id,
      () => fullRender()
    );

    return {
      campaign,
      config,
      hexmap,
      zoom,
      panX,
      panY,
      adjustZoom,
      resetView,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      click,
      showDialog,
      showMarkerPicker,
      showMovePowerArmor,
      selectedID,
      selectedCell,
      selectedCellMarkerUrl,
      powerArmorIconUrl,
      setPlayerHere,
      onSelectMarker,
      onToggleDiscovered,
      togglePowerArmor,
      onMovePowerArmor,
      ECellStatus,
      cellStatusOpts,
    };
  },
});
</script>

<style lang="sass">
.hexmap-shell
  position: relative
  overflow: hidden

.hexmap-controls
  position: absolute
  top: 6px
  right: 6px
  z-index: 5
  background: var(--pip-bg-surface)
  border: 1px solid var(--pip-border)
  padding: 3px 6px
  border-radius: 2px

svg polygon.hex
  stroke: var(--pip-phosphor-dim)
  stroke-width: 1pt

svg polygon.hex.hex-location
  stroke: var(--pip-phosphor-mid)
  stroke-width: 1.4pt

svg polygon.hex.hex-rumor
  stroke: var(--pip-phosphor-mid)
  stroke-dasharray: 4 3
  stroke-width: 1.2pt

svg polygon.hex.search-match
  stroke: var(--pip-phosphor)
  stroke-width: 2.5pt

svg .label
  paint-order: stroke fill
</style>
