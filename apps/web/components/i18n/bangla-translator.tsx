"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { bnDictionary } from "@/lib/bn-dictionary";

const SKIP_SELECTOR =
  "script, style, pre, code, textarea, input, select, [contenteditable='true'], [data-no-translate]";

function translated(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const match = bnDictionary[trimmed];
  if (!match) return null;
  return value.replace(trimmed, match);
}

function skipped(element: Element | null): boolean {
  return Boolean(element?.closest(SKIP_SELECTOR));
}

function translateText(node: Text) {
  if (skipped(node.parentElement)) return;
  const current = node.nodeValue ?? "";
  const next = translated(current);
  if (!next || next === current) return;
  node.nodeValue = next;
}

const ATTRIBUTES = ["placeholder", "aria-label", "title", "alt"] as const;

function translateAttribute(element: Element, name: string) {
  if (skipped(element) && !element.hasAttribute("data-no-translate-allow")) return;
  if (!ATTRIBUTES.includes(name as (typeof ATTRIBUTES)[number])) return;
  const current = element.getAttribute(name);
  if (!current) return;
  const next = translated(current);
  if (!next || next === current) return;
  element.setAttribute(name, next);
}

/**
 * Translates the statically generated English marketing page into Bangla in
 * the browser. This keeps `/bn` fully static while leaving the English route
 * untouched. Code blocks and the language/theme controls are skipped.
 */
export function BanglaTranslator({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    document.documentElement.lang = "bn";
    const banglaTitle = "বিডি ব্লকচেইন অ্যাংকরপে — যাচাইযোগ্য পেমেন্ট";
    document.title = banglaTitle;
    const titleTimer = window.setInterval(() => {
      if (document.title !== banglaTitle) document.title = banglaTitle;
    }, 300);
    const stopTitleTimer = window.setTimeout(() => window.clearInterval(titleTimer), 3000);

    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        translateText(node as Text);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const element = node as Element;
      if (element.matches(SKIP_SELECTOR)) return;
      ATTRIBUTES.forEach((attribute) => translateAttribute(element, attribute));
      element.childNodes.forEach(walk);
    };

    walk(root);

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === "characterData") {
          translateText(mutation.target as Text);
          return;
        }
        if (mutation.type === "attributes") {
          translateAttribute(mutation.target as Element, mutation.attributeName ?? "");
          return;
        }
        mutation.addedNodes.forEach(walk);
      });
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRIBUTES],
    });

    return () => {
      window.clearInterval(titleTimer);
      window.clearTimeout(stopTitleTimer);
      observer.disconnect();
      document.documentElement.lang = "en";
      document.title = "BD Blockchain AnchorPay — Payments you can verify";
    };
  }, []);

  return (
    <div ref={rootRef} data-translate-root>
      {children}
    </div>
  );
}
