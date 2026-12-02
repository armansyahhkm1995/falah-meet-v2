"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

// Diambil dari Abtutor (apps/web/src/components/motion.tsx), tanpa framer-motion:
// animasinya memakai Web Animations API, jadi tidak butuh dependency tambahan.
const ENTER_KEYFRAMES: Keyframe[] = [
  { opacity: 0, transform: "translateY(18px)", filter: "blur(8px)" },
  { opacity: 1, transform: "none", filter: "blur(0px)" },
];
const ENTER_DURATION_MS = 500;
const ENTER_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const STAGGER_MS = 45;
const START_DELAY_MS = 50;
const MAX_STAGGERED = 24;

/// Elemen yang masuk dengan animasi: blok halaman, kartu, item daftar, dan yang ditandai [data-animate].
const NESTED_SELECTOR = ['[data-slot=card]', "li", "[data-animate]"].join(",");
const ANIMATED_SELECTOR = `:scope > *,${NESTED_SELECTOR}`;

// Elemen yang sudah dianimasikan (bukan atribut DOM, jadi tidak bentrok dengan hydration React).
const enteredElements = new WeakSet<Element>();

// fill 'backwards' = elemen tersembunyi selama delay, tanpa mengubah style inline.
function enter(elements: Element[]) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const targets = elements.filter((element) => !enteredElements.has(element)).slice(0, MAX_STAGGERED * 4);
  targets.forEach((element, index) => {
    enteredElements.add(element);
    element.animate(ENTER_KEYFRAMES, {
      duration: ENTER_DURATION_MS,
      easing: ENTER_EASING,
      delay: START_DELAY_MS + Math.min(index, MAX_STAGGERED) * STAGGER_MS,
      fill: "backwards",
    });
  });
}

/// Pembungkus halaman: tiap pindah halaman semua elemen masuk berurutan (fade + naik + blur),
/// dan elemen yang muncul belakangan (data dari API) ikut dianimasikan.
/// Sinkronisasi dengan DOM (sistem eksternal), jadi pakai effect dengan cleanup.
/// Komponen ini hanya dirender di client (ssr: false), jadi useLayoutEffect aman dan mencegah kedip.
export function PageTransition({ routeKey, className, children }: { routeKey: string; className?: string; children: ReactNode }) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;
    enter([...scope.querySelectorAll(ANIMATED_SELECTOR)]);
    const observer = new MutationObserver((mutations) => {
      const added: Element[] = [];
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (node.matches(NESTED_SELECTOR)) added.push(node);
          added.push(...node.querySelectorAll(NESTED_SELECTOR));
        });
      }
      enter(added);
    });
    observer.observe(scope, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [routeKey]);

  return (
    <div key={routeKey} ref={scopeRef} className={className}>
      {children}
    </div>
  );
}
