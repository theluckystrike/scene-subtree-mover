import { PluginSettingTab, normalizePath, type SettingDefinitionItem, type Setting } from 'obsidian';
import { sponsorsSettingItems, proNoticeKind, renderProValueCard } from './license/github-obsidian';
import { PRO_UI } from './pro';
import { readTree, type SceneArray } from './tree';
import type SceneSubtreeMoverPlugin from './main';
import { helloSettingItems } from './hello/settings';

export interface SavedOrder {
	name: string;
	indexPath: string;
	scenes: SceneArray;
	savedAt: string;
}
export interface SceneSubtreeMoverSettings {
	orders: SavedOrder[];
}
export const DEFAULT_SETTINGS: SceneSubtreeMoverSettings = { orders: [] };

export function normalizeSettings(value: unknown): SceneSubtreeMoverSettings {
	const result: SceneSubtreeMoverSettings = { orders: [] };
	if (typeof value !== 'object' || value === null || !('orders' in value) || !Array.isArray(value.orders)) return result;
	for (const item of value.orders as unknown[]) {
		if (typeof item !== 'object' || item === null) continue;
		const order = item as Partial<SavedOrder>;
		if (typeof order.name !== 'string' || typeof order.indexPath !== 'string' || typeof order.savedAt !== 'string') continue;
		const cleanName = order.name.trim();
		const rawPath = order.indexPath.trim();
		if (!cleanName || cleanName.length > 120 || !rawPath) continue;
		const cleanPath = normalizePath(rawPath);
		if (!cleanPath || cleanPath === '/') continue;
		try {
			readTree(order.scenes);
			result.orders.push({ name: cleanName, indexPath: cleanPath, scenes: order.scenes!, savedAt: order.savedAt });
		} catch {
			// Skip invalid saved data. The source index is not changed.
		}
	}
	return result;
}

export class SceneSubtreeMoverSettingTab extends PluginSettingTab {
	constructor(app: ConstructorParameters<typeof PluginSettingTab>[0], readonly plugin: SceneSubtreeMoverPlugin) {
		super(app, plugin);
	}
	getSettingDefinitions(): SettingDefinitionItem[] {
		// The product rows, then the "More from NoteMods" card (packages/hello).
		return [...this.productSettingDefinitions(), ...helloSettingItems()];
	}

	productSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{ name: 'Source backups', desc: 'A full source backup with the .md.bak extension is created beside the index before a changed order is applied. Keep it until you have checked the manuscript.' },
			{ name: 'Saved orders', desc: `${this.plugin.settings.orders.length} named orders in local plugin data. Open an index and use the mover to save or restore an order.` },
			{
				name: 'Pro catalog value',
				visible: () => !this.plugin.pro || proNoticeKind(this.plugin.pro) === 'pitch',
				render: (setting: Setting) => {
					setting.settingEl.empty();
					renderProValueCard(setting.settingEl, {
						pluginId: 'scene-subtree-mover',
						surface: 'settings',
						detail: PRO_UI.proSummary,
						proFeatures: [
							'Stage multiple chapter and scene moves together in a single combined preview',
							'Save named manuscript orders per index so you can compare alternate structures',
							'Restore any saved manuscript order with a full preview and .md.bak backup',
						],
					});
				},
			},
			...(this.plugin.pro ? sponsorsSettingItems(this.plugin.pro, PRO_UI) : []),
		];
	}
}
