import { localizeAnchors } from './anchor';
import { createResolver, type NameResolver } from './names';
import type { NamesBundle, SupportedBranch } from './types';
import { currentVehicle } from './url';
import { startVehiclePage, type VehiclePage } from './vehicle-page';

export interface StartOptions {
  names: NamesBundle;
  version?: string;
}

interface Diagnostics {
  started: true;
  version: string;
  languages: Record<SupportedBranch, string | null>;
  vehicleId: string | null;
  localizedAnchors: number;
}

declare global {
  interface Window {
    __G3D_L10N__?: Diagnostics;
  }
}

/**
 * Entry point shared by the userscript and the browser extension.
 *
 * Runs at document-start so it can hook the page globals the vehicle viewer
 * reads while it renders. DOM work is deferred until the document is ready;
 * afterwards a MutationObserver keeps up with dynamically rendered content.
 */
export function start(options: StartOptions): void {
  if (window.__G3D_L10N__?.started) return;

  const resolver = createResolver(options.names);
  const vehicleRef = currentVehicle(location.pathname);
  const vehiclePage: VehiclePage | null = vehicleRef ? startVehiclePage(vehicleRef, resolver) : null;

  let localizedAnchors = 0;

  const onReady = (): void => {
    localizedAnchors += localizeAnchors(document, resolver);
    vehiclePage?.onDomReady();
    startObserver(resolver, vehiclePage, (count) => {
      localizedAnchors += count;
      updateDiagnostics();
    });
    updateDiagnostics();
  };

  const updateDiagnostics = (): void => {
    try {
      window.__G3D_L10N__ = {
        started: true,
        version: options.version ?? '0.0.0',
        languages: {
          worldofwarships: resolver.languageFor('worldofwarships'),
          mirkorabley: resolver.languageFor('mirkorabley'),
          wows_china: resolver.languageFor('wows_china'),
        },
        vehicleId: vehicleRef?.id ?? null,
        localizedAnchors,
      };
    } catch {
      /* diagnostics are best effort */
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady, { once: true });
  } else {
    onReady();
  }
}

function startObserver(
  resolver: NameResolver,
  vehiclePage: VehiclePage | null,
  onLocalized: (count: number) => void,
): void {
  const root = document.body ?? document.documentElement;
  if (!root) return;

  const observer = new MutationObserver((mutations) => {
    const added: Element[] = [];
    for (const mutation of mutations) {
      for (const node of Array.from(mutation.addedNodes)) {
        if (node.nodeType === Node.ELEMENT_NODE) added.push(node as Element);
      }
    }
    if (added.length === 0) return;

    let count = 0;
    for (const element of added) count += localizeAnchors(element, resolver);
    if (count > 0) onLocalized(count);
    vehiclePage?.onAddedNodes();
  });

  observer.observe(root, { childList: true, subtree: true });
}
