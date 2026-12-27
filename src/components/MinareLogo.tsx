import React from "react";

interface MinareLogoProps {
  className?: string;
  compact?: boolean;
  tone?: "dark" | "light";
}

export function MinareLogo({
  className = "",
  compact = false,
  tone = "dark",
}: MinareLogoProps) {
  const stroke = tone === "dark" ? "#141210" : "#F5F1E8";
  const accent = "#B08448";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="26"
        height="30"
        viewBox="0 0 26 30"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Finial crown point */}
        <circle cx="13" cy="2.5" r="1.6" fill={accent} />
        <path d="M13 4.5V7.5" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
        {/* Architectural spire & slender minaret arch */}
        <path
          d="M13 7.5C9.4 10.2 8 13 8 16.5V27.5H18V16.5C18 13 16.6 10.2 13 7.5Z"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Balcony gallery band (şerefe) */}
        <path d="M5.5 17.5H20.5" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
        {/* Inner tall portal */}
        <path
          d="M11 27.5V22.2C11 21 11.9 20.1 13 20.1C14.1 20.1 15 21 15 22.2V27.5"
          stroke={stroke}
          strokeWidth="1.35"
        />
      </svg>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className="font-serif-editorial text-[22px] font-semibold tracking-[0.22em]"
            style={{ color: stroke }}
          >
            MİNARE
          </span>
        </span>
      )}
    </span>
  );
}
