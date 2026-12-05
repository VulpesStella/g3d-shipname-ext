import type { NameResolver } from './names';
import { parseVehicleUrl } from './url';

const TEXT_NODE = 3;

/** Anchors we already localised. Prevents repeated work on re-rendered pages. */
const processed = new WeakSet<HTMLAnchorElement>();

/**
 * Replaces ship names in every vehicle link inside `root`.
 *
 * Works for all link shapes gamemodels3d renders: list buttons with a tier
 * `<span>` (`<a title="Yamato">Yamato<span>X</span></a>`), changelog links with
 * relative hrefs (`vehicle/pjsb018`), search result headings
 * (`<a>Battleships : Yamato</a>`) and the vehicle page menu (`<a href="pjsd001">`).
 */
export function localizeAnchors(root: ParentNode, resolver: NameResolver, baseUrl = location.href): number {
  const anchors: HTMLAnchorElement[] = [];
  if (root instanceof HTMLAnchorElement) anchors.push(root);
  const nested = root.querySelectorAll<HTMLAnchorElement>('a[href]');
  for (const anchor of nested) anchors.push(anchor);

  let localized = 0;
  for (const anchor of anchors) {
    if (localizeAnchor(anchor, resolver, baseUrl)) localized += 1;
  }
  return localized;
}

export function localizeAnchor(
  anchor: HTMLAnchorElement,
  resolver: NameResolver,
  baseUrl: string = location.href,
): boolean {
  if (processed.has(anchor)) return false;
  const href = anchor.getAttribute('href');
  if (!href || href === '#' || href.startsWith('javascript:')) return false;

  const ref = parseVehicleUrl(href, baseUrl);
  if (!ref) return false;
  const name = resolver.lookup(ref);
  if (!name) return false;

  processed.add(anchor);
  applyShipName(anchor, name);
  return true;
}

function applyShipName(anchor: HTMLAnchorElement, name: string): void {
  const title = anchor.getAttribute('title');
  if (title !== null) anchor.setAttribute('title', name);

  const currentText = anchor.textContent ?? '';
  if (!currentText.trim()) return;
  if (currentText.trim() === name) return;

  // The `title` attribute always carries the name the site currently displays,
  // so it is the most reliable string to replace visually.
  if (title) {
    const siteName = title.trim();
    if (siteName && currentText.includes(siteName) && replaceInTextNodes(anchor, siteName, name)) {
      return;
    }
  }

  // Search results render "<class> : <ship name>" inside a single link.
  const separatorIndex = currentText.lastIndexOf(' : ');
  if (separatorIndex >= 0) {
    const siteName = currentText.slice(separatorIndex + 3).trim();
    if (siteName && replaceInTextNodes(anchor, siteName, name)) return;
  }

  setAnchorText(anchor, name);
}

function replaceInTextNodes(root: Node, search: string, replacement: string): boolean {
  let replaced = false;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const text = node as Text;
    if (text.data.includes(search)) nodes.push(text);
  }
  for (const text of nodes) {
    text.data = text.data.split(search).join(replacement);
    replaced = true;
  }
  return replaced;
}

function setAnchorText(anchor: HTMLAnchorElement, name: string): void {
  const directTextNodes: Text[] = [];
  for (const child of Array.from(anchor.childNodes)) {
    if (child.nodeType === TEXT_NODE && ((child as Text).data ?? '').trim() !== '') {
      directTextNodes.push(child as Text);
    }
  }
  const [first, ...rest] = directTextNodes;
  if (first) {
    first.data = name;
    for (const extra of rest) extra.data = '';
    return;
  }

  const walker = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const text = node as Text;
    if ((text.data ?? '').trim() !== '') {
      text.data = name;
      return;
    }
  }
  // Image-only link: nothing sensible to replace, the title attribute was updated.
}

/** Test helper. */
export function resetProcessedAnchorsForTests(): void {
  // WeakSet has no clear(); create a fresh one through the module-level binding is
  // impossible. Tests create fresh jsdom documents instead.
}
