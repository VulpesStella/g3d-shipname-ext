import type { DataBranch, NamesBundle, SupportedBranch, TargetLanguage, VehicleRef } from './types';
import { dataBranchOf } from './types';
import { resolveTargetLanguage } from './languages';
import { detectSiteLanguage } from './languages';

/**
 * Ship-name lookup layer. All maps are keyed by the game-internal ship index,
 * which is exactly the identifier gamemodels3d puts in its URLs.
 */
export class NameResolver {
  private readonly cache = new Map<string, TargetLanguage | null>();

  constructor(
    private readonly names: NamesBundle,
    private readonly siteLanguage: string,
  ) {}

  /** Language used for a branch on this page, or null when the branch should not be touched. */
  languageFor(branch: SupportedBranch): TargetLanguage | null {
    const dataBranch: DataBranch = dataBranchOf(branch);
    const key = `${dataBranch}|${this.siteLanguage}`;
    if (!this.cache.has(key)) {
      this.cache.set(key, resolveTargetLanguage(dataBranch, this.siteLanguage, this.names));
    }
    return this.cache.get(key) ?? null;
  }

  /** Localised name for a vehicle reference, or null when there is no data for it. */
  lookup(ref: VehicleRef): string | null {
    const language = this.languageFor(ref.branch);
    if (!language) return null;
    const map = this.names[dataBranchOf(ref.branch)]?.[language];
    if (!map) return null;
    return map[ref.id] ?? null;
  }

  /** Whether the current page is rendered in one of the languages we can fix. */
  hasAnyMapping(): boolean {
    return this.names.worldofwarships !== undefined || this.names.mirkorabley !== undefined;
  }
}

export function createResolver(names: NamesBundle): NameResolver {
  return new NameResolver(names, detectSiteLanguage());
}
