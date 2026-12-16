<template>
  <q-layout view="hHh lpR fFf" :class="{ crt: crt }">
    <q-header class="pip-header text-primary" height-hint="104">
      <q-toolbar class="pip-toolbar">
        <q-btn dense flat icon="menu" color="primary" @click="toggleLeftDrawer" />

        <q-toolbar-title class="sf-header text-h6 row items-center no-wrap" :class="{ ellipsis: $q.screen.lt.sm }">
          <pip-icon name="fo4:marker/vault" size="24px" class="q-mr-sm" />
          <span class="pip-brand-title">{{ $t('nav.appTitle') }}</span>
          <span v-if="$q.screen.gt.xs" class="pip-brand-model q-ml-sm">3000 MK IV</span>
        </q-toolbar-title>

        <q-btn v-if="isSaving" icon="save" flat dense disable color="primary" />
        <q-btn icon="search" flat dense color="primary" @click="showQuickSearch = true">
          <q-tooltip>{{ $t('quickSearch.tooltip') }}</q-tooltip>
        </q-btn>
        <q-btn icon="mdi-dice-6" flat dense color="primary" @click="showRoller = !showRoller">
          <q-tooltip>{{ $t('nav.toggleRoller') }}</q-tooltip>
        </q-btn>

        <q-toggle v-if="$q.screen.gt.xs" icon="delete" color="primary" v-model="config.data.edit">
          <q-tooltip>{{ $t('nav.toggleDelete') }}</q-tooltip>
        </q-toggle>

        <q-btn dense flat color="primary" icon="edit_note" @click="toggleRightDrawer">
          <q-tooltip>{{ $t('nav.toggleRightDrawer') }} (Ctrl+B)</q-tooltip>
        </q-btn>
      </q-toolbar>

      <!-- Desktop 5 Canonical Pip-Boy Tabs: STAT | INV | DATA | MAP | RADIO -->
      <div v-if="$q.screen.gt.xs" class="pip-main-tabs row items-center justify-center no-wrap">
        <router-link
          v-for="tab in pipMainTabs"
          :key="tab.id"
          :to="tab.to"
          class="pip-main-tab pip-mono"
          :class="{ 'pip-main-tab--active': activePipTab === tab.id }"
        >
          {{ $t(tab.labelKey) }}
        </router-link>
      </div>

      <!-- Contextual Sub-Tabs (Fallout 4 style) when inside DATA -->
      <div v-if="activePipTab === 'data'" class="pip-sub-tabs row items-center justify-center q-gutter-xs">
        <router-link
          v-for="sub in dataSubTabs"
          :key="sub.to"
          :to="sub.to"
          class="pip-sub-tab pip-mono"
          :class="{ 'pip-sub-tab--active': currentPath === sub.to }"
        >
          {{ $t(sub.labelKey) }}
        </router-link>
      </div>
    </q-header>

    <q-drawer elevated overlay v-model="leftDrawerOpen" side="left" bordered>
      <!-- Mobile-only extra routes & Delete toggle -->
      <template v-if="$q.screen.lt.sm">
        <q-list dense>
          <q-item clickable v-ripple to="/campaign" @click="leftDrawerOpen = false">
            <q-item-section avatar><q-icon name="mdi-book-account" /></q-item-section>
            <q-item-section>{{ $t('nav.campaign') }}</q-item-section>
          </q-item>
          <q-item v-if="config.data.journalTab" clickable v-ripple to="/journal" @click="leftDrawerOpen = false">
            <q-item-section avatar><q-icon name="mdi-notebook" /></q-item-section>
            <q-item-section>{{ $t('nav.journal') }}</q-item-section>
          </q-item>
          <q-item>
            <q-item-section avatar><q-icon name="delete" /></q-item-section>
            <q-item-section>
              <q-toggle v-model="config.data.edit" :label="$t('nav.toggleDelete')" />
            </q-item-section>
          </q-item>
        </q-list>
        <q-separator />
      </template>

      <!-- left drawer content -->
      <div class="q-pa-sm">
        <q-input
          dense
          outlined
          :label="$t('campaign.name')"
          v-model="campaign.data.name"
          debounce="300"
        />
      </div>
      <q-btn class="full-width" :label="$t('nav.newCampaign')" flat @click="addCampaign" icon-right="add" />
      <q-list>
        <q-item
          class="items-center"
          v-for="item in sortedCampaignIndex"
          :key="item.id"
          :active="item.id == campaign.data?.id"
          clickable
          v-ripple
        >
          <q-item-section @click="config.data.current = item.id" class="row full-width no-wrap">
            {{ formatCampaignIndexName(item.name) }}
          </q-item-section>
          <q-item-section class="col-shrink" v-if="config.data.index.length > 1 && config.data.edit">
            <q-btn
              icon="delete"
              flat
              dense
              @click="
                campaignToDelete = item.id;
                campaignToDeleteName = item.name;
                showCampaignDelete = true;
              "
            />
          </q-item-section>
        </q-item>
      </q-list>

      <q-separator size="lg" />

      <q-list class="text-primary">
        <q-expansion-item icon="import_export" :label="$t('nav.dataBackup')">
          <q-item clickable v-ripple @click="campaign.exportData">
            <q-item-section avatar>
              <q-icon name="download" />
            </q-item-section>
            <q-item-section>
              {{ $t('nav.exportCampaign') }}
              <q-tooltip>{{ $t('nav.exportCampaignTip') }}</q-tooltip>
            </q-item-section>
          </q-item>

          <q-item clickable v-ripple @click="showDataLoad = true">
            <q-item-section avatar>
              <q-icon name="upload" />
            </q-item-section>
            <q-item-section>
              {{ $t('nav.loadCampaign') }}
              <q-tooltip>{{ $t('nav.loadCampaignTip') }}</q-tooltip>
            </q-item-section>
          </q-item>

          <q-separator />

          <q-item clickable v-ripple @click="customAssets.exportData">
            <q-item-section avatar>
              <q-icon name="download" />
            </q-item-section>
            <q-item-section>
              {{ $t('nav.exportCustomAssets') }}
              <q-tooltip>{{ $t('nav.exportCustomAssetsTip') }}</q-tooltip>
            </q-item-section>
          </q-item>

          <q-item clickable v-ripple @click="showAssetLoad = true">
            <q-item-section avatar>
              <q-icon name="upload" />
            </q-item-section>
            <q-item-section>
              {{ $t('nav.loadCustomAssets') }}
              <q-tooltip>{{ $t('nav.loadCustomAssetsTip') }}</q-tooltip>
            </q-item-section>
          </q-item>

          <q-separator />

          <q-item clickable v-ripple @click="customOracles.exportData">
            <q-item-section avatar>
              <q-icon name="download" />
            </q-item-section>
            <q-item-section>
              {{ $t('nav.exportCustomOracles') }}
              <q-tooltip>{{ $t('nav.exportCustomOraclesTip') }}</q-tooltip>
            </q-item-section>
          </q-item>

          <q-item clickable v-ripple @click="showOracleLoad = true">
            <q-item-section avatar>
              <q-icon name="upload" />
            </q-item-section>
            <q-item-section>
              {{ $t('nav.loadCustomOracles') }}
              <q-tooltip>{{ $t('nav.loadCustomOraclesTip') }}</q-tooltip>
            </q-item-section>
          </q-item>

          <q-separator />

          <q-item clickable v-ripple @click="campaign.exportJournal">
            <q-item-section avatar>
              <q-icon name="download" />
            </q-item-section>
            <q-item-section>
              {{ $t('nav.exportJournal') }}
              <q-tooltip>{{ $t('nav.exportJournalTip') }}</q-tooltip>
            </q-item-section>
          </q-item>
        </q-expansion-item>

        <q-expansion-item icon="palette" :label="$t('nav.appearance')" v-if="config.data.theme">
          <div class="q-pa-sm q-gutter-sm">
            <q-select
              dense
              outlined
              :label="$t('nav.themePreset')"
              :model-value="config.data.theme.preset"
              @update:model-value="selectThemePreset"
              :options="themePresetOptions"
              map-options
              emit-value
            />

            <div class="row q-col-gutter-xs">
              <div class="col-12 col-sm-6" v-for="field in themeColorFields" :key="field.key">
                <q-input
                  dense
                  outlined
                  :label="$t(field.labelKey)"
                  :model-value="config.data.theme[field.key]"
                  @update:model-value="(val) => updateThemeColor(field.key, String(val || ''))"
                >
                  <template v-slot:append>
                    <q-icon name="colorize" class="cursor-pointer" :style="{ color: config.data.theme[field.key] }">
                      <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                        <q-color
                          :model-value="config.data.theme[field.key]"
                          @update:model-value="(val) => updateThemeColor(field.key, String(val || ''))"
                        />
                      </q-popup-proxy>
                    </q-icon>
                  </template>
                </q-input>
              </div>
            </div>

            <q-toggle v-model="config.data.crtMode" :label="$t('nav.crtMode')" dense />

            <q-btn
              flat
              dense
              size="sm"
              icon="restart_alt"
              :label="$t('nav.restoreDefaultTheme')"
              class="full-width"
              @click="restoreDefaultTheme"
            />
          </div>
        </q-expansion-item>

        <q-expansion-item icon="mdi-map-marker-radius" :label="$t('nav.regions')">
          <div class="q-pa-sm q-gutter-sm">
            <div v-for="(reg, idx) in config.data.regions || []" :key="reg.id" class="row items-center q-gutter-xs no-wrap">
              <q-input
                dense
                outlined
                class="col"
                v-model="reg.name"
                :hint="$t(`enums.region.${reg.baseRegion}`)"
              />
              <q-btn
                v-if="!reg.locked"
                flat
                dense
                icon="delete"
                color="negative"
                @click="removeRegion(idx)"
              />
            </div>

            <q-separator />

            <div class="text-caption text-grey-4">{{ $t('nav.addRegion') }}</div>
            <q-input dense outlined v-model="newRegionName" :label="$t('common.name')" />
            <q-select
              dense
              outlined
              v-model="newRegionBase"
              :options="baseRegionOptions"
              :label="$t('nav.baseOracleTable')"
              map-options
              emit-value
            />
            <q-btn
              flat
              dense
              icon="add"
              :label="$t('common.add')"
              class="full-width"
              :disable="!newRegionName.trim()"
              @click="addRegion"
            />
          </div>
        </q-expansion-item>

        <q-expansion-item icon="mdi-earth" :label="$t('nav.scenario')">
          <div class="q-pa-sm q-gutter-sm">
            <div class="text-caption text-grey-4">{{ $t('nav.commonwealthDesc') }}</div>
            <q-btn
              outline
              dense
              no-caps
              color="primary"
              icon="mdi-flag-variant"
              :label="commonwealthArmed ? $t('nav.confirmCommonwealth') : $t('nav.loadCommonwealth')"
              class="full-width"
              @click="handleCommonwealthClick"
            />
          </div>
        </q-expansion-item>

        <q-separator size="lg" />

        <q-item>
          <q-item-section avatar>
            <q-toggle v-model="config.data.journalTab" :label="$t('nav.useJournalTab')" />
          </q-item-section>
        </q-item>

        <q-item>
          <q-item-section avatar>
            <q-toggle v-model="config.data.skipBoot" :label="$t('nav.skipBoot')" />
          </q-item-section>
        </q-item>

        <q-item>
          <q-item-section avatar>
            <q-toggle v-model="config.data.wealthTrack" :label="$t('nav.wealthTrack')" />
          </q-item-section>
        </q-item>

        <q-item>
          <q-item-section avatar>
            <q-toggle v-model="config.data.radiationTrack" :label="$t('nav.radiationTrack')" />
          </q-item-section>
        </q-item>

        <q-item>
          <q-item-section avatar>
            <q-toggle v-model="config.data.attributeProgression" :label="$t('nav.attributeProgression')" />
          </q-item-section>
        </q-item>

        <q-separator size="lg" />

        <q-item clickable v-ripple @click="showAbout = true">
          <q-item-section avatar>
            <q-icon name="info" />
          </q-item-section>
          <q-item-section>
            {{ $t('nav.about') }}
            <q-tooltip>{{ $t('nav.aboutTip') }}</q-tooltip>
          </q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-drawer
      id="rightDrawer"
      show-if-above
      v-model="rightDrawerOpen"
      side="right"
      :width="width"
      bordered
    >
      <!-- right drawer sticky quick switcher -->
      <div class="right-drawer-nav bg-secondary row items-center justify-around q-pa-xs q-gutter-xs">
        <q-btn
          dense
          flat
          no-caps
          size="sm"
          icon="mdi-dice-multiple"
          :label="$t('nav.oraclesHeader')"
          :color="activeRightSection === 'oracles' ? 'primary' : 'white'"
          @click="jumpToRightSection('oracles')"
        />
        <q-btn
          dense
          flat
          no-caps
          size="sm"
          icon="mdi-file-document-multiple"
          :label="$t('nav.movesHeader')"
          :color="activeRightSection === 'moves' ? 'primary' : 'white'"
          @click="jumpToRightSection('moves')"
        />
        <q-btn
          dense
          flat
          no-caps
          size="sm"
          icon="mdi-book-open-variant"
          :label="$t('nav.referenceHeader')"
          :color="activeRightSection === 'reference' ? 'primary' : 'white'"
          @click="jumpToRightSection('reference')"
        />
        <q-btn
          v-if="!config.data.journalTab"
          dense
          flat
          no-caps
          size="sm"
          icon="mdi-notebook"
          :label="$t('nav.journal')"
          :color="activeRightSection === 'journal' ? 'primary' : 'white'"
          @click="jumpToRightSection('journal')"
        />
      </div>

      <!-- right drawer content -->
      <div class="row">
        <q-expansion-item v-model="oraclesOpen" class="col-12" id="oracles">
          <template v-slot:header>
            <div class="text-h4 sf-header col-grow">{{ $t('nav.oraclesHeader') }}</div>
          </template>
          <oracles class="q-pl-sm q-pr-sm" />
        </q-expansion-item>
      </div>

      <div class="row">
        <q-expansion-item v-model="movesOpen" class="col-12" id="moves">
          <template v-slot:header>
            <div class="text-h4 sf-header col-grow">{{ $t('nav.movesHeader') }}</div>
          </template>
          <moves class="q-pl-sm q-pr-sm" />
        </q-expansion-item>
      </div>

      <div class="row">
        <q-expansion-item v-model="referenceOpen" class="col-12" id="reference">
          <template v-slot:header>
            <div class="text-h4 sf-header col-grow">{{ $t('nav.referenceHeader') }}</div>
          </template>
          <reference-dictionary class="q-pl-sm q-pr-sm" />
        </q-expansion-item>
      </div>

      <div id="journal" />
      <journal v-if="!config.data.journalTab" />

      <q-fab color="primary" icon="keyboard_arrow_left" direction="left" class="journal-to-top">
        <q-fab-action color="primary" @click="jumpToRightSection('oracles')" icon="mdi-dice-multiple">
          <q-tooltip>{{ $t('nav.scrollToOracles') }}</q-tooltip>
        </q-fab-action>
        <q-fab-action color="primary" @click="jumpToRightSection('moves')" icon="mdi-file-document-multiple">
          <q-tooltip>{{ $t('nav.scrollToMoves') }}</q-tooltip>
        </q-fab-action>
        <q-fab-action color="primary" @click="jumpToRightSection('reference')" icon="mdi-book-open-variant">
          <q-tooltip>{{ $t('nav.scrollToReference') }}</q-tooltip>
        </q-fab-action>
        <q-fab-action v-if="!config.data.journalTab" color="primary" @click="jumpToRightSection('journal')" icon="mdi-notebook">
          <q-tooltip>{{ $t('nav.scrollToJournal') }}</q-tooltip>
        </q-fab-action>
      </q-fab>
    </q-drawer>

    <!-- Desktop Right-Edge Quick Tab -->
    <div v-if="!rightDrawerOpen && $q.screen.gt.xs" class="right-edge-tab">
      <q-btn
        dense
        unelevated
        color="secondary"
        icon="mdi-dock-right"
        class="right-edge-tab__btn"
        @click="toggleRightDrawer"
      >
        <q-tooltip>{{ $t('nav.toggleRightDrawer') }} (Ctrl+B)</q-tooltip>
      </q-btn>
    </div>

    <q-page-container>
      <q-banner
        v-if="showMigrationNotice"
        dense
        class="bg-secondary text-primary q-ma-sm rounded-borders"
        style="border: 1px solid var(--pip-border)"
      >
        <template #avatar>
          <q-icon name="mdi-alert-outline" color="warning" />
        </template>
        <span class="text-caption">
          Este repositório será tornado <b>privado na próxima semana</b>. Se você usa o app,
          <b>exporte seu personagem</b> (Configurações → Exportar Dados) e continue jogando no
          <a
            href="https://caiotome.github.io/pip-boy/"
            target="_blank"
            rel="noopener"
            class="text-primary text-bold"
          >Pip-Boy Online</a>.
        </span>
        <template #action>
          <q-btn flat dense size="sm" icon="close" @click="showMigrationNotice = false" />
        </template>
      </q-banner>
      <router-view v-slot="{ Component }">
        <keep-alive>
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </q-page-container>

    <!-- Diegetic Pip-Boy Telemetry Footer (Desktop) + 5-Tab Bottom Nav (Mobile) -->
    <q-footer class="pip-footer text-primary">
      <div class="pip-telemetry-bar pip-mono row items-center justify-between no-wrap q-px-sm">
        <div class="row items-center q-gutter-x-sm no-wrap pip-telemetry-items">
          <span class="pip-telemetry-chip">
            {{ $t('nav.telemetry.hp') }} <b>{{ telemetryHp }}</b>
            <span v-if="config.data.radiationTrack && telemetryRadBlocks > 0" class="pip-rad-badge q-ml-xs">
              {{ $t('nav.telemetry.rad') }} {{ telemetryRadBlocks }}X
            </span>
          </span>
          <span class="pip-telemetry-chip">
            {{ $t('nav.telemetry.spirit') }} <b>{{ telemetrySpirit }}</b>
          </span>
          <span class="pip-telemetry-chip">
            {{ $t('nav.telemetry.supply') }} <b>{{ telemetrySupply }}</b>
          </span>
          <span class="pip-telemetry-chip">
            {{ $t('nav.telemetry.momentum') }} <b>{{ telemetryMomentum }}</b>
          </span>
          <span v-if="config.data.wealthTrack" class="pip-telemetry-chip">
            {{ $t('nav.telemetry.caps') }} <b>{{ telemetryCaps }}</b>
          </span>
        </div>

        <q-btn
          v-if="$q.screen.gt.xs"
          flat
          dense
          no-caps
          size="sm"
          color="primary"
          icon="mdi-dice-6"
          :label="$t('nav.telemetry.roller')"
          class="pip-mono pip-roller-chip"
          @click="showRoller = !showRoller"
        />
      </div>

      <div v-if="$q.screen.lt.sm" class="pip-mobile-tabs row items-center justify-around no-wrap">
        <router-link
          v-for="tab in pipMainTabs"
          :key="tab.id"
          :to="tab.to"
          class="pip-mobile-tab pip-mono col text-center"
          :class="{ 'pip-mobile-tab--active': activePipTab === tab.id }"
        >
          {{ $t(tab.labelKey) }}
        </router-link>
      </div>
    </q-footer>

    <q-dialog v-model="showDataLoad" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
      <q-card>
        <q-card-section class="text-center text-bold bg-secondary"> {{ $t('nav.loadCharDbTitle') }} </q-card-section>

        <q-card-section class="text-subtitle">
          {{ $t('nav.loadCharDbWarn') }}
        </q-card-section>

        <q-card-section>
          <q-file
            v-model="fileToLoad"
            outlined
            :label="$t('common.selectFile')"
            accept=".json"
          />
        </q-card-section>

        <q-card-actions align="center">
          <q-btn :label="$t('common.loadLower')" color="primary" :disable="!fileToLoad" @click="loadData" flat />
          <q-btn :label="$t('common.closeLower')" color="warning" @click="showDataLoad = false" flat />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="showAssetLoad" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
      <q-card>
        <q-card-section class="text-center text-bold bg-secondary"> {{ $t('nav.loadCustomAssets') }} </q-card-section>

        <q-card-section class="text-subtitle text-center">
          <q-avatar icon="warning" size="xl" color="warning" />
          <div class="text-justify">
            {{ $t('nav.loadCustomAssetsWarn') }}
          </div>
        </q-card-section>

        <q-card-section>
          <q-file
            v-model="assetsToLoad"
            outlined
            :label="$t('common.selectFile')"
            accept=".json"
          />
        </q-card-section>

        <q-card-actions align="center">
          <q-btn :label="$t('common.loadLower')" color="primary" :disable="!assetsToLoad" @click="loadAssetData" flat />
          <q-btn :label="$t('common.closeLower')" color="warning" @click="showAssetLoad = false" flat />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="showOracleLoad" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
      <q-card>
        <q-card-section class="text-center text-bold bg-secondary"> {{ $t('nav.loadCustomOracles') }} </q-card-section>

        <q-card-section class="text-subtitle text-center">
          <q-avatar icon="warning" size="xl" color="warning" />
          <div class="text-justify">
            {{ $t('nav.loadCustomOraclesWarn') }}
          </div>
        </q-card-section>

        <q-card-section>
          <q-file
            v-model="oraclesToLoad"
            outlined
            :label="$t('common.selectFile')"
            accept=".json"
          />
        </q-card-section>

        <q-card-actions align="center">
          <q-btn :label="$t('common.loadLower')" color="primary" :disable="!oraclesToLoad" @click="loadOracleData" flat />
          <q-btn :label="$t('common.closeLower')" color="warning" @click="showOracleLoad = false" flat />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog v-model="showAbout" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
      <q-card class="card-bg">
        <q-card-section class="row bg-secondary text-h5 justify-between">
          <div class="col-grow sf-header">{{ $t('nav.about') }}</div>
          <q-btn class="col-shrink" flat dense icon="close" @click="showAbout = false" />
        </q-card-section>

        <q-card-section class="about-text text-justify">
          <div class="q-my-sm">
            <b>Pip-Boy 3000 Mk IV</b> — Fallout 4 Companion App (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>).
          </div>

          <div class="q-my-sm">
            {{ $t('nav.aboutCopyrightSf') }}
            <a href="https://www.ironswornrpg.com" target="_blank" rel="noopener noreferrer">Shawn Tomkin</a>
          </div>

          <div class="q-my-sm">
            {{ $t('nav.aboutCopyrightSg') }}
            <a href="https://twitter.com/tiberianpun">Nick Boughton</a>
          </div>

          <div class="q-my-sm">
            {{ $t('nav.aboutPlanetTokens') }} <a href="https://joshmeehanart.com/">Joshua Meehan</a>.
          </div>

          <div class="q-my-sm">
            {{ $t('nav.aboutThanksPrefix') }}
            <a href="https://twitter.com/r_sek">rsek</a> {{ $t('nav.aboutThanksMid') }}
            <a href="https://github.com/rsek/dataforged">{{ $t('nav.aboutThanksRepo') }}</a>
            {{ $t('nav.aboutThanksSuffix') }}
          </div>

          <div class="q-my-sm">
            {{ $t('nav.aboutIconsPrefix') }} <a href="https://game-icons.net/">game-icons.net</a>
            {{ $t('nav.aboutIconsBy') }}
            <a href="https://lorcblog.blogspot.com/">Lorc</a> {{ $t('nav.aboutAnd') }}
            <a href="https://delapouite.com/">Delapouite</a>
          </div>

          <div class="q-my-sm">
            {{ $t('nav.aboutAdaptationPrefix') }}
            <a href="https://github.com/CaioTome/starforged" target="_blank" rel="noopener noreferrer">Caio Tome</a>.
          </div>

          <div class="q-my-sm">
            {{ $t('nav.aboutOriginalRepoPrefix') }}
            <a href="https://github.com/nboughton/stargazer" target="_blank" rel="noopener noreferrer">{{
              $t('nav.aboutOriginalRepoLink')
            }}</a
            >.
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>

    <q-dialog v-model="showCampaignDelete" :maximized="$q.screen.lt.sm || $q.platform.is.mobile">
      <q-card>
        <q-card-section class="text-center text-bold bg-secondary"> {{ $t('nav.deleteCampaignTitle') }} </q-card-section>
        <q-card-section class="text-h6 text-center"> {{ $t('common.warning') }}</q-card-section>
        <q-card-section class="text-subtitle">
          <p>{{ $t('nav.deleteCampaignWarn') }}</p>
          <q-card-section class="text-h6 text-center">
            {{ $t('nav.deleteCampaignPrompt', { name: campaignToDeleteName }) }}
          </q-card-section>
        </q-card-section>

        <q-card-actions align="center">
          <q-btn
            color="warning"
            :label="$t('common.deleteUpper')"
            @click="
              removeCampaign(campaignToDelete).then(() => {
                showCampaignDelete = false;
              })
            "
          />
          <q-btn color="primary" :label="$t('common.doNotDelete')" @click="showCampaignDelete = false" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <roller v-model="showRoller" :btnSize="btnSize" />
    <quick-search-modal v-model="showQuickSearch" />
  </q-layout>
</template>

<script lang="ts">
import { ref, defineComponent, computed, nextTick, onMounted, onUnmounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

import { ERegion, IThemeConfig } from 'src/components/models';
import { defaultTheme, THEME_PRESETS } from 'src/lib/theme';
import { defaultRegions } from 'src/lib/config';
import { NewFaction } from 'src/lib/campaign';
import { getAbstractWealthValue, getEffectiveContaminationBlocks } from 'src/lib/wasteforgedHelpers';
import {
  activeRightSection,
  isSaving,
  openRightDrawer,
  rightDrawerOpen,
  rightSectionTrigger,
  RightDrawerSection,
  showRoller,
} from 'src/lib/ui';
import { enumOptions } from 'src/i18n';
import { useCampaign } from 'src/store/campaign';
import { useConfig } from 'src/store/config';
import { useAssets } from 'src/store/assets';
import { useQuasar, scroll } from 'quasar';

import Oracles from 'src/components/Oracles/Oracles.vue';
import Moves from 'src/components/Moves/Moves.vue';
import Roller from 'src/components/Widgets/Roller.vue';
import Journal from 'src/components/Journal/Journal.vue';
import ReferenceDictionary from 'src/components/Reference/ReferenceDictionary.vue';
import QuickSearchModal from 'src/components/Widgets/QuickSearchModal.vue';
import PipIcon from 'src/components/Widgets/PipIcon.vue';
import { useOracles } from 'src/store/oracles';

type PipTabId = 'stat' | 'inv' | 'data' | 'map' | 'radio';

export default defineComponent({
  components: { Oracles, Moves, Roller, Journal, ReferenceDictionary, QuickSearchModal, PipIcon },
  setup() {
    const leftDrawerOpen = ref(false);
    const oraclesOpen = ref(false);
    const movesOpen = ref(false);
    const referenceOpen = ref(false);

    const campaign = useCampaign();
    const config = useConfig();
    const $q = useQuasar();
    const route = useRoute();

    const currentPath = computed(() => route.path || '/');
    const pipMainTabs: Array<{ id: PipTabId; to: string; labelKey: string }> = [
      { id: 'stat', to: '/', labelKey: 'nav.pipTabs.stat' },
      { id: 'inv', to: '/assets', labelKey: 'nav.pipTabs.inv' },
      { id: 'data', to: '/challenges', labelKey: 'nav.pipTabs.data' },
      { id: 'map', to: '/sector', labelKey: 'nav.pipTabs.map' },
      { id: 'radio', to: '/radio', labelKey: 'nav.pipTabs.radio' },
    ];

    const dataSubTabs = computed(() => {
      const items = [
        { to: '/challenges', labelKey: 'nav.subTabs.quests' },
        { to: '/combat', labelKey: 'nav.subTabs.combat' },
        { to: '/campaign', labelKey: 'nav.subTabs.factions' },
      ];
      if (config.data.journalTab) {
        items.push({ to: '/journal', labelKey: 'nav.subTabs.journal' });
      }
      return items;
    });

    const activePipTab = computed<PipTabId>(() => {
      const p = currentPath.value;
      if (p.startsWith('/assets')) return 'inv';
      if (p.startsWith('/challenges') || p.startsWith('/combat') || p.startsWith('/campaign') || p.startsWith('/journal')) {
        return 'data';
      }
      if (p.startsWith('/sector')) return 'map';
      if (p.startsWith('/radio')) return 'radio';
      return 'stat';
    });

    const telemetryHp = computed(() => {
      const h = campaign.data.character?.tracks?.health;
      if (!h) return '5/5';
      return `${h.value}/${h.max}`;
    });
    const telemetryRadBlocks = computed(() => {
      if (!campaign.data.character) return 0;
      return getEffectiveContaminationBlocks(campaign.data.character);
    });
    const telemetrySpirit = computed(() => {
      const s = campaign.data.character?.tracks?.spirit;
      if (!s) return '5/5';
      return `${s.value}/${s.max}`;
    });
    const telemetrySupply = computed(() => {
      const s = campaign.data.character?.tracks?.supply;
      if (!s) return '5/5';
      return `${s.value}/${s.max}`;
    });
    const telemetryMomentum = computed(() => {
      const m = campaign.data.character?.tracks?.momentum?.value ?? 2;
      return m >= 0 ? `+${m}` : String(m);
    });
    const telemetryCaps = computed((): number => {
      const ch = campaign.data.character;
      if (!ch) return 0;
      if (ch.scrapLedger && ch.scrapLedger.detailedMode !== false) {
        return ch.scrapLedger.entries.reduce(
          (sum, e) => sum + Math.max(0, (Number(e.value) || 0) - (Number(e.spent) || 0)),
          0
        );
      }
      return getAbstractWealthValue(ch.wealth);
    });

    const addCampaign = () => campaign.new();
    const removeCampaign = (id: string) => campaign.delete(id);
    const campaignToDelete = ref('');
    const campaignToDeleteName = ref('');
    const showCampaignDelete = ref(false);

    const fileToLoad = ref<File | null>(null);
    const showDataLoad = ref(false);
    const loadData = () => {
      if (!fileToLoad.value) return;
      campaign.loadData(fileToLoad.value);
      showDataLoad.value = false;
    };

    const customAssets = useAssets();
    const assetsToLoad = ref<File | null>(null);
    const showAssetLoad = ref(false);
    const loadAssetData = () => {
      if (!assetsToLoad.value) return;
      customAssets.loadData(assetsToLoad.value);
      showAssetLoad.value = false;
    };

    const customOracles = useOracles();
    const oraclesToLoad = ref<File | null>(null);
    const showOracleLoad = ref(false);
    const loadOracleData = () => {
      if (!oraclesToLoad.value) return;
      customOracles.loadData(oraclesToLoad.value);
      showOracleLoad.value = false;
    };

    const width = computed((): number => {
      return !$q.platform.is.ipad && ($q.screen.lt.sm || $q.platform.is.mobile)
        ? Math.floor($q.screen.width * 0.9)
        : Math.floor($q.screen.width * 0.4);
    });
    const btnSize = computed((): string => {
      return $q.screen.lt.sm ? 'sm' : 'md';
    });

    const showQuickSearch = ref(false);
    const showAbout = ref(false);

    const jumpToRightSection = (section: RightDrawerSection) => {
      openRightDrawer(section);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        Boolean(target) &&
        (target?.tagName === 'INPUT' ||
          target?.tagName === 'TEXTAREA' ||
          target?.tagName === 'SELECT' ||
          target?.isContentEditable);

      const lower = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && lower === 'k') {
        e.preventDefault();
        showQuickSearch.value = !showQuickSearch.value;
        return;
      }

      if (isEditing) return;

      if ((e.ctrlKey || e.metaKey) && lower === 'b') {
        e.preventDefault();
        rightDrawerOpen.value = !rightDrawerOpen.value;
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (lower === 'o') {
          e.preventDefault();
          jumpToRightSection('oracles');
        } else if (lower === 'm') {
          e.preventDefault();
          jumpToRightSection('moves');
        } else if (lower === 'r') {
          e.preventDefault();
          jumpToRightSection('reference');
        } else if (lower === 'j') {
          e.preventDefault();
          jumpToRightSection('journal');
        }
      }
    };

    onMounted(() => {
      window.addEventListener('keydown', onKeyDown);
    });
    onUnmounted(() => {
      window.removeEventListener('keydown', onKeyDown);
    });
    const crt = computed((): boolean => {
      const sectorName = campaign.data.sectors[config.data.sector]?.name || '';
      return Boolean(config.data.crtMode) || /bebop|vault|pip/i.test(sectorName);
    });

    const sortedCampaignIndex = computed(() =>
      [...config.data.index].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    );

    const { t } = useI18n();
    const formatCampaignIndexName = (name?: string): string => {
      if (!name) return t('nav.unnamedCampaign');
      const prefix = t('campaign.defaults.newCampaignPrefix');
      return name.replace(/^(New Campaign|Nova Campanha)(?=\s*-\s*)/, prefix);
    };

    const { getScrollTarget, setVerticalScrollPosition } = scroll;
    const scrollTo = (id: string) => {
      const el = document.getElementById(id);
      if (el !== null) {
        const target = getScrollTarget(el);
        const offset = el.offsetTop;
        const duration = 200;
        setVerticalScrollPosition(target, offset, duration);
      }
    };

    watch(rightSectionTrigger, () => {
      const sec = activeRightSection.value;
      if (sec === 'oracles') oraclesOpen.value = true;
      if (sec === 'moves') movesOpen.value = true;
      if (sec === 'reference') referenceOpen.value = true;
      void nextTick(() => {
        setTimeout(() => scrollTo(sec), 80);
      });
    });

    const themePresetOptions = computed(() => [
      { label: t('nav.themePresets.pipBoyGreen'), value: 'pipBoyGreen' },
      { label: t('nav.themePresets.mojaveAmber'), value: 'mojaveAmber' },
      { label: t('nav.themePresets.vaultTecBlue'), value: 'vaultTecBlue' },
      { label: t('nav.themePresets.instituteWhite'), value: 'instituteWhite' },
      { label: t('nav.themePresets.brotherhoodSteel'), value: 'brotherhoodSteel' },
      { label: t('nav.themePresets.railroad'), value: 'railroad' },
      { label: t('nav.themePresets.minutemen'), value: 'minutemen' },
      { label: t('nav.themePresets.custom'), value: 'custom' },
    ]);

    const themeColorFields: Array<{ key: keyof Omit<IThemeConfig, 'preset' | 'hazard'>; labelKey: string }> = [
      { key: 'primary', labelKey: 'nav.themePrimary' },
      { key: 'secondary', labelKey: 'nav.themeSecondary' },
      { key: 'dark', labelKey: 'nav.themeDark' },
      { key: 'card', labelKey: 'nav.themeCard' },
      { key: 'text', labelKey: 'nav.themeText' },
    ];

    const selectThemePreset = (presetKey: string) => {
      const preset = THEME_PRESETS[presetKey];
      if (preset) {
        config.data.theme = { preset: presetKey, ...preset };
      }
    };

    const updateThemeColor = (key: keyof Omit<IThemeConfig, 'preset' | 'hazard'>, value: string) => {
      if (!config.data.theme) config.data.theme = defaultTheme();
      config.data.theme[key] = value;
      config.data.theme.preset = 'custom';
    };

    const restoreDefaultTheme = () => {
      config.data.theme = defaultTheme();
    };

    const newRegionName = ref('');
    const newRegionBase = ref<ERegion>(ERegion.Terminus);
    const baseRegionOptions = computed(() => enumOptions(Object.values(ERegion), 'enums.region'));

    const addRegion = () => {
      const name = newRegionName.value.trim();
      if (!name) return;
      if (!config.data.regions) config.data.regions = [];
      config.data.regions.push({
        id: `custom-${Date.now()}`,
        name,
        baseRegion: newRegionBase.value,
        locked: false,
      });
      newRegionName.value = '';
    };

    const removeRegion = (index: number) => {
      if (!config.data.regions) return;
      const target = config.data.regions[index];
      if (!target || target.locked) return;
      config.data.regions.splice(index, 1);
    };

    const showMigrationNotice = ref(true);

    const commonwealthArmed = ref(false);
    let commonwealthTimer: ReturnType<typeof setTimeout> | null = null;

    const applyCommonwealthPreset = () => {
      if (!config.data.regions || config.data.regions.length === 0) {
        config.data.regions = defaultRegions();
      }
      const regionNames: Record<ERegion, string> = {
        [ERegion.Terminus]: t('nav.commonwealthRegions.terminus'),
        [ERegion.Outlands]: t('nav.commonwealthRegions.outlands'),
        [ERegion.Expanse]: t('nav.commonwealthRegions.expanse'),
      };
      for (const reg of config.data.regions) {
        if (regionNames[reg.baseRegion]) {
          reg.name = regionNames[reg.baseRegion];
        }
      }

      const presetFactions: Array<{ name: string; projects: string; colour: string }> = [
        {
          name: t('nav.commonwealthFactions.bos.name'),
          projects: t('nav.commonwealthFactions.bos.project'),
          colour: 'amber',
        },
        {
          name: t('nav.commonwealthFactions.railroad.name'),
          projects: t('nav.commonwealthFactions.railroad.project'),
          colour: 'red',
        },
        {
          name: t('nav.commonwealthFactions.institute.name'),
          projects: t('nav.commonwealthFactions.institute.project'),
          colour: 'blue',
        },
        {
          name: t('nav.commonwealthFactions.minutemen.name'),
          projects: t('nav.commonwealthFactions.minutemen.project'),
          colour: 'light-blue',
        },
        {
          name: t('nav.commonwealthFactions.raiders.name'),
          projects: t('nav.commonwealthFactions.raiders.project'),
          colour: 'deep-orange',
        },
      ];

      if (
        campaign.data.factions.length === 1 &&
        !campaign.data.factions[0].name.trim() &&
        !campaign.data.factions[0].projects.trim()
      ) {
        campaign.data.factions = [];
      }

      for (const pf of presetFactions) {
        const existing = campaign.data.factions.find(
          (f) => f.name.trim().toLowerCase() === pf.name.trim().toLowerCase()
        );
        if (existing) {
          existing.projects = pf.projects;
        } else {
          const nf = NewFaction();
          nf.name = pf.name;
          nf.projects = pf.projects;
          nf.colour = pf.colour;
          campaign.data.factions.push(nf);
        }
      }

      $q.notify({
        message: t('nav.commonwealthLoaded'),
        color: 'primary',
        position: 'top',
        timeout: 3000,
      });
    };

    const handleCommonwealthClick = () => {
      if (!commonwealthArmed.value) {
        commonwealthArmed.value = true;
        if (commonwealthTimer) clearTimeout(commonwealthTimer);
        commonwealthTimer = setTimeout(() => {
          commonwealthArmed.value = false;
        }, 5000);
        return;
      }
      commonwealthArmed.value = false;
      if (commonwealthTimer) clearTimeout(commonwealthTimer);

      $q.dialog({
        title: t('nav.loadCommonwealth'),
        message: t('nav.commonwealthDialogMsg'),
        cancel: true,
        persistent: true,
      }).onOk(() => {
        applyCommonwealthPreset();
      });
    };

    return {
      leftDrawerOpen,
      toggleLeftDrawer() {
        leftDrawerOpen.value = !leftDrawerOpen.value;
      },

      rightDrawerOpen,
      activeRightSection,
      oraclesOpen,
      movesOpen,
      referenceOpen,
      jumpToRightSection,
      toggleRightDrawer() {
        rightDrawerOpen.value = !rightDrawerOpen.value;
      },
      width,

      campaign,
      config,
      customAssets,
      customOracles,

      currentPath,
      pipMainTabs,
      dataSubTabs,
      activePipTab,
      telemetryHp,
      telemetryRadBlocks,
      telemetrySpirit,
      telemetrySupply,
      telemetryMomentum,
      telemetryCaps,

      addCampaign,
      removeCampaign,
      showCampaignDelete,
      campaignToDelete,
      campaignToDeleteName,

      showDataLoad,
      fileToLoad,
      loadData,

      showAssetLoad,
      assetsToLoad,
      loadAssetData,

      showOracleLoad,
      oraclesToLoad,
      loadOracleData,

      showRoller,
      isSaving,
      showQuickSearch,
      showAbout,
      btnSize,
      crt,
      sortedCampaignIndex,
      scrollTo,
      formatCampaignIndexName,
      themePresetOptions,
      themeColorFields,
      selectThemePreset,
      updateThemeColor,
      restoreDefaultTheme,
      newRegionName,
      newRegionBase,
      baseRegionOptions,
      addRegion,
      removeRegion,
      commonwealthArmed,
      handleCommonwealthClick,
      showMigrationNotice,
    };
  },
});
</script>

<style lang="sass">
#rightDrawer
  padding-bottom: 80px

.about-text a
  color: var(--pip-phosphor)

.about-text a:visited
  color: var(--pip-phosphor)

.journal-to-top
  position: fixed
  bottom: 44px
  right: 10px

.pip-header
  background: var(--pip-bg-deep) !important
  border-bottom: 2px solid var(--pip-phosphor)
  box-shadow: 0 2px 12px var(--pip-glow-soft)

.pip-toolbar
  min-height: 44px

.pip-brand-title
  color: var(--pip-phosphor)
  text-shadow: 0 0 8px var(--pip-glow)
  letter-spacing: 0.1em

.pip-brand-model
  font-size: 0.72rem
  color: var(--pip-phosphor-mid)
  border: 1px solid var(--pip-border)
  padding: 1px 6px
  letter-spacing: 0.08em

.pip-main-tabs
  gap: 8px
  padding: 0 12px
  border-top: 1px solid var(--pip-border)
  background: var(--pip-bg-deep)

.pip-main-tab
  text-decoration: none
  color: var(--pip-phosphor-mid)
  padding: 5px 18px 4px
  font-size: 0.98rem
  letter-spacing: 0.12em
  border-top: 2px solid transparent
  border-left: 1px solid transparent
  border-right: 1px solid transparent
  transition: color 0.15s ease, background-color 0.15s ease
  &:hover
    color: var(--pip-phosphor)
    background: var(--pip-glow-soft)

.pip-main-tab--active
  color: var(--pip-phosphor)
  background: var(--pip-glow-soft)
  border-top-color: var(--pip-phosphor)
  border-left-color: var(--pip-border)
  border-right-color: var(--pip-border)
  text-shadow: 0 0 8px var(--pip-glow)

.pip-sub-tabs
  padding: 4px 8px
  border-top: 1px solid var(--pip-border)
  background: var(--pip-bg-surface)

.pip-sub-tab
  text-decoration: none
  color: var(--pip-phosphor-mid)
  font-size: 0.78rem
  padding: 2px 10px
  letter-spacing: 0.08em
  border: 1px solid transparent
  &:hover
    color: var(--pip-phosphor)

.pip-sub-tab--active
  color: var(--pip-phosphor)
  border-color: var(--pip-phosphor)
  background: var(--pip-glow-soft)
  text-shadow: 0 0 6px var(--pip-glow)

.pip-footer
  background: var(--pip-bg-deep) !important
  border-top: 2px solid var(--pip-phosphor)
  padding-bottom: env(safe-area-inset-bottom)

.pip-telemetry-bar
  min-height: 30px
  font-size: 0.78rem
  letter-spacing: 0.04em
  overflow-x: auto

.pip-telemetry-items
  white-space: nowrap

.pip-telemetry-chip
  color: var(--pip-phosphor-mid)
  padding: 1px 6px
  border-left: 1px solid var(--pip-border)
  &:first-child
    border-left: none
  b
    color: var(--pip-phosphor)

.pip-rad-badge
  color: var(--pip-rad)
  font-weight: 700
  border: 1px solid var(--pip-rad)
  padding: 0 4px
  font-size: 0.7rem

.pip-roller-chip
  border: 1px solid var(--pip-border)
  padding: 0 8px

.pip-mobile-tabs
  border-top: 1px solid var(--pip-border)
  background: var(--pip-bg-surface)

.pip-mobile-tab
  text-decoration: none
  color: var(--pip-phosphor-mid)
  padding: 7px 2px
  font-size: 0.82rem
  letter-spacing: 0.08em
  border-top: 2px solid transparent

.pip-mobile-tab--active
  color: var(--pip-phosphor)
  border-top-color: var(--pip-phosphor)
  background: var(--pip-glow-soft)
  text-shadow: 0 0 6px var(--pip-glow)

.right-drawer-nav
  position: sticky
  top: 0
  z-index: 10
  background: var(--pip-bg-deep) !important
  border-bottom: 1px solid var(--pip-border)

.right-edge-tab
  position: fixed
  right: 0
  top: 50%
  transform: translateY(-50%)
  z-index: 1000

.right-edge-tab__btn
  border-radius: 2px 0 0 2px
  border: 1px solid var(--pip-border)
  border-right: none
  opacity: 0.85
  &:hover
    opacity: 1
</style>
