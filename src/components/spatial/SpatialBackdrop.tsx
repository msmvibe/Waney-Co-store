import React, { useEffect } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { hexToRgba } from '../../utils/productAura';

interface SpatialBackdropProps {
  auraColor: string;
}

export const SpatialBackdrop: React.FC<SpatialBackdropProps> = ({ auraColor }) => {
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

  const primaryGlow = hexToRgba(auraColor, 0.28);
  const secondaryGlow = hexToRgba(auraColor, 0.14);
  const haloRingGlow = hexToRgba(auraColor, 0.19);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050507]"
    >
      {/* Volumetric Obsidian Space Base Gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 100% 75% at 50% 35%, #12131A 0%, #09090D 48%, #050507 100%)',
        }}
      />

      {/* Dynamic Product Aura Volumetric Spotlight (smoothly transitions with active app color) */}
      <div
        className="absolute left-1/2 top-[34%] h-[680px] w-[960px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[background,opacity] duration-700 ease-out will-change-transform"
        style={{
          background: `radial-gradient(ellipse at center, ${primaryGlow} 0%, ${secondaryGlow} 36%, rgba(5,5,7,0) 72%)`,
          filter: 'blur(42px)',
        }}
      />

      {/* Secondary Indigo Depth Rim Glow */}
      <div
        className="absolute left-1/2 top-[12%] h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-60 transition-[background] duration-700 ease-out"
        style={{
          background: `radial-gradient(ellipse at center, rgba(79, 70, 229, 0.16) 0%, ${haloRingGlow} 35%, rgba(5,5,7,0) 70%)`,
          filter: 'blur(64px)',
        }}
      />

      {/* Subtle Horizon Spatial Grid Floor */}
      <div className="spatial-grid-floor absolute inset-x-0 bottom-0 h-[56vh] opacity-65" />

      {/* Subtle Architectural Halo Arch Line */}
      <div className="absolute left-1/2 top-[54%] h-[540px] w-[1440px] max-w-[140vw] -translate-x-1/2 -translate-y-1/2 rounded-[100%] border border-white/[0.05] opacity-70" />
      <div
        className="absolute left-1/2 top-[56%] h-[440px] w-[1120px] max-w-[115vw] -translate-x-1/2 -translate-y-1/2 rounded-[100%] border transition-[border-color] duration-700 ease-out"
        style={{
          borderColor: hexToRgba(auraColor, 0.18),
        }}
      />

      {/* Monumental Glass-and-Chrome Kinetic Watermark Typography */}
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

      {/* Bottom Edge Obsidian Vignette */}
      <div
        className="absolute inset-x-0 bottom-0 h-44"
        style={{
          background:
            'linear-gradient(to top, #050507 0%, rgba(5, 5, 7, 0.65) 55%, rgba(5, 5, 7, 0) 100%)',
        }}
      />
    </div>
  );
};
