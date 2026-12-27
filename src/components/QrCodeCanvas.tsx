"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrCodeCanvasProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  className?: string;
}

export function QrCodeCanvas({
  value,
  size = 200,
  fgColor = "#141210",
  bgColor = "#FFFFFF",
  className = "",
}: QrCodeCanvasProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toString(value, {
      type: "svg",
      margin: 1,
      width: size,
      errorCorrectionLevel: "H",
      color: {
        dark: fgColor,
        light: bgColor,
      },
    })
      .then((svg) => {
        if (active) setSvgMarkup(svg);
      })
      .catch(() => {
        if (active) setSvgMarkup("");
      });
    return () => {
      active = false;
    };
  }, [value, size, fgColor, bgColor]);

  if (!svgMarkup) {
    return (
      <div
        className={`animate-pulse rounded-lg ${className}`}
        style={{ width: size, height: size, backgroundColor: bgColor }}
      />
    );
  }

  return (
    <div
      className={`inline-block overflow-hidden ${className}`}
      style={{ width: size, height: size }}
      aria-label={`QR kod: ${value}`}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
}
