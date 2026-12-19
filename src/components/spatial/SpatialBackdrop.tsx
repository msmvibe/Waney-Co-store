import React, { useEffect } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';

interface SpatialBackdropProps {
  auraColor: string;
}

export const SpatialBackdrop: React.FC<SpatialBackdropProps> = () => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 45, damping: 24, mass: 0.9 });
  const smoothY = useSpring(mouseY, { stiffness: 45, damping: 24, mass: 0.9 });

  const { scrollY } = useScroll();
  const scrollShiftY = useTransform(scrollY, [0, 900], [0, -90]);
  const scrollScale = useTransform(scrollY, [0, 900], [1, 1.06]);

  const watermarkX = useTransform(smoothX, [-1, 1], [-28, 28]);
  const watermarkY = useTransform(smoothY, [-1, 1], [-18, 18]);
  const watermarkRotateY = useTransform(smoothX, [-1, 1], [-5, 5]);
  const watermarkRotateX = useTransform(smoothY, [-1, 1], [3, -3]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const handleMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      mouseX.set(nx);
      mouseY.set(ny);
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [mouseX, mouseY]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F4F1EA]"
    >
      {/* Subtle Architectural Hairline Arch Lines */}
      <div className="absolute left-1/2 top-[54%] h-[540px] w-[1440px] max-w-[140vw] -translate-x-1/2 -translate-y-1/2 rounded-[100%] border border-[#E2DDD2]/80" />
      <div className="absolute left-1/2 top-[56%] h-[440px] w-[1120px] max-w-[115vw] -translate-x-1/2 -translate-y-1/2 rounded-[100%] border border-[#E6E0D4]" />

      {/* Monumental Debossed Warm Stone Kinetic Watermark Typography */}
      <div className="perspective-stage absolute inset-x-0 top-[21%] sm:top-[19%] flex items-center justify-center px-4 select-none">
        <motion.div
          style={{
            x: watermarkX,
            y: watermarkY,
            translateY: scrollShiftY,
            scale: scrollScale,
            rotateX: watermarkRotateX,
            rotateY: watermarkRotateY,
          }}
          className="chrome-watermark font-display text-center font-extrabold uppercase leading-[0.88] tracking-[-0.045em] whitespace-nowrap text-[clamp(3.25rem,13.5vw,13.5rem)] will-change-transform"
        >
          WANEY &amp; CO
        </motion.div>
      </div>
    </div>
  );
};
