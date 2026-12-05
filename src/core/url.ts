import type { SupportedBranch, VehicleRef } from './types';

/** Site language prefixes such as `en`, `ru`, `zh-cn`, `zh-tw`, `es-ar`, `pt-br`. */
const SITE_LANGUAGE_PREFIX_RE = /^\/([a-z]{2}(?:-[a-z]{2})?)(?:\/|$)/;

const SUPPORTED_BRANCHES: ReadonlySet<string> = new Set<SupportedBranch>(['worldofwarships', 'mirkorabley']);

/**
 * Parses the language prefix that gamemodels3d puts in front of every localised URL.
 *
 * Returns `null` when the path has no language prefix (which means the site is in
 * its default English mode).
 */
export function siteLanguageFromPath(pathname: string): string | null {
  const match = pathname.match(SITE_LANGUAGE_PREFIX_RE);
  return match?.[1]?.toLowerCase() ?? null;
}

export function isSupportedBranch(value: string): value is SupportedBranch {
  return SUPPORTED_BRANCHES.has(value);
}

/**
 * Resolves a link target to a supported vehicle page.
 *
 * Handles all href shapes the site uses:
 *  - absolute paths with or without a language prefix: `/games/worldofwarships/vehicle/pjsb018`
 *  - test-branch paths: `/games/mirkorabley/test/vehicle/pwsd507`
 *  - branch-relative paths on changelog pages: `vehicle/pwsd729`
 *  - bare ship indexes in the vehicle page menu: `pjsd001`
 */
export function parseVehicleUrl(input: string | URL, base?: string | URL): VehicleRef | null {
  let url: URL;
  try {
    url = input instanceof URL ? input : base === undefined ? new URL(input) : new URL(input, base);
  } catch {
    return null;
  }
  if (!isGamemodelsHost(url.hostname)) return null;
  return parseVehiclePath(url.pathname);
}

function isGamemodelsHost(hostname: string): boolean {
  return hostname === 'gamemodels3d.com' || hostname === 'www.gamemodels3d.com';
}

const VEHICLE_PATH_RE =
  /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/games\/(worldofwarships|mirkorabley)(\/test)?\/vehicle\/([A-Za-z0-9_]+)\/?$/;

export function parseVehiclePath(pathname: string): VehicleRef | null {
  const match = pathname.match(VEHICLE_PATH_RE);
  if (!match) return null;
  const branch = match[1] as SupportedBranch;
  if (!isSupportedBranch(branch)) return null;
  return { branch, id: match[3] as string, isTest: match[2] !== undefined };
}

/** Returns the branch of the current page if the page belongs to a supported game branch. */
export function currentBranch(pathname: string): SupportedBranch | null {
  const match = pathname.match(
    /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/games\/(worldofwarships|mirkorabley)(?:\/test)?(?:\/|$)/,
  );
  if (!match) return null;
  const branch = match[1] as SupportedBranch;
  return isSupportedBranch(branch) ? branch : null;
}

/** Returns the vehicle referenced by the current document URL, if there is one. */
export function currentVehicle(pathname: string): VehicleRef | null {
  return parseVehiclePath(pathname);
}

/** Human readable branch name that also works as a data key (`worldofwarships`). */
export function branchDataKey(branch: SupportedBranch): SupportedBranch {
  return branch;
}
