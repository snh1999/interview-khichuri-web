// biome-ignore-all lint/style/useNamingConvention: <>

import arimoItalic from "@fontsource/arimo/files/arimo-latin-400-italic.woff2";
import arimoRegular from "@fontsource/arimo/files/arimo-latin-400-normal.woff2";
import arimoBold from "@fontsource/arimo/files/arimo-latin-700-normal.woff2";
import carlitoItalic from "@fontsource/carlito/files/carlito-latin-400-italic.woff2";
import carlitoRegular from "@fontsource/carlito/files/carlito-latin-400-normal.woff2";
import carlitoBold from "@fontsource/carlito/files/carlito-latin-700-normal.woff2";
import crimsonProItalic from "@fontsource/crimson-pro/files/crimson-pro-latin-400-italic.woff2";
import crimsonProRegular from "@fontsource/crimson-pro/files/crimson-pro-latin-400-normal.woff2";
import crimsonProBold from "@fontsource/crimson-pro/files/crimson-pro-latin-700-normal.woff2";
import ebGaramondItalic from "@fontsource/eb-garamond/files/eb-garamond-latin-400-italic.woff2";
import ebGaramondRegular from "@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff2";
import ebGaramondBold from "@fontsource/eb-garamond/files/eb-garamond-latin-700-normal.woff2";
import ibmPlexItalic from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-italic.woff2";
import ibmPlexRegular from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2";
import ibmPlexBold from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-700-normal.woff2";
import interItalic from "@fontsource/inter/files/inter-latin-400-italic.woff2";
import interRegular from "@fontsource/inter/files/inter-latin-400-normal.woff2";
import interBold from "@fontsource/inter/files/inter-latin-700-normal.woff2";
import libertinusItalic from "@fontsource/libertinus-serif/files/libertinus-serif-latin-400-italic.woff2";
import libertinusRegular from "@fontsource/libertinus-serif/files/libertinus-serif-latin-400-normal.woff2";
import libertinusBold from "@fontsource/libertinus-serif/files/libertinus-serif-latin-700-normal.woff2";
import loraItalic from "@fontsource/lora/files/lora-latin-400-italic.woff2";
import loraRegular from "@fontsource/lora/files/lora-latin-400-normal.woff2";
import loraBold from "@fontsource/lora/files/lora-latin-700-normal.woff2";
import merriweatherItalic from "@fontsource/merriweather/files/merriweather-latin-400-italic.woff2";
import merriweatherRegular from "@fontsource/merriweather/files/merriweather-latin-400-normal.woff2";
import merriweatherBold from "@fontsource/merriweather/files/merriweather-latin-700-normal.woff2";
import notoSansItalic from "@fontsource/noto-sans/files/noto-sans-latin-400-italic.woff2";
import notoSansRegular from "@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff2";
import notoSansBold from "@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff2";
import notoSerifItalic from "@fontsource/noto-serif/files/noto-serif-latin-400-italic.woff2";
import notoSerifRegular from "@fontsource/noto-serif/files/noto-serif-latin-400-normal.woff2";
import notoSerifBold from "@fontsource/noto-serif/files/noto-serif-latin-700-normal.woff2";
import publicSansItalic from "@fontsource/public-sans/files/public-sans-latin-400-italic.woff2";
import publicSansRegular from "@fontsource/public-sans/files/public-sans-latin-400-normal.woff2";
import publicSansBold from "@fontsource/public-sans/files/public-sans-latin-700-normal.woff2";
import sourceSansItalic from "@fontsource/source-sans-3/files/source-sans-3-latin-400-italic.woff2";
import sourceSansRegular from "@fontsource/source-sans-3/files/source-sans-3-latin-400-normal.woff2";
import sourceSansBold from "@fontsource/source-sans-3/files/source-sans-3-latin-700-normal.woff2";
import sourceSerifItalic from "@fontsource/source-serif-4/files/source-serif-4-latin-400-italic.woff2";
import sourceSerifRegular from "@fontsource/source-serif-4/files/source-serif-4-latin-400-normal.woff2";
import sourceSerifBold from "@fontsource/source-serif-4/files/source-serif-4-latin-700-normal.woff2";
import tinosItalic from "@fontsource/tinos/files/tinos-latin-400-italic.woff2";
import tinosRegular from "@fontsource/tinos/files/tinos-latin-400-normal.woff2";
import tinosBold from "@fontsource/tinos/files/tinos-latin-700-normal.woff2";
import { Font } from "@react-pdf/renderer";

export const FONT_FAMILIES = {
  Carlito: { category: "sans" }, // Calibri
  Arimo: { category: "sans" }, // Arial
  "Noto Sans": { category: "sans" }, // Verdana
  Inter: { category: "sans" },
  "IBM Plex Sans": { category: "sans" },
  "Source Sans 3": { category: "sans" },
  "Public Sans": { category: "sans" },

  Garamond: { category: "serif" },
  "Noto Serif": { category: "serif" }, // Georgia
  Lora: { category: "serif" },
  Merriweather: { category: "serif" },
  Libertinus: { category: "serif" }, // Cambria
  Tinos: { category: "serif" }, // Times New Roman
  "Crimson Pro": { category: "serif" },
  "Source Serif 4": { category: "serif" },
} as const;

export type TFontFamily = keyof typeof FONT_FAMILIES;

let registered = false;

export function registerPdfFonts() {
  if (registered) {
    return;
  }
  registered = true;

  Font.register({
    family: "Carlito",
    fonts: [
      { src: carlitoRegular, fontWeight: 400 },
      { src: carlitoBold, fontWeight: 700 },
      { src: carlitoItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Arimo",
    fonts: [
      { src: arimoRegular, fontWeight: 400 },
      { src: arimoBold, fontWeight: 700 },
      { src: arimoItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Noto Sans",
    fonts: [
      { src: notoSansRegular, fontWeight: 400 },
      { src: notoSansBold, fontWeight: 700 },
      { src: notoSansItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Inter",
    fonts: [
      { src: interRegular, fontWeight: 400 },
      { src: interBold, fontWeight: 700 },
      { src: interItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "IBM Plex Sans",
    fonts: [
      { src: ibmPlexRegular, fontWeight: 400 },
      { src: ibmPlexBold, fontWeight: 700 },
      { src: ibmPlexItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Source Sans 3",
    fonts: [
      { src: sourceSansRegular, fontWeight: 400 },
      { src: sourceSansBold, fontWeight: 700 },
      { src: sourceSansItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Source Serif 4",
    fonts: [
      { src: sourceSerifRegular, fontWeight: 400 },
      { src: sourceSerifBold, fontWeight: 700 },
      { src: sourceSerifItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Garamond",
    fonts: [
      { src: ebGaramondRegular, fontWeight: 400 },
      { src: ebGaramondBold, fontWeight: 700 },
      { src: ebGaramondItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Noto Serif",
    fonts: [
      { src: notoSerifRegular, fontWeight: 400 },
      { src: notoSerifBold, fontWeight: 700 },
      { src: notoSerifItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Libertinus",
    fonts: [
      { src: libertinusRegular, fontWeight: 400 },
      { src: libertinusBold, fontWeight: 700 },
      { src: libertinusItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Lora",
    fonts: [
      { src: loraRegular, fontWeight: 400 },
      { src: loraBold, fontWeight: 700 },
      { src: loraItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Merriweather",
    fonts: [
      { src: merriweatherRegular, fontWeight: 400 },
      { src: merriweatherBold, fontWeight: 700 },
      { src: merriweatherItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });

  Font.register({
    family: "Tinos",
    fonts: [
      { src: tinosRegular, fontWeight: 400 },
      { src: tinosBold, fontWeight: 700 },
      { src: tinosItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });
  Font.register({
    family: "Public Sans",
    fonts: [
      { src: publicSansRegular, fontWeight: 400 },
      { src: publicSansBold, fontWeight: 700 },
      { src: publicSansItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });
  Font.register({
    family: "Crimson Pro",
    fonts: [
      { src: crimsonProRegular, fontWeight: 400 },
      { src: crimsonProBold, fontWeight: 700 },
      { src: crimsonProItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });
}

registerPdfFonts();
