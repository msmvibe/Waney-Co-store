import React, { useState } from 'react';
import { Bot, Gamepad2, Globe, Monitor, Smartphone } from 'lucide-react';
import type { ProductCategory } from '../types/product';

interface AppIconProps {
  src: string;
  alt: string;
  category: ProductCategory;
  className?: string;
}

const CategoryFallbackIcon: Record<ProductCategory, React.FC<{ className?: string }>> = {
  'Mobile Apps': Smartphone,
  'PC Apps': Monitor,
  Games: Gamepad2,
  Websites: Globe,
  'Telegram Bots': Bot,
};

export const AppIcon: React.FC<AppIconProps> = ({
  src,
  alt,
  category,
  className = 'w-14 h-14 rounded-2xl',
}) => {
  const [hasError, setHasError] = useState(false);
  const FallbackIcon = CategoryFallbackIcon[category] ?? Smartphone;

  if (!src || hasError) {
    return (
      <div
        className={`${className} shrink-0 flex items-center justify-center bg-[#EFEBE2] border border-[#E2DDD2] text-[#78716C]`}
        aria-label={alt}
      >
        <FallbackIcon className="w-1/2 h-1/2" />
      </div>
    );
  }

  return (
    <div
      className={`${className} shrink-0 overflow-hidden bg-[#FBF9F5] border border-[#E2DDD2] shadow-[0_6px_16px_-8px_rgba(28,25,23,0.12)]`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
};
