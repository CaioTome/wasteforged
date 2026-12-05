<template>
  <q-layout view="hHh lpR fFf" :class="{ crt: crt }">
    <q-header elevated class="bg-secondary text-white" height-hint="98">
      <q-toolbar :class="{ crt: crt }">
        <q-btn dense flat icon="menu" @click="toggleLeftDrawer" />

        <q-toolbar-title class="sf-header text-h6" :class="{ ellipsis: $q.screen.lt.sm }">
          WASTEFORGED <span class="title-pipe">|</span> CRÔNICAS DO ERMO
        </q-toolbar-title>

        <q-btn v-if="config.data.saving" icon="save" flat dense disable />
        <q-btn icon="search" flat dense @click="showQuickSearch = true">
          <q-tooltip>{{ $t('quickSearch.tooltip') }}</q-tooltip>
        </q-btn>
        <q-btn icon="mdi-dice-6" flat dense @click="showRoller = !showRoller">
          <q-tooltip>{{ $t('nav.toggleRoller') }}</q-tooltip>
        </q-btn>

        <q-toggle v-if="$q.screen.gt.xs" icon="delete" v-model="config.data.edit">
          <q-tooltip>{{ $t('nav.toggleDelete') }}</q-tooltip>
        </q-toggle>

        <q-btn
          v-if="livingTruths.nightPredatorsActive"
          dense
          flat
          no-caps
          size="sm"
          :icon="campaign.data.nightTime ? 'mdi-weather-night' : 'mdi-weather-sunny'"
          :color="campaign.data.nightTime ? 'deep-purple-3' : 'amber-4'"
          :label="campaign.data.nightTime ? 'Noite' : 'Dia'"
          @click="campaign.data.nightTime = !campaign.data.nightTime"
        >
          <q-tooltip>Indicador Dia / Noite (Verdade 2: Predadores da Escuridão)</q-tooltip>
        </q-btn>

        <template v-if="$q.screen.gt.xs">
          <q-btn dense flat icon="mdi-sitemap" @click="jumpToRightSection('structures')">
            <q-tooltip>{{ $t('nav.structuresHeader') }} (Alt+E)</q-tooltip>
          </q-btn>
          <q-btn dense flat icon="mdi-dice-multiple" @click="jumpToRightSection('oracles')">
            <q-tooltip>{{ $t('nav.oraclesHeader') }} (Alt+O)</q-tooltip>
          </q-btn>
          <q-btn dense flat icon="mdi-file-document-multiple" @click="jumpToRightSection('moves')">
            <q-tooltip>{{ $t('nav.movesHeader') }} (Alt+M)</q-tooltip>
          </q-btn>
          <q-btn dense flat icon="mdi-book-open-variant" @click="jumpToRightSection('reference')">
            <q-tooltip>{{ $t('nav.referenceHeader') }} (Alt+R)</q-tooltip>
          </q-btn>
        </template>

        <q-btn dense flat icon="edit_note" @click="toggleRightDrawer">
          <q-tooltip>{{ $t('nav.toggleRightDrawer') }} (Ctrl+B)</q-tooltip>
        </q-btn>
      </q-toolbar>

      <q-tabs v-if="$q.screen.gt.xs" align="center" dense :class="{ crt: crt }">
        <q-route-tab to="/campaign" :label="$t('nav.campaign')" />
        <q-route-tab v-if="config.data.journalTab" to="/journal" :label="$t('nav.journal')" />
        <q-route-tab to="/" :label="campaign.data.character.name" />
        <q-route-tab to="/assets" :label="$t('character.assets')" />
        <q-route-tab to="/challenges" :label="$t('nav.challenges')" />
        <q-route-tab to="/combat" :label="$t('nav.combat')" />
        <q-route-tab to="/sector" :label="$t('nav.sector')" />
      </q-tabs>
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
      <q-btn class="full-width" :label="$t('nav.newCampaign')" flat @click="addCampaign" icon-right="add" />
      <q-list>
        <q-item
          class="items-center"
          v-for="(item, index) in config.data.index.sort((a, b) => (a.name || '').localeCompare(b.name))"
          :key="index"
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
      :class="{ crt: crt }"
    >
      <!-- right drawer sticky quick switcher -->
      <div class="right-drawer-nav bg-secondary row items-center justify-around q-pa-xs q-gutter-xs">
        <q-btn
          dense
          flat
          no-caps
          size="sm"
          icon="mdi-sitemap"
          :label="$t('nav.structuresHeader')"
          :color="activeRightSection === 'structures' ? 'primary' : 'white'"
          @click="jumpToRightSection('structures')"
        />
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
        <q-expansion-item v-model="structuresOpen" class="col-12" id="structures">
          <template v-slot:header>
            <div class="text-h4 sf-header col-grow">{{ $t('nav.structuresHeader') }}</div>
          </template>
          <wasteforged-structures class="q-pl-sm q-pr-sm" />
        </q-expansion-item>
      </div>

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
        <q-fab-action color="primary" @click="jumpToRightSection('structures')" icon="mdi-sitemap">
          <q-tooltip>{{ $t('nav.structuresHeader') }}</q-tooltip>
        </q-fab-action>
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
      <router-view v-slot="{ Component }">
        <keep-alive>
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </q-page-container>

    <!-- Mobile Bottom Navigation (< 600px) -->
    <q-footer v-if="$q.screen.lt.sm" elevated class="bg-secondary text-white mobile-bottom-nav">
      <q-tabs dense no-caps align="justify" indicator-color="primary" active-color="primary" class="mobile-bottom-tabs">
        <q-route-tab to="/" icon="mdi-account" :label="$t('nav.mobileCharacter')" />
        <q-route-tab to="/assets" icon="mdi-cards" :label="$t('character.assets')" />
        <q-route-tab to="/challenges" icon="mdi-compass-outline" :label="$t('nav.challenges')" />
        <q-route-tab to="/combat" icon="mdi-sword-cross" :label="$t('nav.combat')" />
        <q-route-tab to="/sector" icon="mdi-hexagon-multiple-outline" :label="$t('nav.sector')" />
      </q-tabs>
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
            standout="bg-blue-grey text-white"
            :input-style="{ color: '#ECEFF4' }"
            :label="$t('common.selectFile')"
            accept=".json"
          />
        </q-card-section>

        <q-card-actions align="center">
          <q-btn :label="$t('common.loadLower')" color="primary" @click="loadData" flat />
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
            standout="bg-blue-grey text-white"
            :input-style="{ color: '#ECEFF4' }"
            :label="$t('common.selectFile')"
            accept=".json"
          />
        </q-card-section>

        <q-card-actions align="center">
          <q-btn :label="$t('common.loadLower')" color="primary" @click="loadAssetData" flat />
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
            standout="bg-blue-grey text-white"
            :input-style="{ color: '#ECEFF4' }"
            :label="$t('common.selectFile')"
            accept=".json"
          />
        </q-card-section>

        <q-card-actions align="center">
          <q-btn :label="$t('common.loadLower')" color="primary" @click="loadOracleData" flat />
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
            <b>Wasteforged — Crônicas do Ermo</b> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>).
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

import { ERegion, IThemeConfig } from 'src/components/models';
import { defaultTheme, THEME_PRESETS } from 'src/lib/theme';
import {
  activeRightSection,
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
import WasteforgedStructures from 'src/components/Oracles/WasteforgedStructures.vue';
import Moves from 'src/components/Moves/Moves.vue';
import Roller from 'src/components/Widgets/Roller.vue';
import Journal from 'src/components/Journal/Journal.vue';
import ReferenceDictionary from 'src/components/Reference/ReferenceDictionary.vue';
import QuickSearchModal from 'src/components/Widgets/QuickSearchModal.vue';
import { useOracles } from 'src/store/oracles';
import { evaluateLivingTruths } from 'src/lib/livingTruths';

export default defineComponent({
  components: { WasteforgedStructures, Oracles, Moves, Roller, Journal, ReferenceDictionary, QuickSearchModal },
  setup() {
    const leftDrawerOpen = ref(false);
    const structuresOpen = ref(true);
    const oraclesOpen = ref(false);
    const movesOpen = ref(false);
    const referenceOpen = ref(false);

    const campaign = useCampaign();
    const config = useConfig();
    const $q = useQuasar();

    const addCampaign = () => campaign.new();
    const removeCampaign = (id: string) => campaign.delete(id);
    const campaignToDelete = ref('');
    const campaignToDeleteName = ref('');
    const showCampaignDelete = ref(false);

    const fileToLoad = ref(null);
    const showDataLoad = ref(false);
    const loadData = () => {
      const f: File = fileToLoad.value as unknown as File;
      campaign.loadData(f);
      showDataLoad.value = false;
    };

    const customAssets = useAssets();
    const assetsToLoad = ref(null);
    const showAssetLoad = ref(false);
    const loadAssetData = () => {
      const f: File = assetsToLoad.value as unknown as File;
      customAssets.loadData(f);
      showAssetLoad.value = false;
    };

    const customOracles = useOracles();
    const oraclesToLoad = ref(null);
    const showOracleLoad = ref(false);
    const loadOracleData = () => {
      const f: File = oraclesToLoad.value as unknown as File;
      customOracles.loadData(f);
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
        if (lower === 'e') {
          e.preventDefault();
          jumpToRightSection('structures');
        } else if (lower === 'o') {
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

    const livingTruths = computed(() => evaluateLivingTruths(campaign.data));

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
      if (sec === 'structures') structuresOpen.value = true;
      if (sec === 'oracles') oraclesOpen.value = true;
      if (sec === 'moves') movesOpen.value = true;
      if (sec === 'reference') referenceOpen.value = true;
      void nextTick(() => {
        setTimeout(() => scrollTo(sec), 80);
      });
    });

    const themePresetOptions = computed(() => [
      { label: t('nav.themePresets.rustAmber'), value: 'rustAmber' },
      { label: t('nav.themePresets.pipPhosphor'), value: 'pipPhosphor' },
      { label: t('nav.themePresets.uvQuarantine'), value: 'uvQuarantine' },
      { label: t('nav.themePresets.chippedEarth'), value: 'chippedEarth' },
      { label: t('nav.themePresets.ashContrast'), value: 'ashContrast' },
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

    return {
      leftDrawerOpen,
      toggleLeftDrawer() {
        leftDrawerOpen.value = !leftDrawerOpen.value;
      },

      rightDrawerOpen,
      activeRightSection,
      structuresOpen,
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
      showQuickSearch,
      showAbout,
      btnSize,
      crt,
      livingTruths,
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
    };
  },
});
</script>

<style lang="sass">
#rightDrawer
  padding-bottom: 80px

.about-text a
  color: $primary

.about-text a:visited
    color: $primary

.journal-to-top
  position: fixed
  bottom: 10px
  right: 10px

.title-pipe
  margin: 0
  padding: 0
  margin-left: 10px
  margin-right: 10px
  text-shadow: 1px 1px 1px $dark
  color: darkgrey

.right-drawer-nav
  position: sticky
  top: 0
  z-index: 10
  border-bottom: 1px solid rgba(255, 255, 255, 0.14)

.right-edge-tab
  position: fixed
  right: 0
  top: 50%
  transform: translateY(-50%)
  z-index: 1000

.right-edge-tab__btn
  border-radius: 6px 0 0 6px
  opacity: 0.78
  &:hover
    opacity: 1

.mobile-bottom-nav
  padding-bottom: env(safe-area-inset-bottom)

.mobile-bottom-tabs .q-tab
  padding: 0 4px
  min-width: 0

.mobile-bottom-tabs .q-tab__label
  font-size: 0.65rem
  line-height: 1.1
</style>
