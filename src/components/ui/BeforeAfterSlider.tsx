"use client";

import { useState, useRef, useEffect } from "react";
import { MoveHorizontal } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeAlt?: string;
  afterAlt?: string;
}

export default function BeforeAfterSlider({
  beforeImage: _beforeImage,
  afterImage: _afterImage,
  beforeAlt: _beforeAlt = "Before treatment",
  afterAlt: _afterAlt = "After treatment",
}: BeforeAfterSliderProps) {
  void _beforeImage;
  void _afterImage;
  void _beforeAlt;
  void _afterAlt;
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(0, Math.min((x / rect.width) * 100, 100));
    setSliderPosition(percent);
  };

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      handleMove(e.clientX);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;
      handleMove(e.touches[0].clientX);
    };

    const stopDrag = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("touchmove", onTouchMove, { passive: false });
      window.addEventListener("mouseup", stopDrag);
      window.addEventListener("touchend", stopDrag);
    }
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("mouseup", stopDrag);
      window.removeEventListener("touchend", stopDrag);
    };
  }, [isDragging]);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-[4/3] rounded-[2rem] overflow-hidden select-none cursor-ew-resize bg-slate-100"
      onMouseDown={(e) => {
        setIsDragging(true);
        handleMove(e.clientX);
      }}
      onTouchStart={(e) => {
        setIsDragging(true);
        handleMove(e.touches[0].clientX);
      }}
    >
      <div className="absolute inset-0 w-full h-full bg-cyan-50">
        <div className="w-full h-full bg-cyan-200 flex flex-col items-end justify-center pr-12">
          <p className="font-sans font-bold text-[32px] text-cyan-800">After</p>
        </div>
      </div>

      <div
        className="absolute inset-0 z-20 overflow-hidden select-none bg-blue-50"
        style={{ width: `${sliderPosition}%` }}
      >
        <div className="absolute inset-0 flex items-center justify-center min-w-full">
          <p className="font-sans font-bold text-[32px] text-cyan-800">Before</p>
        </div>
      </div>

      <div
        className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize flex items-center justify-center pointer-events-none drop-shadow-md"
        style={{ left: `${sliderPosition}%`, transform: "translateX(-50%)" }}
      >
        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-cyan-100">
          <MoveHorizontal className="w-5 h-5 text-cyan-600" />
        </div>
      </div>
    </div>
  );
}
