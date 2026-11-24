"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils/cn";

type RevealProps = ComponentProps<"div"> & { delay?: number };

/**
 * Hace aparecer el contenido con un fade suave la primera vez que entra al viewport, sin importar
 * en qué posición se cargó la página. Sin JavaScript queda visible (ver `reveal-io` en globals.css).
 */
export function Reveal({ delay = 0, className, style, ...props }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible || undefined}
      className={cn("reveal-io", className)}
      style={{ transitionDelay: `${delay}ms`, ...style }}
      {...props}
    />
  );
}
