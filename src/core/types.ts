/** Ship-name localisation for gamemodels3d.com. */

export type SupportedBranch = 'worldofwarships' | 'mirkorabley';

/** Languages the plugin can render ship names in. */
export type TargetLanguage = 'zh-CN' | 'zh-TW' | 'en' | 'de' | 'es' | 'ja';

export interface VehicleRef {
  branch: SupportedBranch;
  /** Game-internal ship index, e.g. `pjsb018` (Lesta index on the Mir Korabley branch). */
  id: string;
  isTest: boolean;
}

/** branch -> language -> ship index -> localised name */
export type NamesBundle = {
  [branch in SupportedBranch]?: {
    [lang in TargetLanguage]?: Record<string, string>;
  };
};

export interface RuntimeMeta {
  /** Plugin version, e.g. 0.1.0 */
  version?: string;
}
