import { ISGAsset } from 'src/components/models';
import { mdToHtml } from 'src/lib/util';
import rawWasteforgedAssets from './wasteforged-assets.json';

function convertRawWasteforgedAssets(): ISGAsset[] {
  const list = rawWasteforgedAssets as ISGAsset[];
  return list.map((asset) => ({
    ...asset,
    sourceTitle: asset.sourceTitle || 'Wasteforged',
    recommended: asset.recommended ?? true,
    subtitle: asset.subtitle ? mdToHtml(asset.subtitle) : undefined,
    items: asset.items.map((item) => ({
      ...item,
      text: mdToHtml(item.text),
    })),
    ...(asset.id === 'wasteforged-support-vehicle-power-armor' ? { powered: true } : {}),
  }));
}

export const WASTEFORGED_ASSETS: ISGAsset[] = convertRawWasteforgedAssets();

/**
 * Curadoria oficial de Starforged & Sundered Isles recomendados para pós-apocalipse
 * conforme docs/02-ativos/01-ativos-originais-selecionados.md
 */
export const RECOMMENDED_ASSET_DF_IDS: ReadonlySet<string> = new Set([
  // Command Vehicle
  'Starforged/Assets/Command_Vehicle/Starship',

  // Modules
  'Starforged/Assets/Module/Engine_Upgrade',
  'Starforged/Assets/Module/Expanded_Hold',
  'Starforged/Assets/Module/Heavy_Cannons',
  'Starforged/Assets/Module/Medbay',
  'Starforged/Assets/Module/Missile_Array',
  'Starforged/Assets/Module/Reinforced_Hull',
  'Starforged/Assets/Module/Research_Lab',
  'Starforged/Assets/Module/Sensor_Array',
  'Starforged/Assets/Module/Stealth_Tech',
  'Starforged/Assets/Module/Vehicle_Bay',
  'Starforged/Assets/Module/Workshop',
  'Starforged/Assets/Module/Improved_Armory',
  'Starforged/Assets/Module/Improved_Galley',

  // Support Vehicles
  'Starforged/Assets/Support_Vehicle/Exosuit',
  'Starforged/Assets/Support_Vehicle/Rover',
  'Starforged/Assets/Support_Vehicle/Hoverbike',
  'Starforged/Assets/Support_Vehicle/Skiff',

  // Paths — Combate & Tática
  'Starforged/Assets/Path/Archer',
  'Starforged/Assets/Path/Armored',
  'Starforged/Assets/Path/Blademaster',
  'Starforged/Assets/Path/Brawler',
  'Starforged/Assets/Path/Demolitionist',
  'Starforged/Assets/Path/Gunner',
  'Starforged/Assets/Path/Gunslinger',
  'Starforged/Assets/Path/Slayer',
  'Starforged/Assets/Path/Sniper',
  'Starforged/Assets/Path/Weapon_Master',
  'Starforged/Assets/Path/Cutthroat',

  // Paths — Sobrevivência, Técnica & Exploração
  'Starforged/Assets/Path/Ace',
  'Starforged/Assets/Path/Bounty_Hunter',
  'Starforged/Assets/Path/Courier',
  'Starforged/Assets/Path/Explorer',
  'Starforged/Assets/Path/Gearhead',
  'Starforged/Assets/Path/Healer',
  'Starforged/Assets/Path/Infiltrator',
  'Starforged/Assets/Path/Lore_Hunter',
  'Starforged/Assets/Path/Naturalist',
  'Starforged/Assets/Path/Scavenger',
  'Starforged/Assets/Path/Shade',
  'Starforged/Assets/Path/Sleuth',
  'Starforged/Assets/Path/Tech',
  'Starforged/Assets/Path/Overlander',

  // Paths — Social, Liderança & Histórico
  'Starforged/Assets/Path/Devotant',
  'Starforged/Assets/Path/Diplomat',
  'Starforged/Assets/Path/Fugitive',
  'Starforged/Assets/Path/Haunted',
  'Starforged/Assets/Path/Leader',
  'Starforged/Assets/Path/Loyalist',
  'Starforged/Assets/Path/Mercenary',
  'Starforged/Assets/Path/Outcast',
  'Starforged/Assets/Path/Scoundrel',
  'Starforged/Assets/Path/Trader',
  'Starforged/Assets/Path/Vestige',
  'Starforged/Assets/Path/Veteran',
  'Starforged/Assets/Path/Construct',
  'Starforged/Assets/Path/Jinx',

  // Companions
  'Starforged/Assets/Companion/Combat_Bot',
  'Starforged/Assets/Companion/Protocol_Bot',
  'Starforged/Assets/Companion/Survey_Bot',
  'Starforged/Assets/Companion/Utility_Bot',
  'Starforged/Assets/Companion/Sidekick',

  // Deeds
  'Starforged/Assets/Deed/Bonded',
  'Starforged/Assets/Deed/Homesteader',
  'Starforged/Assets/Deed/Marked',
  'Starforged/Assets/Deed/Oathbreaker',
  'Starforged/Assets/Deed/Survivor',
  'Starforged/Assets/Deed/Vanguard',
  'Starforged/Assets/Deed/Cohort',
]);

export function isWasteforgedNativeAsset(asset: ISGAsset): boolean {
  return Boolean(asset.id && asset.id.startsWith('wasteforged-'));
}

export function isRecommendedAsset(asset: ISGAsset): boolean {
  if (asset.recommended === true) return true;
  if (isWasteforgedNativeAsset(asset)) return true;
  if (asset.dfId && RECOMMENDED_ASSET_DF_IDS.has(asset.dfId)) return true;
  if (asset.id && !isWasteforgedNativeAsset(asset)) return true; // ativos customizados do usuário sempre visíveis
  return false;
}
