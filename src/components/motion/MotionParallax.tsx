"use client";

import { useRef, ReactNode } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  MotionConfig,
} from "motion/react";

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

interface ParallaxSectionProps {
  children: ReactNode;
  className?: string;
  zIndex?: number;
  recedeOnExit?: boolean;
  curtainTop?: boolean;
}

/**
 * Full-section 3D layered parallax container.
 * Gives the entire section physical Z-depth: rising into place on entry
 * and subtly receding in 3D space as the next section overlaps it.
 */
export function ParallaxSection({
  children,
  className = "",
  zIndex = 10,
  recedeOnExit = true,
  curtainTop = true,
}: ParallaxSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.4,
  });

  const y = useTransform(
    smooth,
    [0, 0.25, 0.75, 1],
    recedeOnExit ? [44, 0, 0, -40] : [32, 0, 0, 0]
  );
  const scale = useTransform(
    smooth,
    [0, 0.2, 0.8, 1],
    recedeOnExit ? [0.98, 1, 1, 0.96] : [0.985, 1, 1, 1]
  );
  const rotateX = useTransform(
    smooth,
    [0, 0.25, 0.75, 1],
    recedeOnExit ? [1.6, 0, 0, -1.6] : [1.2, 0, 0, 0]
  );

  return (
    <div
      ref={ref}
      style={{ zIndex }}
      className="relative [perspective:1600px]"
    >
      <motion.div
        style={{
          y,
          scale,
          rotateX,
          transformStyle: "preserve-3d",
        }}
        className={`will-change-transform ${
          curtainTop ? "rounded-t-[28px] sm:rounded-t-[40px]" : ""
        } ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ParallaxExpandSectionProps {
  children: ReactNode;
  className?: string;
  zIndex?: number;
}

/**
 * Full-screen expanding parallax section:
 * Starts inset with rounded corners and expands smoothly to full 100vw width
 * as it scrolls into the viewport.
 */
export function ParallaxExpandSection({
  children,
  className = "",
  zIndex = 10,
}: ParallaxExpandSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "start 0.2"],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.35,
  });

  const scaleX = useTransform(smooth, [0, 1], [0.91, 1]);
  const scaleY = useTransform(smooth, [0, 1], [0.96, 1]);
  const borderRadius = useTransform(smooth, [0, 1], [36, 0]);
  const y = useTransform(smooth, [0, 1], [36, 0]);

  return (
    <div ref={ref} style={{ zIndex }} className="relative overflow-x-clip">
      <motion.div
        style={{
          scaleX,
          scaleY,
          borderRadius,
          y,
        }}
        className={`will-change-transform origin-center ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ParallaxWatermarkProps {
  text: string;
  className?: string;
  direction?: "left" | "right";
}

/**
 * Full-section background plane: oversized typography drifting horizontally on scroll.
 */
export function ParallaxWatermark({
  text,
  className = "",
  direction = "left",
}: ParallaxWatermarkProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 24,
  });
  const x = useTransform(
    smooth,
    [0, 1],
    direction === "left" ? ["6%", "-10%"] : ["-10%", "6%"]
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none select-none overflow-hidden absolute inset-x-0 top-10 z-0"
    >
      <motion.p
        style={{ x }}
        className={`font-display font-extrabold uppercase whitespace-nowrap text-[110px] sm:text-[170px] lg:text-[220px] leading-none tracking-tighter ${className}`}
      >
        {text}
      </motion.p>
    </div>
  );
}

interface ParallaxDepthLayerProps {
  children: ReactNode;
  className?: string;
  offsetY?: number;
  scaleRange?: [number, number];
  rotateXRange?: [number, number];
  opacityRange?: [number, number];
}

/**
 * Multi-axis layered parallax container driven by scroll progress with spring smoothing.
 */
export function ParallaxDepthLayer({
  children,
  className = "",
  offsetY = 40,
  scaleRange = [1, 1],
  rotateXRange = [0, 0],
  opacityRange = [1, 1],
}: ParallaxDepthLayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.35,
  });

  const y = useTransform(smoothProgress, [0, 1], [-offsetY, offsetY]);
  const scale = useTransform(smoothProgress, [0, 0.5, 1], [
    scaleRange[0],
    1,
    scaleRange[1],
  ]);
  const rotateX = useTransform(smoothProgress, [0, 1], rotateXRange);
  const opacity = useTransform(
    smoothProgress,
    [0, 0.2, 0.8, 1],
    [opacityRange[0], 1, 1, opacityRange[1]]
  );

  return (
    <motion.div
      ref={ref}
      style={{
        y,
        scale,
        rotateX,
        opacity,
        transformPerspective: 1200,
      }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface RevealUpProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function RevealUp({
  children,
  className = "",
  delay = 0,
  y = 20,
}: RevealUpProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.55,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
