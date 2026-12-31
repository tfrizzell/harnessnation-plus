
import type { DOMNode, ElementAPI, RootNode } from '@vendor/domparser';

import { DomParser } from '../vendor/domparser/index.js';

/**
 * Shared DOM parser instance used to parse HTML responses. Reused across API client instances
 * to avoid unnecessary instantiation.
 */
const domParser = DomParser();

/**
 * Parses an HTML string and returns its root node.
 *
 * @param html - The HTML string to parse.
 * @returns The root node of the parsed HTML document.
 */
export function parseHTML(html: string): RootNode {
    return domParser.parseFromString(html).root;
}

/**
 * Finds the first descendant matching a simplified CSS selector.
 *
 * Supports whitespace-separated descendant selectors by querying each selector component
 * sequentially.
 *
 * @param element - The root node or element to search within.
 * @param selector - The selector to match.
 * @returns The first matching descendant, or `null` if no match is found or the selector is empty.
 */
export function querySelector(element: RootNode | ElementAPI, selector: string): DOMNode | null {
    if (!selector.trim())
        return null;

    const parts = selector.trim().split(/\s+/);

    if (parts.length === 1)
        return element.querySelector(selector);

    const [root, ...descendants] = parts;
    const remainder = descendants.join(' ');

    for (const parent of querySelectorAll(element, root)) {
        const el = querySelector(parent, remainder);

        if (el != null)
            return el;
    }

    return null;
}

/**
 * Queries elements matching a CSS selector, including descendant combinators.
 *
 * Recursively evaluates whitespace-separated selector segments to work around limitations in the
 * underlying DOM implementation's selector support.
 *
 * For example, `.parent .child` is evaluated by first finding `.parent` elements, then searching
 * each matching element for `.child`.
 *
 * @param element - The root element from which to begin the search.
 * @param selector - The CSS selector to evaluate. Supports simple selectors and
 *                   whitespace-separated descendant combinators.
 * @returns An array of matching DOM nodes in document order.
 *
 * @remarks
 * This is not a complete CSS selector implementation. Selectors containing whitespace within
 * attribute values, quoted strings, or functional pseudo-classes may not be evaluated correctly.
 */
export function querySelectorAll(element: RootNode | ElementAPI, selector: string): Array<DOMNode> {
    if (!selector.trim())
        return [];

    const parts = selector.trim().split(/\s+/);

    if (parts.length === 1)
        return Array.from(element.querySelectorAll(selector));

    const [root, ...descendants] = parts;
    const remainder = descendants.join(' ');
    let els: Array<DOMNode>;

    if (root.endsWith(':first-of-type')) {
        const tag = root.replace(':first-of-type', '');
        const el = element.querySelector(tag);
        els = el ? [el] : [];
    } else {
        els = Array.from(element.querySelectorAll(root));
    }

    return els.flatMap(el => querySelectorAll(el, remainder));
}