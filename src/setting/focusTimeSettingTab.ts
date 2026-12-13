import { App, PluginSettingTab, Setting, SettingDefinitionItem } from "obsidian";
import FocusTimePlugin from "../main";
import I18n from "../language/i18n";
import { DEFAULT_SETTINGS, FocusTimeSettings } from "../core/settings";
import { IdleMode, MAX_IDLE_MINUTES, MIN_IDLE_MINUTES } from "../core/tracking/trackingMath";

export class FocusTimeSettingTab extends PluginSettingTab {
	plugin: FocusTimePlugin;

	constructor(app: App, plugin: FocusTimePlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	/**
	 * Declarative settings, used by Obsidian 1.13 and later.
	 */
	getSettingDefinitions(): SettingDefinitionItem[] {
		const settings = () => this.plugin.settingsManager.get();
		const idleMinutesVisible = () => {
			const mode = settings().idleMode;
			return mode === "custom" || mode === "perMode";
		};
		const readingMinutesVisible = () => settings().idleMode === "perMode";

		return [
			{
				name: I18n.t("settings.language.name"),
				desc: I18n.t("settings.language.desc"),
				control: {
					type: "dropdown",
					key: "language",
					defaultValue: DEFAULT_SETTINGS.language,
					options: {
						auto: I18n.t("settings.language.auto"),
						en: "English",
						zh: "简体中文", // i18n-ignore: language endonym
						"zh-TW": "繁體中文", // i18n-ignore: language endonym
						ja: "日本語", // i18n-ignore: language endonym
						ko: "한국어" // i18n-ignore: language endonym
					}
				}
			},
			{
				name: I18n.t("settings.strictMode.name"),
				desc: I18n.t("settings.strictMode.desc"),
				control: {
					type: "toggle",
					key: "strictMode",
					defaultValue: DEFAULT_SETTINGS.strictMode
				}
			},
			{
				name: I18n.t("settings.idle.name"),
				desc: I18n.t("settings.idle.desc"),
				control: {
					type: "dropdown",
					key: "idleMode",
					defaultValue: DEFAULT_SETTINGS.idleMode,
					options: {
						off: I18n.t("settings.idle.off"),
						fixed: I18n.t("settings.idle.fixed"),
						custom: I18n.t("settings.idle.custom"),
						perMode: I18n.t("settings.idle.perMode")
					}
				}
			},
			{
				name: I18n.t("settings.idle.minutes"),
				visible: idleMinutesVisible,
				control: {
					type: "slider",
					key: "idleMinutes",
					defaultValue: DEFAULT_SETTINGS.idleMinutes,
					min: MIN_IDLE_MINUTES,
					max: MAX_IDLE_MINUTES,
					step: 1
				}
			},
			{
				name: I18n.t("settings.idle.readingMinutes"),
				visible: readingMinutesVisible,
				control: {
					type: "slider",
					key: "readingIdleMinutes",
					defaultValue: DEFAULT_SETTINGS.readingIdleMinutes,
					min: MIN_IDLE_MINUTES,
					max: MAX_IDLE_MINUTES,
					step: 1
				}
			},
			{
				name: I18n.t("settings.goal.name"),
				desc: I18n.t("settings.goal.desc"),
				control: {
					type: "slider",
					key: "dailyGoalMinutes",
					defaultValue: DEFAULT_SETTINGS.dailyGoalMinutes,
					min: 15,
					max: 480,
					step: 15
				}
			},
			{
				name: I18n.t("settings.help.name"),
				desc: I18n.t("settings.help.desc"),
				control: {
					type: "toggle",
					key: "showHelpIcons",
					defaultValue: DEFAULT_SETTINGS.showHelpIcons
				}
			}
		];
	}

	getControlValue(key: string): unknown {
		return (this.plugin.settingsManager.get() as unknown as Record<string, unknown>)[key];
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		await this.plugin.settingsManager.update({[key]: value} as Partial<FocusTimeSettings>);

		if (key === "language") {
			this.plugin.applyLanguagePreference();
			this.update();
			return;
		}
		if (key === "showHelpIcons") {
			this.plugin.storage.notifyChanged();
			return;
		}
		this.refreshDomState();
	}

	/**
	 * Re-render the tab after settings changed outside of it.
	 */
	refresh(): void {
		if (typeof this.update === "function") {
			this.update();
			return;
		}
		this.display();
	}

	/**
	 * Fallback for Obsidian versions before 1.13, which ignore
	 * `getSettingDefinitions`.
	 */
	display(): void {
		const {containerEl} = this;
		containerEl.empty();

		this.addLanguageSetting(containerEl);
		this.addStrictModeSetting(containerEl);
		this.addIdleSetting(containerEl);
		this.addGoalSetting(containerEl);
		this.addHelpSetting(containerEl);
	}

	private addLanguageSetting(containerEl: HTMLElement) {
		const settings = this.plugin.settingsManager.get();
		new Setting(containerEl)
			.setName(I18n.t("settings.language.name"))
			.setDesc(I18n.t("settings.language.desc"))
			.addDropdown((dropdown) => {
				dropdown
					.addOption("auto", I18n.t("settings.language.auto"))
					.addOption("en", "English")
					.addOption("zh", "简体中文") // i18n-ignore: language endonym
					.addOption("zh-TW", "繁體中文") // i18n-ignore: language endonym
					.addOption("ja", "日本語") // i18n-ignore: language endonym
					.addOption("ko", "한국어") // i18n-ignore: language endonym
					.setValue(settings.language)
					.onChange(async (value) => {
						await this.plugin.settingsManager.update({language: value});
						this.plugin.applyLanguagePreference();
						this.display();
					});
			});
	}

	private addStrictModeSetting(containerEl: HTMLElement) {
		const settings = this.plugin.settingsManager.get();
		new Setting(containerEl)
			.setName(I18n.t("settings.strictMode.name"))
			.setDesc(I18n.t("settings.strictMode.desc"))
			.addToggle((toggle) =>
				toggle
					.setValue(settings.strictMode)
					.onChange(async (value) => {
						await this.plugin.settingsManager.update({strictMode: value});
					})
			);
	}

	private addIdleSetting(containerEl: HTMLElement) {
		const settings = this.plugin.settingsManager.get();

		new Setting(containerEl)
			.setName(I18n.t("settings.idle.name"))
			.setDesc(I18n.t("settings.idle.desc"))
			.addDropdown((dropdown) => {
				dropdown
					.addOption("off", I18n.t("settings.idle.off"))
					.addOption("fixed", I18n.t("settings.idle.fixed"))
					.addOption("custom", I18n.t("settings.idle.custom"))
					.addOption("perMode", I18n.t("settings.idle.perMode"))
					.setValue(settings.idleMode)
					.onChange(async (value) => {
						await this.plugin.settingsManager.update({idleMode: value as IdleMode});
						this.display();
					});
			});

		if (settings.idleMode === "custom" || settings.idleMode === "perMode") {
			new Setting(containerEl)
				.setName(I18n.t("settings.idle.minutes"))
				.addSlider((slider) =>
					slider
						.setLimits(MIN_IDLE_MINUTES, MAX_IDLE_MINUTES, 1)
						.setValue(settings.idleMinutes)
						.onChange(async (value) => {
							await this.plugin.settingsManager.update({idleMinutes: value});
						})
				);
		}

		if (settings.idleMode === "perMode") {
			new Setting(containerEl)
				.setName(I18n.t("settings.idle.readingMinutes"))
				.addSlider((slider) =>
					slider
						.setLimits(MIN_IDLE_MINUTES, MAX_IDLE_MINUTES, 1)
						.setValue(settings.readingIdleMinutes)
						.onChange(async (value) => {
							await this.plugin.settingsManager.update({readingIdleMinutes: value});
						})
				);
		}
	}

	private addGoalSetting(containerEl: HTMLElement) {
		const settings = this.plugin.settingsManager.get();
		new Setting(containerEl)
			.setName(I18n.t("settings.goal.name"))
			.setDesc(I18n.t("settings.goal.desc"))
			.addSlider((slider) =>
				slider
					.setLimits(15, 480, 15)
					.setValue(settings.dailyGoalMinutes)
					.onChange(async (value) => {
						await this.plugin.settingsManager.update({dailyGoalMinutes: value});
					})
			);
	}

	private addHelpSetting(containerEl: HTMLElement) {
		const settings = this.plugin.settingsManager.get();
		new Setting(containerEl)
			.setName(I18n.t("settings.help.name"))
			.setDesc(I18n.t("settings.help.desc"))
			.addToggle((toggle) =>
				toggle
					.setValue(settings.showHelpIcons)
					.onChange(async (value) => {
						await this.plugin.settingsManager.update({showHelpIcons: value});
						this.plugin.storage.notifyChanged();
					})
			);
	}
}
