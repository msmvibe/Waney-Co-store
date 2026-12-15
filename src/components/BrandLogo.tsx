import React from 'react';

interface BrandLogoProps {
  onClick?: () => void;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ onClick }) => {
  return (
    <a
      href="/"
      onClick={(e) => {
        if (onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01875F] rounded-lg py-1"
      aria-label="Waney & Co Store"
    >
      <img
        src="/assets/aistudio/image_b129cd7_4c6362fa.jpg"
        alt="Waney & Co Store"
        className="rounded-xl w-9 h-9 object-cover shrink-0"
      />
      <span className="text-[17px] font-semibold tracking-tight text-[#202124]">
        Waney &amp; Co Store
      </span>
    </a>
  );
};
