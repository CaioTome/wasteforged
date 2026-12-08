import { ISGAsset, ISGAssetInput, ISGAssetItem } from 'src/components/models';
import { IAsset } from 'dataforged';
import { v4 as uuid } from 'uuid';
import { translateKey } from 'src/i18n';
import { getCurrentStarforged } from './dataforged';
import { icon } from './icons';
import { mdToHtml } from './util';

export type AssetCategoryKey =
  | 'Command Vehicle'
  | 'Module'
  | 'Support Vehicle'
  | 'Path'
  | 'Companion'
  | 'Deed'
  | 'Other';

export type AssetSourceKey = 'all' | 'sf' | 'si' | 'custom';

export const ASSET_CATEGORIES: readonly AssetCategoryKey[] = [
  'Command Vehicle',
  'Module',
  'Support Vehicle',
  'Path',
  'Companion',
  'Deed',
  'Other',
];

const ASSET_TYPE_ID_TO_CATEGORY: Record<string, AssetCategoryKey> = {
  'Starforged/Assets/Command_Vehicle': 'Command Vehicle',
  'Starforged/Assets/Module': 'Module',
  'Starforged/Assets/Support_Vehicle': 'Support Vehicle',
  'Starforged/Assets/Path': 'Path',
  'Starforged/Assets/Companion': 'Companion',
  'Starforged/Assets/Deed': 'Deed',
};

const CATEGORY_FALLBACK_ICONS: Record<AssetCategoryKey, string> = {
  'Command Vehicle': 'mdi-truck',
  Module: 'mdi-cog-outline',
  'Support Vehicle': 'mdi-car-estate',
  Path: 'mdi-compass-rose',
  Companion: 'mdi-paw',
  Deed: 'mdi-medal',
  Other: 'mdi-card-bulleted-outline',
};

export const getAssetCategory = (asset: ISGAsset): AssetCategoryKey => {
  if (asset.assetTypeId && ASSET_TYPE_ID_TO_CATEGORY[asset.assetTypeId]) {
    return ASSET_TYPE_ID_TO_CATEGORY[asset.assetTypeId];
  }
  const normalized = (asset.type || '').trim().toLowerCase();
  const matched = ASSET_CATEGORIES.find((c) => c.toLowerCase() === normalized);
  return matched || 'Other';
};

export const getAssetSource = (asset: ISGAsset): Exclude<AssetSourceKey, 'all'> => {
  const src = (asset.sourceTitle || '').toLowerCase();
  if (src.includes('sundered isles')) return 'si';
  if (asset.dfId) return 'sf';
  return 'custom';
};

export const stripHtmlToPlain = (html?: string): string => {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<\/li>\s*<li[^>]*>/gi, '\n- ')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
    .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();
};

export const resolveAssetIcon = (asset: ISGAsset): string => {
  if (asset.customIcon) return asset.customIcon;

  // Canonical lookup from dfId (e.g. "Starforged/Assets/Support_Vehicle/Exosuit" -> "exosuit")
  if (asset.dfId) {
    const slug = asset.dfId.split('/').pop()?.replace(/_/g, ' ') || '';
    const byDfId = icon.asset(slug, false);
    if (byDfId && byDfId !== 'mdi-card-bulleted-outline') return byDfId;
  }

  if (asset.originalTitle) {
    const byOrig = icon.asset(asset.originalTitle, false);
    if (byOrig && byOrig !== 'mdi-card-bulleted-outline') return byOrig;
  }

  const byTitle = icon.asset(asset.title || '', !asset.dfId);
  if (byTitle && byTitle !== 'mdi-card-bulleted-outline') return byTitle;

  return CATEGORY_FALLBACK_ICONS[getAssetCategory(asset)] || 'mdi-card-bulleted-outline';
};

export const NewAsset = (category: AssetCategoryKey = 'Other'): ISGAsset => {
  const placeholder = (n: number) => translateKey('assets.itemPlaceholder', { n });
  return {
    id: uuid(),
    instanceId: uuid(),
    sourceTitle: 'Personalizado',
    title: translateKey('assets.customTitle'),
    type: category === 'Other' ? 'Custom' : category,
    items: [1, 2, 3].map((n) => {
      const txt = placeholder(n);
      return {
        text: mdToHtml(txt),
        rawText: txt,
        originalText: mdToHtml(txt),
        originalRawText: txt,
        marked: false,
      };
    }),
  };
};

// Too late to just use Dataforged assets as it would break everyone's data
export const convertDFAsset = (asset: IAsset): ISGAsset => {
  const newAsset = <ISGAsset>{};

  newAsset.dfId = asset.$id;
  newAsset.assetTypeId = asset['Asset Type'];
  newAsset.sourceTitle = asset.Source?.Title;
  newAsset.title = asset.Name;
  newAsset.originalTitle = asset.Name;
  newAsset.icon = asset.Display?.Icon;

  if (asset.Requirement) {
    const reqHtml = mdToHtml(asset.Requirement);
    newAsset.subtitle = reqHtml;
    newAsset.originalSubtitle = reqHtml;
    newAsset.rawSubtitle = asset.Requirement;
  }

  newAsset.type = asset['Asset Type'].split('/').pop()?.replace(/_/g, ' ') as string;

  // Support single and multiple asset-level inputs (e.g. Sidekick, Augmented, Scholar, Lucky Figurehead)
  if (asset.Inputs && asset.Inputs.length > 0) {
    const mappedInputs: ISGAssetInput[] = asset.Inputs.map((i) => ({
      label: i.Name,
      originalLabel: i.Name,
      text: '',
    }));
    newAsset.input = mappedInputs[0];
    if (mappedInputs.length > 1) {
      newAsset.additionalInputs = mappedInputs.slice(1);
    }
  }

  newAsset.items = [] as ISGAssetItem[];
  for (const abl of asset.Abilities) {
    const htmlText = mdToHtml(abl.Text);
    const item: ISGAssetItem = {
      text: htmlText,
      rawText: abl.Text,
      originalText: htmlText,
      originalRawText: abl.Text,
      marked: abl.Enabled,
    };
    if (abl.Name) {
      item.name = abl.Name;
      item.originalName = abl.Name;
    }
    // Import ability-level Inputs (B07: Snub Fighter, Blademaster, Fugitive, Gunner, Vestige, Marked)
    if (abl.Inputs && abl.Inputs.length > 0) {
      const ablInputLabel = abl.Inputs.map((i) => i.Name).join(' / ');
      item.input = {
        label: ablInputLabel,
        originalLabel: ablInputLabel,
        text: '',
      };
    }
    newAsset.items.push(item);
  }

  if (asset['Condition Meter']) {
    newAsset.track = {
      max: asset['Condition Meter'].Max,
      min: asset['Condition Meter'].Min,
      value: asset['Condition Meter'].Value,
    };
    if (asset['Condition Meter'].Name) {
      newAsset.trackLabel = asset['Condition Meter'].Name;
      newAsset.originalTrackLabel = asset['Condition Meter'].Name;
    }

    if (asset['Condition Meter'].Conditions) {
      asset['Condition Meter'].Conditions.forEach((c) => {
        if (c.toLowerCase() === 'battered') newAsset.battered = false;
        if (c.toLowerCase() === 'cursed') newAsset.cursed = false;
        if (c.toLowerCase() === 'wrecked') newAsset.wrecked = false;
      });
    }
  }

  return newAsset;
};

export const findOriginalDFAsset = (dfId?: string): ISGAsset | null => {
  if (!dfId) return null;
  const sf = getCurrentStarforged();
  for (const cat of sf['Asset Types']) {
    const found = cat.Assets.find((a) => a.$id === dfId);
    if (found) return convertDFAsset(found);
  }
  return null;
};

export const hydrateAssetOriginals = (asset: ISGAsset): void => {
  const orig = findOriginalDFAsset(asset.dfId);
  if (!asset.originalTitle) {
    asset.originalTitle = orig?.originalTitle || asset.title;
  }
  if (!asset.originalSubtitle && (orig?.originalSubtitle || asset.subtitle)) {
    asset.originalSubtitle = orig?.originalSubtitle || asset.subtitle;
  }
  if (!asset.rawSubtitle && (orig?.rawSubtitle || asset.subtitle)) {
    asset.rawSubtitle = orig?.rawSubtitle || stripHtmlToPlain(asset.subtitle);
  }
  if (!asset.originalTrackLabel && (orig?.originalTrackLabel || asset.trackLabel)) {
    asset.originalTrackLabel = orig?.originalTrackLabel || asset.trackLabel;
  }
  if (asset.input && !asset.input.originalLabel) {
    asset.input.originalLabel = orig?.input?.originalLabel || asset.input.label;
  }
  if (asset.items) {
    asset.items.forEach((item, idx) => {
      const origItem = orig?.items?.[idx];
      if (!item.originalText) item.originalText = origItem?.originalText || item.text;
      if (!item.originalRawText) item.originalRawText = origItem?.originalRawText || stripHtmlToPlain(item.originalText);
      if (item.rawText === undefined) item.rawText = stripHtmlToPlain(item.text);
      if (item.input && !item.input.originalLabel) {
        item.input.originalLabel = origItem?.input?.originalLabel || item.input.label;
      }
    });
  }
};

export const cloneAssetForEquip = (asset: ISGAsset): ISGAsset => {
  const copy = JSON.parse(JSON.stringify(asset)) as ISGAsset;
  copy.instanceId = uuid();
  return copy;
};
