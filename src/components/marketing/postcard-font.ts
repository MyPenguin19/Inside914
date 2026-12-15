import localFont from "next/font/local";

// Only the hero and sample postcard use the italic face.
export const postcardItalic = localFont({
  src: "../../assets/fonts/Fraunces-Italic-latin.woff2",
  style: "italic",
  weight: "100 900",
  variable: "--font-fraunces-italic",
  adjustFontFallback: false,
});
