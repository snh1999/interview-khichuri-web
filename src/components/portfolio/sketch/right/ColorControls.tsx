import type React from "react";
import { Button } from "@/components/ui/button.tsx";
import { useSketchBuilderStore } from "@/store/sketchBuilderStore";
import type { CanvasElement, ElementChanges, ThemeConfig } from "../types";
import type { MixedState } from "./constants";
import { toValidHex6 } from "./constants";

interface ColorControlsProps {
  activeElement: CanvasElement;
  strokeColorState: MixedState;
  fillColorState: MixedState;
  theme: ThemeConfig;
  themeSwatches: string[];
  updateSelected: (
    changes: ElementChanges,
    shouldRecordHistory?: boolean
  ) => void;
}

const formatColorState = (isMixed: boolean, color?: string) => {
  if (isMixed) {
    return "Mixed";
  }
  if (color === "transparent") {
    return "None";
  }
  return color ?? "";
};

export const ColorControls: React.FC<ColorControlsProps> = ({
  activeElement,
  strokeColorState,
  fillColorState,
  theme,
  themeSwatches,
  updateSelected,
}) => {
  const strokeColor = useSketchBuilderStore((s) => s.strokeColor);
  const setStrokeColor = useSketchBuilderStore((s) => s.setStrokeColor);
  const fillColor = useSketchBuilderStore((s) => s.fillColor);
  const setFillColor = useSketchBuilderStore((s) => s.setFillColor);
  const handleToggleStroke = () => {
    const next =
      activeElement.strokeColor === "transparent"
        ? theme.textColor || "var(--foreground)"
        : "transparent";
    updateSelected({ strokeColor: next });
    setStrokeColor(next);
  };
  const handleStrokeColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSelected({ strokeColor: e.target.value });
    setStrokeColor(e.target.value);
  };
  const handleToggleFill = () => {
    const next =
      activeElement.fillColor === "transparent"
        ? theme.surfaceColor || "#ffffff"
        : "transparent";
    updateSelected({ fillColor: next });
    setFillColor(next);
  };
  const handleFillColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSelected({ fillColor: e.target.value });
    setFillColor(e.target.value);
  };
  const applySwatch = (swatch: string) => {
    const changes = { strokeColor: swatch, fillColor: `${swatch}22` };
    updateSelected(changes);
    setStrokeColor(swatch);
    setFillColor(`${swatch}22`);
  };
  return (
    <div className="border-border space-y-3 border-t pt-2">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground text-xxs font-semibold tracking-wider uppercase">
          Stroke & Fill Colors
        </span>
        {strokeColorState.isMixed || fillColorState.isMixed ? (
          <span className="text-xxs font-mono text-amber-500">
            Mixed Colors
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="border-border bg-muted/30 space-y-1 rounded-xl border p-2">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs">Stroke</span>
            <Button
              className={`text-xxs rounded border ${
                activeElement.strokeColor === "transparent"
                  ? "border-destructive/30 bg-destructive/20 text-destructive font-semibold"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
              onClick={handleToggleStroke}
              variant="ghost"
            >
              {activeElement.strokeColor === "transparent" ? "None" : "Color"}
            </Button>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-muted-foreground text-xxs font-mono">
              {formatColorState(
                strokeColorState.isMixed,
                activeElement.strokeColor
              )}
            </span>
            <input
              className="h-6 w-6 cursor-pointer rounded-md border-0 bg-transparent"
              onChange={handleStrokeColorChange}
              type="color"
              value={toValidHex6(
                activeElement.strokeColor === "transparent"
                  ? "#000000"
                  : activeElement.strokeColor || strokeColor,
                "#000000"
              )}
            />
          </div>
        </div>

        <div className="border-border bg-muted/30 space-y-1 rounded-xl border p-2">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs">Fill</span>
            <Button
              className={`text-xxs rounded border ${
                activeElement.fillColor === "transparent"
                  ? "border-destructive/30 bg-destructive/20 text-destructive font-semibold"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
              onClick={handleToggleFill}
              variant="ghost"
            >
              {activeElement.fillColor === "transparent" ? "None" : "Color"}
            </Button>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-muted-foreground text-xxs font-mono">
              {formatColorState(
                fillColorState.isMixed,
                activeElement.fillColor
              )}
            </span>
            <input
              className="h-6 w-6 cursor-pointer rounded-md border-0 bg-transparent"
              onChange={handleFillColorChange}
              type="color"
              value={toValidHex6(
                activeElement.fillColor === "transparent"
                  ? "#ffffff"
                  : activeElement.fillColor || fillColor,
                "#ffffff"
              )}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-1 pt-1">
        {themeSwatches.slice(0, 12).map((c) => (
          <Button
            className="border-border/80 rounded-md border hover:scale-110"
            key={c}
            // biome-ignore lint/performance/noJsxPropsBind: inline handler closes over the mapped swatch color
            onClick={() => applySwatch(c)}
            size="icon-sm"
            style={{ backgroundColor: c }}
            title={c}
            type="button"
            variant="ghost"
          />
        ))}
      </div>
    </div>
  );
};
