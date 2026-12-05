/** Ship-name localisation for gamemodels3d.com. */

/** Branches that have their own ship-name data. */
export type DataBranch = 'worldofwarships' | 'mirkorabley';

/**
 * Site branches the plugin runs on. `wows_china` (the CN-server branch) uses
 * the same ship indexes and the same harmonised names as `worldofwarships`,
 * so it maps to the same name data.
 */
export type SupportedBranch = DataBranch | 'wows_china';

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
  [branch in DataBranch]?: {
    [lang in TargetLanguage]?: Record<string, string>;
  };
};

/** Maps a site branch to the branch whose data should be used for it. */
export function dataBranchOf(branch: SupportedBranch): DataBranch {
  return branch === 'wows_china' ? 'worldofwarships' : branch;
}

export interface RuntimeMeta {
  /** Plugin version, e.g. 0.1.0 */
  version?: string;
}
