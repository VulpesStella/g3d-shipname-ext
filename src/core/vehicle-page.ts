import type { NameResolver } from './names';
import { dataBranchOf } from './types';
import type { SupportedBranch, VehicleRef } from './types';

const CJK_RE = /[\u3400-\u9fff\u3040-\u30ff]/;

export interface VehiclePage {
  ref: VehicleRef;
  name: string;
  /** Applies the name to the already rendered DOM and starts tracking changes. */
  onDomReady: () => void;
  /** Re-applies the name after the site rendered new DOM. */
  onAddedNodes: () => void;
}

/**
 * Localises a gamemodels3d vehicle detail page.
 *
 * The site renders the ship name in several places: `<h1 class="pagetitle">`,
 * the document title, the meta description, the breadcrumb menu entry, hull
 * module labels and inside the encyclopedia description. The page also stores
 * the name in the global `_vehicle` / `_messages` objects that its viewer scripts
 * use for re-rendering, so those are patched at assignment time (the plugin runs
 * at document-start, before the page scripts).
 */
export function startVehiclePage(ref: VehicleRef, resolver: NameResolver): VehiclePage | null {
  const name = resolver.lookup(ref);
  if (!name) return null;

  const state = {
    branch: ref.branch,
    name,
    currentName: '',
    vehicle: null as Record<string, unknown> | null,
    messages: null as Record<string, unknown> | null,
    domReady: false,
    patchScheduled: false,
  };

  installGlobalAccessor('_vehicle', (value) => {
    if (!value || typeof value !== 'object') return;
    const vehicle = value as Record<string, unknown>;
    state.vehicle = vehicle;
    if (!state.currentName && typeof vehicle['name'] === 'string' && vehicle['name']) {
      state.currentName = vehicle['name'] as string;
    }
    patchVehicleData(vehicle, state.name, state.currentName);
    patchMessages(state);
    schedulePatch();
  });

  installGlobalAccessor('_messages', (value) => {
    if (!value || typeof value !== 'object') return;
    state.messages = value as Record<string, unknown>;
    if (!state.currentName) {
      const h1 = document.querySelector('h1.pagetitle');
      const text = h1?.textContent?.trim();
      if (text) state.currentName = text;
    }
    patchMessages(state);
    schedulePatch();
  });

  function schedulePatch(): void {
    if (!state.domReady || state.patchScheduled) return;
    state.patchScheduled = true;
    queueMicrotask(() => {
      state.patchScheduled = false;
      patchDom(state);
    });
  }

  return {
    ref,
    get name() {
      return state.name;
    },
    onDomReady() {
      state.domReady = true;
      if (!state.currentName) {
        const h1 = document.querySelector('h1.pagetitle');
        const title = document.title.split(' : ')[0]?.trim();
        state.currentName = h1?.textContent?.trim() || title || '';
      }
      patchDom(state);
    },
    onAddedNodes() {
      schedulePatch();
    },
  };
}

function installGlobalAccessor(key: string, onAssign: (value: unknown) => void): void {
  const target = window as unknown as Record<string, unknown>;
  const existing = Object.getOwnPropertyDescriptor(target, key);
  if (existing && (existing.get || existing.set)) return;

  let stored: unknown = existing?.value;
  Object.defineProperty(target, key, {
    configurable: true,
    enumerable: existing?.enumerable ?? true,
    get() {
      return stored;
    },
    set(value: unknown) {
      stored = value;
      try {
        onAssign(value);
      } catch {
        /* never let localisation break the page */
      }
    },
  });
}

function patchVehicleData(vehicle: Record<string, unknown>, name: string, currentName: string): void {
  vehicle['name'] = name;
  if (!currentName || currentName === name) return;

  // Only rewrite prose when the displayed name is in CJK script (the CN-server
  // harmonised names). For Latin names the description may belong to a ship the
  // site wrongly mapped onto this index, so a blind replacement would garble it.
  if (CJK_RE.test(currentName)) {
    if (typeof vehicle['description'] === 'string') {
      const description = vehicle['description'] as string;
      if (description.includes(currentName)) {
        vehicle['description'] = replaceAll(description, currentName, name);
      }
    }
  }
  patchShipUpgradeInfo(vehicle['ShipUpgradeInfo'], currentName, name, 0);
}

/** Hull/upgrade display names live inside ShipUpgradeInfo. */
function patchShipUpgradeInfo(value: unknown, currentName: string, name: string, depth: number): void {
  if (!value || typeof value !== 'object' || depth > 6) return;
  if (Array.isArray(value)) {
    for (const item of value) patchShipUpgradeInfo(item, currentName, name, depth + 1);
    return;
  }
  const record = value as Record<string, unknown>;
  for (const [key, item] of Object.entries(record)) {
    if (typeof item === 'string') {
      if (item.includes(currentName)) record[key] = replaceAll(item, currentName, name);
    } else {
      patchShipUpgradeInfo(item, currentName, name, depth + 1);
    }
  }
}

function patchMessages(state: { messages: Record<string, unknown> | null; currentName: string; name: string }): void {
  if (!state.messages || !state.currentName) return;
  for (const [key, value] of Object.entries(state.messages)) {
    if (typeof value === 'string' && value.includes(state.currentName)) {
      state.messages[key] = replaceAll(value, state.currentName, state.name);
    }
  }
}

function patchDom(state: {
  branch?: SupportedBranch;
  name: string;
  currentName: string;
  vehicle: Record<string, unknown> | null;
}): void {
  const name = state.name;
  const currentName = state.currentName;

  for (const heading of document.querySelectorAll<HTMLElement>('h1.pagetitle')) {
    if (heading.textContent?.trim() !== name) heading.textContent = name;
  }

  patchDocumentTitle(name, currentName);
  patchMetaDescription(name, currentName);
  patchMenuEntry(name, currentName);
  patchLeafLabels(name, currentName);
  if (state.branch && dataBranchOf(state.branch) === 'mirkorabley') patchHullModuleLabels(name);
  if (currentName && CJK_RE.test(currentName)) {
    patchDescriptions(currentName, name);
  }
}

function patchDocumentTitle(name: string, currentName: string): void {
  const title = document.title;
  if (!title || title === name) return;
  const separator = ' : ';
  const separatorIndex = title.indexOf(separator);
  if (separatorIndex > 0) {
    document.title = `${name}${title.slice(separatorIndex)}`;
    return;
  }
  if (currentName && title.includes(currentName)) {
    document.title = replaceAll(title, currentName, name);
  }
}

function patchMetaDescription(name: string, currentName: string): void {
  if (!currentName) return;
  const meta = document.querySelector('meta[name="description"]');
  const content = meta?.getAttribute('content');
  if (!meta || !content || !content.includes(currentName)) return;
  meta.setAttribute('content', replaceAll(content, currentName, name));
}

function patchMenuEntry(name: string, currentName: string): void {
  if (!currentName) return;
  for (const item of document.querySelectorAll<HTMLElement>('li.mainmenu-item')) {
    const directTextNodes = Array.from(item.childNodes).filter(
      (node): node is Text => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
    );
    if (directTextNodes.length === 0) continue;
    const text = directTextNodes.map((node) => node.textContent ?? '').join('');
    if (!text.includes(currentName)) continue;
    const [first, ...rest] = directTextNodes;
    if (!first) continue;
    first.data = replaceAll(first.data, currentName, name);
    for (const extra of rest) extra.data = '';
  }
}

/**
 * Mir Korabley hull module labels come from the game data itself and can show
 * the ship's untranslated/less common name (e.g. "Raijū" while the page is
 * mapped to another ship). Set them to the localised name.
 */
function patchHullModuleLabels(name: string): void {
  for (const module of document.querySelectorAll<HTMLElement>('#modificator_page_modules div[id]')) {
    if (!module.id.startsWith('module::_Hull')) continue;
    const label = module.querySelector('p');
    if (label && label.textContent?.trim() !== name) label.textContent = name;
  }
}

/** Exact-match labels: hull module headers and similar rendered name fields. */
function patchLeafLabels(name: string, currentName: string): void {
  if (!currentName) return;
  const scope = document.querySelector('#modificator_page_modules, .page-content');
  if (!scope) return;
  for (const element of scope.querySelectorAll<HTMLElement>('p, h2, h3, h4, .module_title, .title')) {
    if (element.children.length > 0) continue;
    if (element.textContent?.trim() !== currentName) continue;
    element.textContent = name;
  }
}

function patchDescriptions(currentName: string, name: string): void {
  for (const container of document.querySelectorAll<HTMLElement>(
    '.encyclopedia_article, .ship_description, .description',
  )) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = node as Text;
      if (text.data.includes(currentName)) nodes.push(text);
    }
    for (const text of nodes) text.data = replaceAll(text.data, currentName, name);
  }
}

function replaceAll(value: string, search: string, replacement: string): string {
  return value.split(search).join(replacement);
}

/** Test hook: applies the DOM patch for a synthetic page state. */
export function patchVehicleDomForTests(
  name: string,
  currentName: string,
  branch: SupportedBranch = 'worldofwarships',
): void {
  patchDom({ branch, name, currentName, vehicle: null });
}
