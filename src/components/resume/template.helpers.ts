import type { PdfSettings } from "@/components/resume/PDFAdapter.tsx";
import { DEFAULT_PDF_SETTINGS } from "@/components/resume/PDFAdapter.tsx";
import type { ISectionConfig } from "@/store/resumeStore.ts";
import {
  DEFAULT_SECTION_CONFIGS,
  useResumeStore,
} from "@/store/resumeStore.ts";
import type { TTemplateKey } from "./template-registry.ts";
import { resolveTemplateEntry } from "./template-registry.ts";

export function useTemplateSections(
  templateId: TTemplateKey
): ISectionConfig[] {
  const stored = useResumeStore((state) => state.sections[templateId]);
  const { config } = resolveTemplateEntry(templateId);
  return stored ?? config.sections ?? DEFAULT_SECTION_CONFIGS;
}

export function useTemplatePdfSettings(
  templateId: TTemplateKey,
  overrides: Partial<PdfSettings>
): PdfSettings {
  const { config } = resolveTemplateEntry(templateId);
  return { ...DEFAULT_PDF_SETTINGS, ...config.pdfSettings, ...overrides };
}
