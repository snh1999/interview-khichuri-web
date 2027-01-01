import type {
  CanvasElement,
  ElementChanges,
  FrameElement,
  LineElement,
  PenElement,
  Point,
  StampElement,
  StampType,
  TextElement,
  ToolType,
} from "../types";
import {
  getEffectiveElementStateMap,
  isElementContainedInFrame,
} from "../utils/containment";
import { getStampDefaults } from "../utils/stampConstants";
import { getNextZIndex } from "../utils/zIndex";

export interface ElementUpdate {
  id: string;
  changes: ElementChanges;
}

export interface SelectionBox {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

export interface WheelGesture {
  deltaX: number;
  deltaY: number;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  clientX: number;
  clientY: number;
}

export interface GestureStyle {
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  opacity: number;
  fontSize: number;
  cornerRadius: number;
  roughness: number;
  selectedStamp: StampType | null;
}

export interface ToolPlacement {
  element: CanvasElement;
  mode: "draw" | "place";
}

const DRAW_TOOLS: ToolType[] = [
  "pen",
  "rectangle",
  "ellipse",
  "line",
  "arrow",
  "frame",
  "text",
  "stamp",
];

/**
 * Resolves a tool press into either an element placed on click or a preview
 * that grows with the pointer until release.
 */
export function createToolElement(
  tool: ToolType,
  id: string,
  point: Point,
  style: GestureStyle,
  elements: CanvasElement[]
): ToolPlacement | null {
  if (!DRAW_TOOLS.includes(tool)) {
    return null;
  }

  if (tool === "text") {
    const textEl: TextElement = {
      id,
      type: "text",
      name: "Text Label",
      text: "",
      fontSize: style.fontSize || 16,
      fontWeight: "normal",
      x: point.x,
      y: point.y,
      width: 180,
      height: 32,
      strokeColor: style.strokeColor,
      fillColor: "transparent",
      strokeWidth: 1,
      opacity: style.opacity,
      zIndex: getNextZIndex(elements),
    };
    return { element: textEl, mode: "place" };
  }

  if (tool === "stamp") {
    if (!style.selectedStamp) {
      return null;
    }
    const defaults = getStampDefaults(style.selectedStamp);
    const stampEl: StampElement = {
      id,
      type: "stamp",
      stampType: style.selectedStamp,
      name: defaults.label,
      label: defaults.label,
      sublabel: defaults.sublabel,
      x: point.x,
      y: point.y,
      width: defaults.width,
      height: defaults.height,
      strokeColor: style.strokeColor || defaults.strokeColor,
      fillColor: style.fillColor || defaults.fillColor,
      strokeWidth: style.strokeWidth,
      opacity: style.opacity,
      cornerRadius: style.cornerRadius,
      zIndex: getNextZIndex(elements),
    };
    return { element: stampEl, mode: "place" };
  }

  if (tool === "pen") {
    const penEl: PenElement = {
      id,
      type: "pen",
      name: "Freehand Stroke",
      points: [{ x: point.x, y: point.y }],
      strokeColor: style.strokeColor,
      strokeWidth: style.strokeWidth,
      opacity: style.opacity,
      x: point.x,
      y: point.y,
      width: 1,
      height: 1,
      zIndex: getNextZIndex(elements),
    };
    return { element: penEl, mode: "draw" };
  }

  if (tool === "frame") {
    const frameEl: FrameElement = {
      id,
      type: "frame",
      name: "Page Frame",
      title: "New Page",
      route: "/page",
      preset: "desktop",
      x: point.x,
      y: point.y,
      width: 20,
      height: 20,
      strokeColor: "#94a3b8",
      fillColor: "#ffffff",
      strokeWidth: 2,
      opacity: 1,
      zIndex: 1,
      background: "#ffffff",
    };
    return { element: frameEl, mode: "draw" };
  }

  if (tool === "line" || tool === "arrow") {
    const lineEl: LineElement = {
      id,
      type: tool,
      name: `${tool} shape`,
      x: point.x,
      y: point.y,
      width: 0,
      height: 0,
      endX: point.x,
      endY: point.y,
      strokeColor: style.strokeColor,
      fillColor: style.fillColor,
      strokeWidth: style.strokeWidth,
      opacity: style.opacity,
      roughness: style.roughness,
      zIndex: getNextZIndex(elements),
    };
    return { element: lineEl, mode: "draw" };
  }

  const shapeType = tool === "rectangle" ? "rectangle" : "ellipse";
  const shapeEl: CanvasElement = {
    id,
    type: shapeType,
    name: `${shapeType} shape`,
    x: point.x,
    y: point.y,
    width: 0,
    height: 0,
    strokeColor: style.strokeColor,
    fillColor: style.fillColor,
    strokeWidth: style.strokeWidth,
    opacity: style.opacity,
    cornerRadius: shapeType === "rectangle" ? style.cornerRadius : 0,
    roughness: style.roughness,
    zIndex: getNextZIndex(elements),
  };
  return { element: shapeEl, mode: "draw" };
}

/** Grows an in-progress drawing; returns the same object when the pointer moved too little. */
export function updateDrawingElement(
  current: CanvasElement,
  origin: Point,
  point: Point
): CanvasElement {
  if (current.type === "pen") {
    const penEl = current as PenElement;
    const lastPt = penEl.points.at(-1);
    if (lastPt && Math.hypot(point.x - lastPt.x, point.y - lastPt.y) < 2) {
      return penEl;
    }

    const newPoints = [...penEl.points, { x: point.x, y: point.y }];
    const minX = Math.min(penEl.x, point.x);
    const minY = Math.min(penEl.y, point.y);
    const maxX = Math.max(penEl.x + penEl.width, point.x);
    const maxY = Math.max(penEl.y + penEl.height, point.y);
    return {
      ...penEl,
      points: newPoints,
      x: minX,
      y: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };
  }

  if (current.type === "line" || current.type === "arrow") {
    const lineEl = current as LineElement;
    return {
      ...lineEl,
      endX: point.x,
      endY: point.y,
      width: Math.abs(point.x - lineEl.x),
      height: Math.abs(point.y - lineEl.y),
    };
  }

  return {
    ...current,
    x: Math.min(origin.x, point.x),
    y: Math.min(origin.y, point.y),
    width: Math.max(5, Math.abs(point.x - origin.x)),
    height: Math.max(5, Math.abs(point.y - origin.y)),
  };
}

/** Drops accidental clicks and normalizes frame colors before adding to the draft. */
export function finalizeDrawing(element: CanvasElement): CanvasElement | null {
  const isPen = element.type === "pen";
  const penPoints = isPen ? (element as PenElement).points : [];
  const isValidPen =
    isPen &&
    penPoints.length >= 2 &&
    penPoints.some((p) => p.x !== penPoints[0].x || p.y !== penPoints[0].y);
  const isValidShape = !isPen && (element.width > 5 || element.height > 5);

  if (!(isValidPen || isValidShape)) {
    return null;
  }

  if (element.type === "frame") {
    return {
      ...element,
      fillColor: element.fillColor ?? element.background ?? "#ffffff",
      background: element.background ?? element.fillColor ?? "#ffffff",
    } as FrameElement;
  }
  return element;
}

/** Position changes for moving an element by a delta (drag or keyboard nudge). */
export function offsetElementChanges(
  el: CanvasElement,
  dx: number,
  dy: number
): ElementChanges {
  return {
    x: el.x + dx,
    y: el.y + dy,
    ...(el.type === "line" || el.type === "arrow"
      ? {
          endX: (el.endX ?? el.x) + dx,
          endY: (el.endY ?? el.y) + dy,
        }
      : {}),
    ...(el.type === "pen" && Array.isArray((el as PenElement).points)
      ? {
          points: (el as PenElement).points.map((pt) => ({
            x: pt.x + dx,
            y: pt.y + dy,
          })),
        }
      : {}),
  };
}

/** Precomputes the frame-child index once at drag start. */
export function buildDragChildrenMap(
  elements: CanvasElement[],
  selectedIds: string[]
): Map<string, string[]> {
  const childrenMap = new Map<string, string[]>();
  const selectedFrames = elements.filter(
    (elem) => selectedIds.includes(elem.id) && elem.type === "frame"
  );
  for (const frame of selectedFrames) {
    const childIds: string[] = [];
    for (const child of elements) {
      if (child.id === frame.id || selectedIds.includes(child.id)) {
        continue;
      }
      if (isElementContainedInFrame(child, frame as FrameElement)) {
        childIds.push(child.id);
      }
    }
    childrenMap.set(frame.id, childIds);
  }
  return childrenMap;
}

export function getDragUpdates(
  selectedIds: string[],
  baseElements: Map<string, CanvasElement>,
  childrenMap: Map<string, string[]>,
  dx: number,
  dy: number
): ElementUpdate[] {
  const elementsToMove = new Map<string, CanvasElement>();
  for (const id of selectedIds) {
    const foundEl = baseElements.get(id);
    if (foundEl) {
      elementsToMove.set(id, foundEl);
    }
  }

  for (const childIds of childrenMap.values()) {
    for (const childId of childIds) {
      if (!elementsToMove.has(childId)) {
        const childEl = baseElements.get(childId);
        if (childEl) {
          elementsToMove.set(childId, childEl);
        }
      }
    }
  }

  return Array.from(elementsToMove.entries()).map(([id, el]) => ({
    id,
    changes: offsetElementChanges(el, dx, dy),
  }));
}

export function getResizeChanges(
  el: CanvasElement,
  handle: string,
  point: Point
): ElementChanges {
  const minDim = el.type === "frame" ? 100 : 10;
  let newX = el.x;
  let newY = el.y;
  let newW = el.width;
  let newH = el.height;

  if (handle.includes("e")) {
    newW = Math.max(minDim, point.x - el.x);
  }
  if (handle.includes("s")) {
    newH = Math.max(minDim, point.y - el.y);
  }
  if (handle.includes("w")) {
    const diff = el.x - point.x;
    if (el.width + diff > minDim) {
      newX = point.x;
      newW = el.width + diff;
    }
  }
  if (handle.includes("n")) {
    const diff = el.y - point.y;
    if (el.height + diff > minDim) {
      newY = point.y;
      newH = el.height + diff;
    }
  }

  return { x: newX, y: newY, width: newW, height: newH };
}

/**
 * Returns the selected IDs for a marquee box, or null when the box was too
 * small to be a drag and should be ignored.
 */
export function getMarqueeSelection(
  elements: CanvasElement[],
  box: SelectionBox,
  initialSelection: string[]
): string[] | null {
  const boxMinX = Math.min(box.startX, box.endX);
  const boxMaxX = Math.max(box.startX, box.endX);
  const boxMinY = Math.min(box.startY, box.endY);
  const boxMaxY = Math.max(box.startY, box.endY);

  if (boxMaxX - boxMinX <= 3 && boxMaxY - boxMinY <= 3) {
    return null;
  }

  const elementStateById = getEffectiveElementStateMap(elements);
  const enclosedIds = elements
    .filter((el) => {
      const state = elementStateById.get(el.id);
      if (state && (!state.visible || state.locked)) {
        return false;
      }
      return (
        el.x >= boxMinX &&
        el.x + el.width <= boxMaxX &&
        el.y >= boxMinY &&
        el.y + el.height <= boxMaxY
      );
    })
    .map((el) => el.id);

  return Array.from(new Set([...initialSelection, ...enclosedIds]));
}

/** Assigns contained elements to a frame when its resize handles are grabbed. */
export function getFrameAdoptionUpdates(
  elements: CanvasElement[],
  el: CanvasElement
): ElementUpdate[] {
  if (el.type !== "frame") {
    return [];
  }
  return elements
    .filter((child) => isElementContainedInFrame(child, el as FrameElement))
    .filter((child) => child.frameId !== el.id)
    .map((child) => ({ id: child.id, changes: { frameId: el.id } }));
}

/** Applies wheel zoom (anchored at the pointer) or wheel pan to a viewport. */
export function applyWheelGesture(
  currentVp: ViewportState,
  containerRect: { left: number; top: number },
  wheel: WheelGesture
): ViewportState {
  if (wheel.ctrlKey || wheel.metaKey) {
    const zoomFactor = wheel.deltaY < 0 ? 1.06 : 0.94;
    const newZoom = Math.min(2.5, Math.max(0.3, currentVp.zoom * zoomFactor));
    const mouseX = wheel.clientX - containerRect.left;
    const mouseY = wheel.clientY - containerRect.top;
    return {
      x: mouseX - (mouseX - currentVp.x) * (newZoom / currentVp.zoom),
      y: mouseY - (mouseY - currentVp.y) * (newZoom / currentVp.zoom),
      zoom: newZoom,
    };
  }

  const dx = wheel.deltaX || (wheel.shiftKey ? wheel.deltaY : 0);
  const dy = wheel.shiftKey ? 0 : wheel.deltaY;
  return {
    ...currentVp,
    x: currentVp.x - dx,
    y: currentVp.y - dy,
  };
}
