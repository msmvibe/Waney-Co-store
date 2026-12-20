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
      aria-label="CoStore"
    >
      <img
        src="/assets/aistudio/a_clean_vector_style_logo_ish_image_on_a_black_bac_d3696d6a.png"
        alt="CoStore"
        className="rounded-xl bg-white w-9 h-9 object-cover shrink-0"
      />
      <span className="text-[17px] font-semibold tracking-tight text-[#202124]">
        CoStore
      </span>
    </a>
  );
};
