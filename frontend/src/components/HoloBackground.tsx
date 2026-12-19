import React from "react";

/**
 * Subtle translucent holographic background with industrial nuts, hex bolts,
 * gears, and washers floating gently behind the dashboard content.
 */
export const HoloBackground: React.FC = () => (
  <div
    className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    aria-hidden="true"
  >
    {/* Top-right large holographic gear */}
    <svg
      className="tf-holo-spin absolute -right-16 -top-12 h-72 w-72 opacity-[0.09]"
      viewBox="0 0 120 120"
      fill="none"
    >
      <path
        d="M52 10h16l3 12a38 38 0 0 1 10 4l11-6 11 11-6 11a38 38 0 0 1 4 10l12 3v16l-12 3a38 38 0 0 1-4 10l6 11-11 11-11-6a38 38 0 0 1-10 4l-3 12H52l-3-12a38 38 0 0 1-10-4l-11 6-11-11 6-11a38 38 0 0 1-4-10L7 68V52l12-3a38 38 0 0 1 4-10l-6-11 11-11 11 6a38 38 0 0 1 10-4l3-12Z"
        stroke="#F59E0B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="60" r="22" stroke="#818CF8" strokeWidth="1.5" strokeDasharray="4 4" />
      <circle cx="60" cy="60" r="10" stroke="#FBBF24" strokeWidth="1.5" />
    </svg>

    {/* Left floating hex nut hologram */}
    <svg
      className="tf-holo-float absolute left-[4%] top-[24%] h-28 w-28 opacity-[0.13]"
      viewBox="0 0 100 100"
      fill="none"
    >
      <polygon
        points="50,8 88,29 88,71 50,92 12,71 12,29"
        stroke="#FB923C"
        strokeWidth="2"
        fill="rgba(251, 146, 60, 0.05)"
      />
      <polygon
        points="50,18 79,34 79,66 50,82 21,66 21,34"
        stroke="#FDE68A"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <circle cx="50" cy="50" r="18" stroke="#FB923C" strokeWidth="2" />
      <circle cx="50" cy="50" r="13" stroke="#818CF8" strokeWidth="1" strokeDasharray="2 3" />
    </svg>

    {/* Bottom-right floating bolt hologram */}
    <svg
      className="tf-holo-float-slow absolute bottom-[12%] right-[7%] h-36 w-36 opacity-[0.12]"
      viewBox="0 0 120 120"
      fill="none"
    >
      {/* Bolt head */}
      <polygon
        points="24,22 44,12 64,22 64,42 44,52 24,42"
        stroke="#818CF8"
        strokeWidth="2"
        fill="rgba(129, 140, 248, 0.06)"
      />
      {/* Threaded shaft */}
      <path
        d="M44 52L76 84M56 46L88 78M32 58L64 90"
        stroke="#F59E0B"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <line x1="54" y1="62" x2="70" y2="54" stroke="#FDE68A" strokeWidth="1.4" />
      <line x1="61" y1="69" x2="77" y2="61" stroke="#FDE68A" strokeWidth="1.4" />
      <line x1="68" y1="76" x2="84" y2="68" stroke="#FDE68A" strokeWidth="1.4" />
      <line x1="75" y1="83" x2="91" y2="75" stroke="#FDE68A" strokeWidth="1.4" />
      <circle cx="78" cy="86" r="10" stroke="#818CF8" strokeWidth="1.2" strokeDasharray="3 3" />
    </svg>

    {/* Bottom-left small spinning gear */}
    <svg
      className="tf-holo-spin-rev absolute -bottom-10 left-[12%] h-44 w-44 opacity-[0.08]"
      viewBox="0 0 100 100"
      fill="none"
    >
      <circle cx="50" cy="50" r="34" stroke="#818CF8" strokeWidth="1.8" strokeDasharray="8 6" />
      <circle cx="50" cy="50" r="22" stroke="#FB923C" strokeWidth="1.5" />
      <polygon
        points="50,36 62,43 62,57 50,64 38,57 38,43"
        stroke="#FDE68A"
        strokeWidth="1.5"
      />
    </svg>

    {/* Mid-right subtle washer */}
    <svg
      className="tf-holo-float absolute right-[24%] top-[46%] h-20 w-20 opacity-[0.1]"
      viewBox="0 0 80 80"
      fill="none"
    >
      <circle cx="40" cy="40" r="30" stroke="#FBBF24" strokeWidth="2" />
      <circle cx="40" cy="40" r="16" stroke="#818CF8" strokeWidth="1.5" />
      <circle cx="40" cy="40" r="23" stroke="#FDE68A" strokeWidth="0.9" strokeDasharray="3 4" />
    </svg>
  </div>
);
