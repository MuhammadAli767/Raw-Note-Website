"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { animate } from "framer-motion";

export function HeroReveal({ children }: { children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!content.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = animate(content.current, { opacity: [0.55, 1], y: [9, 0] }, { duration: 0.65, ease: "easeOut" });
    return () => animation.stop();
  }, []);

  return <div ref={content}>{children}</div>;
}

