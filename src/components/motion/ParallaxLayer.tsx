"use client";

import { useEffect, useRef, ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface ParallaxLayerProps {
  children: ReactNode;
  className?: string;
  yOffset?: number;
  scaleFrom?: number;
  scaleTo?: number;
}

export default function ParallaxLayer({
  children,
  className = "",
  yOffset = 32,
  scaleFrom = 1,
  scaleTo = 1,
}: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        el,
        {
          y: -yOffset / 2,
          scale: scaleFrom,
        },
        {
          y: yOffset / 2,
          scale: scaleTo,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.75,
          },
        }
      );
    });

    return () => mm.revert();
  }, [yOffset, scaleFrom, scaleTo]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}
