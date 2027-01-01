import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { generateSafeId } from "@/lib/utils";
import {
  useCurrentPortfolio,
  useSketchBuilderStore,
} from "@/store/sketchBuilderStore";
import { CanvasPageBanner } from "./CanvasPageBanner";
import { CanvasEmptyState } from "./canvas/CanvasEmptyState";
import { DrawingPreview } from "./canvas/DrawingPreview";
import { ElementShape } from "./canvas/ElementShape";
import type { ElementUpdate } from "./canvas/gestures";
import {
  applyWheelGesture,
  buildDragChildrenMap,
  createToolElement,
  finalizeDrawing,
  getDragUpdates,
  getFrameAdoptionUpdates,
  getMarqueeSelection,
  getResizeChanges,
  offsetElementChanges,
  updateDrawingElement,
} from "./canvas/gestures";
import { InlineTextEditor } from "./canvas/InlineTextEditor";
import { SelectionHandles } from "./canvas/SelectionHandles";
import { SelectionMarquee } from "./canvas/SelectionMarquee";
import { Toolbar } from "./Toolbar";
import type {
  CanvasElement,
  FrameElement,
  Point,
  StampElement,
  TextElement,
} from "./types";
import {
  getEffectiveElementStateMap,
  getLockedElementIds,
  isElementContainedInFrame,
} from "./utils/containment";

export const Canvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const isHandlingMouseUpRef = useRef(false);
  const dragRafRef = useRef<number | null>(null);
  const pendingUpdatesRef = useRef<ElementUpdate[] | null>(null);

  // Granular store selectors to prevent re-renders when other slices change
  const currentTool = useSketchBuilderStore((s) => s.currentTool);
  const setCurrentTool = useSketchBuilderStore((s) => s.setCurrentTool);
  const selectedStamp = useSketchBuilderStore((s) => s.selectedStamp);
  const strokeColor = useSketchBuilderStore((s) => s.strokeColor);
  const fillColor = useSketchBuilderStore((s) => s.fillColor);
  const strokeWidth = useSketchBuilderStore((s) => s.strokeWidth);
  const opacity = useSketchBuilderStore((s) => s.opacity);
  const fontSize = useSketchBuilderStore((s) => s.fontSize);
  const cornerRadius = useSketchBuilderStore((s) => s.cornerRadius);
  const roughness = useSketchBuilderStore((s) => s.roughness);
  const setCanvasSize = useSketchBuilderStore((s) => s.setCanvasSize);
  const selectedElementIds = useSketchBuilderStore((s) => s.selectedElementIds);
  const selectElements = useSketchBuilderStore((s) => s.selectElements);
  const toggleElementSelection = useSketchBuilderStore(
    (s) => s.toggleElementSelection
  );
  const clearSelection = useSketchBuilderStore((s) => s.clearSelection);
  const addElement = useSketchBuilderStore((s) => s.addElement);
  const deleteElement = useSketchBuilderStore((s) => s.deleteElement);
  const updateElement = useSketchBuilderStore((s) => s.updateElement);
  const updateElements = useSketchBuilderStore((s) => s.updateElements);
  const deleteSelectedElements = useSketchBuilderStore(
    (s) => s.deleteSelectedElements
  );
  const duplicateSelectedElements = useSketchBuilderStore(
    (s) => s.duplicateSelectedElements
  );
  const copySelectedElements = useSketchBuilderStore(
    (s) => s.copySelectedElements
  );
  const pasteElements = useSketchBuilderStore((s) => s.pasteElements);
  const reorderElements = useSketchBuilderStore((s) => s.reorderElements);
  const recordHistory = useSketchBuilderStore((s) => s.recordHistory);
  const undo = useSketchBuilderStore((s) => s.undo);
  const redo = useSketchBuilderStore((s) => s.redo);
  const setViewport = useSketchBuilderStore((s) => s.setViewport);

  const currentPortfolio = useCurrentPortfolio();
  const { elements } = currentPortfolio;

  // Local active viewport state for 60fps panning & zooming without triggering store subscriber churn
  const [activeViewport, setActiveViewport] = useState(
    currentPortfolio.viewport
  );
  const activeViewportRef = useRef(activeViewport);
  activeViewportRef.current = activeViewport;

  const debouncedPersistViewport = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const persistViewport = useCallback(
    (vp: { x: number; y: number; zoom: number }) => {
      if (debouncedPersistViewport.current) {
        clearTimeout(debouncedPersistViewport.current);
      }
      debouncedPersistViewport.current = setTimeout(() => {
        setViewport(vp);
      }, 300);
    },
    [setViewport]
  );

  // Sync external store viewport updates (portfolio switch, zoom buttons)
  useEffect(() => {
    // Cancel any pending debounced write from local gestures (e.g. wheel/pan)
    // to prevent clobbering external updates (navbar buttons or portfolio switch) with stale viewport snapshots
    if (debouncedPersistViewport.current) {
      clearTimeout(debouncedPersistViewport.current);
      debouncedPersistViewport.current = null;
    }
    setActiveViewport(currentPortfolio.viewport);

    return () => {
      if (debouncedPersistViewport.current) {
        clearTimeout(debouncedPersistViewport.current);
        debouncedPersistViewport.current = null;
      }
    };
  }, [
    currentPortfolio.viewport.x,
    currentPortfolio.viewport.y,
    currentPortfolio.viewport.zoom,
    currentPortfolio.viewport,
  ]);

  const [isPanning, setIsPanning] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDraggingElements, setIsDraggingElements] = useState(false);
  const [hasMovedDuringDrag, setHasMovedDuringDrag] = useState(false);
  const [isResizing, setIsResizing] = useState<string | null>(null);
  const [dragStartPoint, setDragStartPoint] = useState<Point>({ x: 0, y: 0 });
  const dragChildrenMapRef = useRef<Map<string, string[]>>(new Map());
  // Element positions captured at drag start. Computing moves against the live
  // store is unsafe: updates are RAF-throttled, so between a move and its flush
  // the store base is stale while the pointer keeps advancing, and deltas would
  // compound wrongly. A fixed base + fixed origin makes moves absolute.
  const dragBaseRef = useRef<Map<string, CanvasElement>>(new Map());
  const marqueeInitialSelectionRef = useRef<string[]>([]);
  const [currentDrawingElement, setCurrentDrawingElement] =
    useState<CanvasElement | null>(null);
  const [selectionBox, setSelectionBox] = useState<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  } | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editTextValue, setEditTextValue] = useState("");

  const screenToWorld = useCallback(
    (screenX: number, screenY: number): Point => {
      if (!containerRef.current) {
        return { x: screenX, y: screenY };
      }
      const rect = containerRef.current.getBoundingClientRect();
      const x = (screenX - rect.left - activeViewport.x) / activeViewport.zoom;
      const y = (screenY - rect.top - activeViewport.y) / activeViewport.zoom;
      return { x, y };
    },
    [activeViewport]
  );

  // Keyboard nudge: move selected elements (plus children of selected frames) by a delta.
  const moveSelectionBy = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: keyboard-nudge helper; bounded frame/child scan is intentional
    (dx: number, dy: number) => {
      if (dx === 0 && dy === 0) {
        return;
      }
      const selectedIds = new Set(selectedElementIds);
      const idsToMove = new Set(selectedElementIds);
      const lockedIds = getLockedElementIds(elements);

      for (const frame of elements) {
        if (frame.type !== "frame" || !selectedIds.has(frame.id)) {
          continue;
        }
        for (const child of elements) {
          if (child.id === frame.id || idsToMove.has(child.id)) {
            continue;
          }
          if (isElementContainedInFrame(child, frame as FrameElement)) {
            idsToMove.add(child.id);
          }
        }
      }

      const updates = elements
        .filter((el) => idsToMove.has(el.id) && !lockedIds.has(el.id))
        .map((el) => ({
          id: el.id,
          changes: offsetElementChanges(el, dx, dy),
        }));

      if (updates.length === 0) {
        return;
      }
      recordHistory();
      updateElements(updates);
    },
    [elements, selectedElementIds, recordHistory, updateElements]
  );

  useHotkeys("v", () => setCurrentTool("select"), { enableOnFormTags: false });
  useHotkeys("h", () => setCurrentTool("hand"), { enableOnFormTags: false });
  // TODO: remove after user review confirmation - pen code not needed
  // useHotkeys('p', () => setCurrentTool('pen'), { enableOnFormTags: false });
  useHotkeys("r", () => setCurrentTool("rectangle"), {
    enableOnFormTags: false,
  });
  useHotkeys("o", () => setCurrentTool("ellipse"), { enableOnFormTags: false });
  useHotkeys("l", () => setCurrentTool("line"), { enableOnFormTags: false });
  useHotkeys("a", () => setCurrentTool("arrow"), { enableOnFormTags: false });
  useHotkeys("t", () => setCurrentTool("text"), { enableOnFormTags: false });
  useHotkeys("s", () => setCurrentTool("stamp"), { enableOnFormTags: false });
  useHotkeys("e", () => setCurrentTool("eraser"), { enableOnFormTags: false });
  useHotkeys(
    "mod+c",
    (e) => {
      e.preventDefault();
      copySelectedElements();
    },
    { enableOnFormTags: false }
  );
  useHotkeys(
    "mod+v",
    (e) => {
      e.preventDefault();
      pasteElements();
    },
    { enableOnFormTags: false }
  );
  useHotkeys(
    "mod+d",
    (e) => {
      e.preventDefault();
      duplicateSelectedElements();
    },
    { enableOnFormTags: false }
  );
  useHotkeys(
    "mod+]",
    (e) => {
      e.preventDefault();
      if (selectedElementIds.length > 0) {
        reorderElements(selectedElementIds, "up");
      }
    },
    { enableOnFormTags: false }
  );
  useHotkeys(
    "mod+[",
    (e) => {
      e.preventDefault();
      if (selectedElementIds.length > 0) {
        reorderElements(selectedElementIds, "down");
      }
    },
    { enableOnFormTags: false }
  );
  useHotkeys(
    "mod+z",
    (e) => {
      e.preventDefault();
      undo();
    },
    { enableOnFormTags: false }
  );
  useHotkeys(
    ["mod+shift+z", "mod+y"],
    (e) => {
      e.preventDefault();
      redo();
    },
    { enableOnFormTags: false }
  );
  useHotkeys(
    "mod+a",
    (e) => {
      e.preventDefault();
      selectElements(elements.map((el) => el.id));
    },
    { enableOnFormTags: false }
  );
  useHotkeys(["backspace", "delete"], () => deleteSelectedElements(), {
    enableOnFormTags: false,
  });
  useHotkeys(
    ["up", "down", "left", "right"],
    (e) => {
      if (selectedElementIds.length === 0) {
        return;
      }
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowLeft") {
        dx = -step;
      } else if (e.key === "ArrowRight") {
        dx = step;
      } else if (e.key === "ArrowUp") {
        dy = -step;
      } else if (e.key === "ArrowDown") {
        dy = step;
      }
      moveSelectionBy(dx, dy);
    },
    { enableOnFormTags: false, ignoreModifiers: true }
  );
  useHotkeys(
    "escape",
    () => {
      clearSelection();
      setEditingTextId(null);
      setCurrentTool("select");
    },
    { enableOnFormTags: false }
  );

  const handleMouseDown = (e: React.MouseEvent) => {
    if (editingTextId) {
      return;
    }

    const worldPoint = screenToWorld(e.clientX, e.clientY);
    setDragStartPoint(worldPoint);

    // Pan canvas with middle mouse or hand tool
    if (e.button === 1 || currentTool === "hand") {
      e.preventDefault();
      setIsPanning(true);
      return;
    }

    const placement = createToolElement(
      currentTool,
      generateSafeId("el"),
      worldPoint,
      {
        strokeColor,
        fillColor,
        strokeWidth,
        opacity,
        fontSize,
        cornerRadius,
        roughness,
        selectedStamp,
      },
      elements
    );
    if (placement) {
      if (placement.mode === "place") {
        addElement(placement.element);
        selectElements([placement.element.id]);
        setCurrentTool("select");
      } else {
        setIsDrawing(true);
        setCurrentDrawingElement(placement.element);
      }
      return;
    }

    if (currentTool === "select") {
      marqueeInitialSelectionRef.current = e.shiftKey ? selectedElementIds : [];
      if (!e.shiftKey) {
        clearSelection();
      }
      setSelectionBox({
        startX: worldPoint.x,
        startY: worldPoint.y,
        endX: worldPoint.x,
        endY: worldPoint.y,
      });
    }
  };

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: pointer-mode dispatch; each branch delegates its rules to gestures.ts
  const handleMouseMove = (e: React.MouseEvent) => {
    // Pan viewport at 60fps locally without store serialization bottleneck
    if (isPanning) {
      const nextVp = {
        ...activeViewportRef.current,
        x: activeViewportRef.current.x + e.movementX,
        y: activeViewportRef.current.y + e.movementY,
      };
      setActiveViewport(nextVp);
      return;
    }

    const worldPoint = screenToWorld(e.clientX, e.clientY);

    if (isDrawing && currentDrawingElement) {
      const next = updateDrawingElement(
        currentDrawingElement,
        dragStartPoint,
        worldPoint
      );
      if (next !== currentDrawingElement) {
        setCurrentDrawingElement(next);
      }
      return;
    }

    if (isDraggingElements && selectedElementIds.length > 0) {
      const dx = worldPoint.x - dragStartPoint.x;
      const dy = worldPoint.y - dragStartPoint.y;

      if ((dx !== 0 || dy !== 0) && !hasMovedDuringDrag) {
        recordHistory();
        setHasMovedDuringDrag(true);
      }

      const updates = getDragUpdates(
        selectedElementIds,
        dragBaseRef.current,
        dragChildrenMapRef.current,
        dx,
        dy
      );

      // Throttle store updates to display refresh rate
      pendingUpdatesRef.current = updates;
      if (!dragRafRef.current) {
        dragRafRef.current = requestAnimationFrame(() => {
          dragRafRef.current = null;
          if (pendingUpdatesRef.current) {
            updateElements(pendingUpdatesRef.current);
            pendingUpdatesRef.current = null;
          }
        });
      }

      return;
    }

    if (isResizing && selectedElementIds.length === 1) {
      const el = elements.find(
        (element) => element.id === selectedElementIds[0]
      );
      if (el) {
        pendingUpdatesRef.current = [
          {
            id: el.id,
            changes: getResizeChanges(el, isResizing, worldPoint),
          },
        ];
        if (!dragRafRef.current) {
          dragRafRef.current = requestAnimationFrame(() => {
            dragRafRef.current = null;
            if (pendingUpdatesRef.current) {
              updateElements(pendingUpdatesRef.current);
              pendingUpdatesRef.current = null;
            }
          });
        }
      }
      return;
    }

    // Marquee Selection Box - transient local update without store spamming per move
    if (selectionBox) {
      setSelectionBox({
        ...selectionBox,
        endX: worldPoint.x,
        endY: worldPoint.y,
      });
    }
  };

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: verbatim source function; complexity acceptable at this boundary
  const handleMouseUp = useCallback(() => {
    // biome-ignore lint/suspicious/noUnnecessaryConditions: guarded by prior checks or casts; biome cannot see the runtime narrowing
    if (isHandlingMouseUpRef.current) {
      return;
    }
    isHandlingMouseUpRef.current = true;

    try {
      // Flush any pending RAF updates immediately on pointer up
      if (dragRafRef.current) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
      if (pendingUpdatesRef.current) {
        updateElements(pendingUpdatesRef.current);
        pendingUpdatesRef.current = null;
      }

      if (isPanning) {
        setIsPanning(false);
        setViewport(activeViewportRef.current);
      }

      if (isDrawing && currentDrawingElement) {
        const finalized = finalizeDrawing(currentDrawingElement);
        if (finalized) {
          addElement(finalized);
        }
        setCurrentDrawingElement(null);
        setIsDrawing(false);
        setCurrentTool("select");
      }

      if (isDraggingElements) {
        setIsDraggingElements(false);
        setHasMovedDuringDrag(false);
      }
      if (isResizing) {
        setIsResizing(null);
      }

      // Commit marquee selection once on mouse up
      if (selectionBox) {
        const selected = getMarqueeSelection(
          elements,
          selectionBox,
          marqueeInitialSelectionRef.current
        );
        if (selected) {
          selectElements(selected);
        }
        setSelectionBox(null);
      }
    } finally {
      setTimeout(() => {
        isHandlingMouseUpRef.current = false;
      }, 50);
    }
  }, [
    isPanning,
    isDrawing,
    currentDrawingElement,
    addElement,
    setCurrentTool,
    isDraggingElements,
    isResizing,
    selectionBox,
    setViewport,
    updateElements,
    selectElements,
    elements,
  ]);

  // Window-level safety listener: release drags/draws if pointer leaves canvas
  useEffect(() => {
    const handleWindowPointerUp = () => {
      if (
        isPanning ||
        isDrawing ||
        isDraggingElements ||
        isResizing ||
        selectionBox
      ) {
        handleMouseUp();
      }
    };
    window.addEventListener("pointerup", handleWindowPointerUp);
    return () => {
      window.removeEventListener("pointerup", handleWindowPointerUp);
    };
  }, [
    isPanning,
    isDrawing,
    isDraggingElements,
    isResizing,
    selectionBox,
    handleMouseUp,
  ]);

  // Non-passive Wheel Listener for Canvas Zoom and Pan (bound once)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const nextVp = applyWheelGesture(
        activeViewportRef.current,
        container.getBoundingClientRect(),
        e
      );
      setActiveViewport(nextVp);
      persistViewport(nextVp);
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      container.removeEventListener("wheel", handleWheel);
    };
  }, [persistViewport]);

  // Keep the store's canvas size current so centering/focus math uses the real
  // flex slot (between the sidebars) instead of a hardcoded window offset.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const update = () => {
      setCanvasSize({
        width: container.clientWidth,
        height: container.clientHeight,
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [setCanvasSize]);

  const handleElementDoubleClick = (el: CanvasElement) => {
    if (getLockedElementIds(elements).has(el.id)) {
      return;
    }
    if (el.type === "text") {
      setEditingTextId(el.id);
      setEditTextValue((el as TextElement).text || "");
    } else if (el.type === "stamp") {
      setEditingTextId(el.id);
      setEditTextValue((el as StampElement).label || "");
    }
    // Skip frames - editing is handled inline in CanvasPageBanner
  };

  const handleSaveText = () => {
    if (editingTextId) {
      recordHistory();
      const value = editTextValue.trim();
      const target = elements.find((e) => e.id === editingTextId);
      if (target?.type === "text") {
        updateElement(editingTextId, { text: value });
      } else if (target?.type === "stamp") {
        updateElement(editingTextId, { label: value });
      } else if (target?.type === "frame") {
        updateElement(editingTextId, { title: value });
      }
      setEditingTextId(null);
    }
  };

  const handleCancelTextEdit = useCallback(() => setEditingTextId(null), []);

  // Start resizing a selected element (frame handles also adopt contained children)
  const handleResizeStart = useCallback(
    (el: CanvasElement, pos: string) => {
      const updates = getFrameAdoptionUpdates(elements, el);
      if (updates.length > 0) {
        updateElements(updates);
      }
      recordHistory();
      setIsResizing(pos);
    },
    [elements, updateElements, recordHistory]
  );

  const frameElements = useMemo(
    () => elements.filter((el) => el.type === "frame") as FrameElement[],
    [elements]
  );

  const selectedSet = useMemo(
    () => new Set(selectedElementIds),
    [selectedElementIds]
  );

  const elementStateById = useMemo(
    () => getEffectiveElementStateMap(elements),
    [elements]
  );

  // Artboard frames always paint beneath their contents; only the order among
  // non-frame elements (and among frames) follows the stored array order.
  const orderedElements = useMemo(() => {
    const frames = elements.filter((el) => el.type === "frame");
    const others = elements.filter((el) => el.type !== "frame");
    return [...frames, ...others];
  }, [elements]);
  const handlePreventAuxClick = (e: React.MouseEvent) => e.preventDefault();
  const getCursorClass = () => {
    if (currentTool === "hand" || isPanning) {
      return "cursor-grab active:cursor-grabbing";
    }
    if (currentTool === "eraser") {
      return "cursor-crosshair";
    }
    return "cursor-default";
  };

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: raw pointer surface or wrapper containing nested controls; no semantic HTML equivalent
    // biome-ignore lint/a11y/noStaticElementInteractions: raw pointer surface or wrapper containing nested controls; no semantic HTML equivalent
    <div
      className={`bg-muted/30 relative h-full w-full overflow-hidden select-none ${getCursorClass()}`}
      onAuxClick={handlePreventAuxClick}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      ref={containerRef}
    >
      <Toolbar />

      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        ref={svgRef}
        role="img"
      >
        <title>Design canvas</title>
        <defs>
          <pattern
            height={32 * activeViewport.zoom}
            id="dot-grid"
            patternTransform={`translate(${activeViewport.x}, ${activeViewport.y})`}
            patternUnits="userSpaceOnUse"
            width={32 * activeViewport.zoom}
          >
            <circle
              className="fill-muted-foreground/30"
              cx={2 * activeViewport.zoom}
              cy={2 * activeViewport.zoom}
              r={activeViewport.zoom}
            />
          </pattern>
        </defs>

        <rect fill="url(#dot-grid)" height="100%" width="100%" />

        <g
          transform={`translate(${activeViewport.x}, ${activeViewport.y}) scale(${activeViewport.zoom})`}
        >
          {orderedElements.map((el) => {
            const effectiveState = elementStateById.get(el.id);
            if (effectiveState && !effectiveState.visible) {
              return null;
            }
            const isLocked = Boolean(effectiveState?.locked);
            const isSelected = selectedSet.has(el.id);

            return (
              // biome-ignore lint/a11y/useSemanticElements: SVG <g> cannot be a <button>; role supplies the button semantics
              <g
                aria-label={`${el.type} element`}
                className="pointer-events-auto cursor-pointer"
                key={el.id}
                // biome-ignore lint/performance/noJsxPropsBind: inline handler closes over the mapped element
                onDoubleClick={() => handleElementDoubleClick(el)}
                // biome-ignore lint/performance/noJsxPropsBind: inline handler closes over the mapped element
                onKeyDown={(e) => {
                  if (
                    (e.key === "Enter" || e.key === " ") &&
                    currentTool === "select" &&
                    !isLocked
                  ) {
                    e.preventDefault();
                    selectElements([el.id]);
                  }
                }}
                // biome-ignore lint/performance/noJsxPropsBind: inline handler closes over the mapped element
                // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: verbatim source function; complexity acceptable at this boundary
                onMouseDown={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    setIsPanning(true);
                    return;
                  }
                  if (currentTool === "eraser") {
                    e.stopPropagation();
                    if (isLocked) {
                      return;
                    }
                    deleteElement(el.id);
                    return;
                  }
                  if (currentTool === "select") {
                    e.stopPropagation();
                    if (isLocked) {
                      return;
                    }
                    let effectiveSelected = selectedElementIds;
                    if (e.shiftKey) {
                      toggleElementSelection(el.id);
                      effectiveSelected = isSelected
                        ? selectedElementIds.filter((id) => id !== el.id)
                        : [...selectedElementIds, el.id];
                    } else if (!isSelected) {
                      selectElements([el.id]);
                      effectiveSelected = [el.id];
                    }

                    dragChildrenMapRef.current = buildDragChildrenMap(
                      elements,
                      effectiveSelected
                    );
                    dragBaseRef.current = new Map(
                      elements.map((elem) => [elem.id, elem])
                    );

                    setIsDraggingElements(true);
                    setHasMovedDuringDrag(false);
                    setDragStartPoint(screenToWorld(e.clientX, e.clientY));
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <ElementShape el={el} isSelected={isSelected} />
                {isSelected && (
                  <SelectionHandles
                    el={el}
                    enabled={currentTool === "select" && !isLocked}
                    onResizeStart={handleResizeStart}
                  />
                )}
              </g>
            );
          })}

          {currentDrawingElement ? (
            <DrawingPreview element={currentDrawingElement} />
          ) : null}

          {selectionBox ? <SelectionMarquee box={selectionBox} /> : null}
        </g>
      </svg>

      {/* Frame Headers / Artboard Banners in Canvas World Coordinates */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          transform: `translate(${activeViewport.x}px, ${activeViewport.y}px) scale(${activeViewport.zoom})`,
          transformOrigin: "0 0",
        }}
      >
        {frameElements
          .filter((frame) => elementStateById.get(frame.id)?.visible !== false)
          .map((frame) => (
            <CanvasPageBanner frame={frame} key={frame.id} />
          ))}
      </div>

      {elements.length === 0 && (
        <CanvasEmptyState onAddStarterFrame={addElement} />
      )}

      {/* Inline Text Editor (positioned over the element, no backdrop) */}
      {editingTextId
        ? (() => {
            const editingEl = elements.find((e) => e.id === editingTextId);
            if (!editingEl) {
              return null;
            }
            return (
              <InlineTextEditor
                left={activeViewport.x + editingEl.x * activeViewport.zoom}
                onCancel={handleCancelTextEdit}
                onChange={setEditTextValue}
                onCommit={handleSaveText}
                top={activeViewport.y + editingEl.y * activeViewport.zoom}
                value={editTextValue}
                width={Math.max(140, editingEl.width * activeViewport.zoom)}
              />
            );
          })()
        : null}
    </div>
  );
};
