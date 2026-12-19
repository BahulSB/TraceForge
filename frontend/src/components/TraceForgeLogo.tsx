import React from "react";

export const TraceForgeLogo: React.FC<{ size?: number; className?: string }> = ({ size = 36, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="TraceForge Logo">
    <path
      d="M28 4h8l1.6 6.2a22.5 22.5 0 0 1 5.4 2.2l5.7-3.1 5.7 5.7-3.1 5.7a22.5 22.5 0 0 1 2.2 5.4L60 28v8l-6.2 1.6a22.5 22.5 0 0 1-2.2 5.4l3.1 5.7-5.7 5.7-5.7-3.1a22.5 22.5 0 0 1-5.4 2.2L36 60h-8l-1.6-6.2a22.5 22.5 0 0 1-5.4-2.2l-5.7 3.1-5.7-5.7 3.1-5.7a22.5 22.5 0 0 1-2.2-5.4L4 36v-8l6.2-1.6a22.5 22.5 0 0 1 2.2-5.4l-3.1-5.7 5.7-5.7 5.7 3.1a22.5 22.5 0 0 1 5.4-2.2L28 4Z"
      stroke="#FB923C" strokeWidth="2.5" strokeLinejoin="round" fill="#171321"
    />
    <circle cx="32" cy="18" r="3.2" fill="#818CF8" />
    <circle cx="44" cy="39" r="3.2" fill="#FBBF24" />
    <circle cx="20" cy="39" r="3.2" fill="#FB923C" />
    <line x1="32" y1="18" x2="32" y2="32" stroke="#818CF8" strokeWidth="2" />
    <line x1="44" y1="39" x2="32" y2="32" stroke="#FBBF24" strokeWidth="2" />
    <line x1="20" y1="39" x2="32" y2="32" stroke="#FB923C" strokeWidth="2" />
    <polygon points="32,24 39,28 39,36 32,40 25,36 25,28" fill="#1E192E" stroke="#FBBF24" strokeWidth="2" />
    <circle cx="32" cy="32" r="3.5" fill="#818CF8" />
  </svg>
);
