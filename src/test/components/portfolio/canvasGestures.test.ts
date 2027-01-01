import { describe, expect, it } from "vitest";
import type { GestureStyle } from "@/components/portfolio/sketch/canvas/gestures.ts";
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
} from "@/components/portfolio/sketch/canvas/gestures.ts";
import type {
  CanvasElement,
  FrameElement,
  LineElement,
  PenElement,
} from "@/components/portfolio/sketch/types.ts";

const style: GestureStyle = {
  strokeColor: "#111111",
  fillColor: "#222222",
  strokeWidth: 2,
  opacity: 0.8,
  fontSize: 0,
  cornerRadius: 4,
  roughness: 1,
  selectedStamp: "hero",
};

const rect = (
  id: string,
  overrides: Partial<CanvasElement> = {}
): CanvasElement =>
  ({
    id,
    type: "rectangle",
    x: 0,
    y: 0,
    width: 40,
    height: 40,
    zIndex: 1,
    ...overrides,
  }) as CanvasElement;

const line = (id: string, overrides: Partial<LineElement> = {}): LineElement =>
  ({
    id,
    type: "line",
    x: 10,
    y: 20,
    width: 90,
    height: 80,
    endX: 100,
    endY: 100,
    zIndex: 1,
    ...overrides,
  }) as LineElement;

const pen = (id: string, points = [{ x: 0, y: 0 }]): PenElement =>
  ({
    id,
    type: "pen",
    points,
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    zIndex: 1,
  }) as PenElement;

const frame = (
  id: string,
  overrides: Partial<FrameElement> = {}
): FrameElement =>
  ({
    id,
    type: "frame",
    title: id,
    route: `/${id}`,
    preset: "desktop",
    x: 0,
    y: 0,
    width: 800,
    height: 600,
    zIndex: 1,
    ...overrides,
  }) as FrameElement;

describe("createToolElement", () => {
  it("creates a drag-drawn rectangle above existing z-index", () => {
    const placement = createToolElement(
      "rectangle",
      "el-1",
      { x: 30, y: 40 },
      style,
      [rect("old", { zIndex: 7 })]
    );

    expect(placement).toMatchObject({
      mode: "draw",
      element: {
        id: "el-1",
        type: "rectangle",
        x: 30,
        y: 40,
        width: 0,
        height: 0,
        zIndex: 8,
        strokeColor: "#111111",
        fillColor: "#222222",
        cornerRadius: 4,
      },
    });
  });

  it("places text immediately with a default font size", () => {
    const placement = createToolElement(
      "text",
      "el-2",
      { x: 10, y: 20 },
      style,
      []
    );

    expect(placement).toMatchObject({
      mode: "place",
      element: {
        id: "el-2",
        type: "text",
        text: "",
        fontSize: 16,
        fillColor: "transparent",
        strokeWidth: 1,
      },
    });
  });

  it("places a stamp using selected stamp defaults and fallback colors", () => {
    const placement = createToolElement(
      "stamp",
      "el-3",
      { x: 5, y: 6 },
      { ...style, strokeColor: "", fillColor: "" },
      []
    );

    if (!placement) {
      throw new Error("expected placement");
    }
    expect(placement.mode).toBe("place");
    expect(placement.element).toMatchObject({
      type: "stamp",
      stampType: "hero",
      x: 5,
      y: 6,
    });
    expect(
      (placement.element as { strokeColor?: string }).strokeColor
    ).not.toBe("");
  });

  it("creates a fixed-style frame preview and ignores non-drawing tools", () => {
    const placement = createToolElement(
      "frame",
      "el-4",
      { x: 1, y: 2 },
      style,
      []
    );

    expect(placement).toMatchObject({
      mode: "draw",
      element: { type: "frame", width: 20, height: 20, zIndex: 1 },
    });
    expect(
      createToolElement("select", "el-5", { x: 0, y: 0 }, style, [])
    ).toBeNull();
    expect(
      createToolElement("hand", "el-6", { x: 0, y: 0 }, style, [])
    ).toBeNull();
  });
});

describe("updateDrawingElement", () => {
  it("ignores pen jitter under two pixels", () => {
    const current = pen("p", [{ x: 10, y: 10 }]);
    const next = updateDrawingElement(
      current,
      { x: 10, y: 10 },
      {
        x: 11,
        y: 11,
      }
    );

    expect(next).toBe(current);
    expect((next as PenElement).points).toHaveLength(1);
  });

  it("extends a pen stroke and grows its bounding box", () => {
    const current = {
      ...pen("p", [{ x: 10, y: 10 }]),
      x: 10,
      y: 10,
    };
    const next = updateDrawingElement(
      current,
      { x: 10, y: 10 },
      {
        x: 30,
        y: 40,
      }
    ) as PenElement;

    expect(next.points).toEqual([
      { x: 10, y: 10 },
      { x: 30, y: 40 },
    ]);
    expect(next).toMatchObject({ x: 10, y: 10, width: 20, height: 30 });
  });

  it("updates a line endpoint and absolute span", () => {
    const next = updateDrawingElement(
      line("l", { x: 100, y: 100 }),
      { x: 100, y: 100 },
      { x: 20, y: 30 }
    ) as LineElement;

    expect(next).toMatchObject({
      endX: 20,
      endY: 30,
      width: 80,
      height: 70,
    });
  });

  it("normalizes a rectangle drawn up and left with a minimum size", () => {
    const preview = createToolElement(
      "rectangle",
      "r",
      { x: 10, y: 20 },
      style,
      []
    );
    if (!preview) {
      throw new Error("expected placement");
    }

    const next = updateDrawingElement(
      preview.element,
      { x: 10, y: 20 },
      {
        x: -5,
        y: 10,
      }
    );

    expect(next).toMatchObject({ x: -5, y: 10, width: 15, height: 10 });
  });
});

describe("finalizeDrawing", () => {
  it("drops shapes and pens that never grew into a real drag", () => {
    expect(finalizeDrawing(rect("r", { width: 5, height: 5 }))).toBeNull();
    expect(finalizeDrawing(pen("p"))).toBeNull();
    expect(
      finalizeDrawing(
        pen("p", [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ])
      )
    ).toBeNull();
  });

  it("keeps valid shapes and fills missing frame colors", () => {
    const shape = rect("r", { width: 6, height: 5 });
    expect(finalizeDrawing(shape)).toBe(shape);

    const rawFrame = frame("f");
    const finalized = finalizeDrawing(rawFrame) as FrameElement;
    expect(finalized.fillColor).toBe("#ffffff");
    expect(finalized.background).toBe("#ffffff");
  });
});

describe("drag gestures", () => {
  it("offsets lines, arrows and pens with their endpoints", () => {
    expect(offsetElementChanges(line("l"), 5, -3)).toMatchObject({
      x: 15,
      y: 17,
      endX: 105,
      endY: 97,
    });

    expect(
      offsetElementChanges(pen("p", [{ x: 1, y: 2 }]), 4, 6)
    ).toMatchObject({ points: [{ x: 5, y: 8 }] });
  });

  it("indexes unselected children of selected frames", () => {
    const child = rect("child", { x: 10, y: 10, frameId: "f" });
    const selectedChild = rect("selected", { x: 20, y: 20, frameId: "f" });
    const outside = rect("outside", { x: 900, y: 900 });
    const map = buildDragChildrenMap(
      [frame("f"), child, selectedChild, outside],
      ["f", "selected"]
    );

    expect(map.get("f")).toEqual(["child"]);
  });

  it("moves selected elements once together with frame children", () => {
    const base = new Map<string, CanvasElement>([
      ["f", frame("f")],
      ["child", rect("child", { frameId: "f" })],
      ["line", line("line")],
    ]);
    const updates = getDragUpdates(
      ["f", "line"],
      base,
      new Map([["f", ["child", "line"]]]),
      10,
      20
    );
    const byId = new Map(updates.map((update) => [update.id, update.changes]));

    expect(byId.get("f")).toMatchObject({ x: 10, y: 20 });
    expect(byId.get("child")).toMatchObject({ x: 10, y: 20 });
    expect(byId.get("line")).toMatchObject({
      x: 20,
      y: 40,
      endX: 110,
      endY: 120,
    });
    expect(updates).toHaveLength(3);
  });
});

describe("getResizeChanges", () => {
  it("grows an element from its east edge", () => {
    expect(getResizeChanges(rect("r"), "e", { x: 100, y: 0 })).toEqual({
      x: 0,
      y: 0,
      width: 100,
      height: 40,
    });
  });

  it("moves the origin on west resize but refuses to cross the minimum", () => {
    expect(getResizeChanges(rect("r"), "w", { x: 5, y: 0 })).toEqual({
      x: 5,
      y: 0,
      width: 35,
      height: 40,
    });
    expect(getResizeChanges(rect("r"), "w", { x: 35, y: 0 })).toEqual({
      x: 0,
      y: 0,
      width: 40,
      height: 40,
    });
  });

  it("uses a wider minimum for frames and combines north/east handles", () => {
    expect(getResizeChanges(frame("f"), "e", { x: 50, y: 0 })).toMatchObject({
      width: 100,
    });
    expect(getResizeChanges(rect("r"), "ne", { x: 80, y: -10 })).toEqual({
      x: 0,
      y: -10,
      width: 80,
      height: 50,
    });
  });
});

describe("getMarqueeSelection", () => {
  it("selects fully enclosed visible unlocked elements and unions a held selection", () => {
    const elements = [
      rect("inside", { x: 50, y: 50, width: 100, height: 100 }),
      rect("partial", { x: 150, y: 50, width: 200, height: 100 }),
      rect("locked", { x: 60, y: 60, width: 20, height: 20, locked: true }),
      rect("hidden", { x: 70, y: 70, width: 20, height: 20, visible: false }),
    ];
    const selected = getMarqueeSelection(
      elements,
      { startX: 0, startY: 0, endX: 300, endY: 300 },
      ["held"]
    );

    expect(selected).toEqual(["held", "inside"]);
  });

  it("returns null when the box is too small to be a drag", () => {
    expect(
      getMarqueeSelection(
        [rect("r")],
        { startX: 0, startY: 0, endX: 3, endY: 3 },
        []
      )
    ).toBeNull();
  });

  it("commits when either axis exceeds the drag threshold", () => {
    expect(
      getMarqueeSelection(
        [rect("r", { x: 0, y: 0, width: 10, height: 2 })],
        { startX: 0, startY: 0, endX: 20, endY: 2 },
        []
      )
    ).toEqual(["r"]);
  });
});

describe("getFrameAdoptionUpdates", () => {
  it("assigns contained children missing the frame id", () => {
    const container = frame("f", { width: 800, height: 600 });
    const loose = rect("loose", { x: 10, y: 10 });
    const adopted = rect("adopted", { x: 20, y: 20, frameId: "f" });
    const outside = rect("outside", {
      x: 700,
      y: 500,
      width: 300,
      height: 300,
    });

    const updates = getFrameAdoptionUpdates(
      [container, loose, adopted, outside],
      container
    );

    expect(updates).toEqual([{ id: "loose", changes: { frameId: "f" } }]);
  });

  it("ignores non-frame elements", () => {
    expect(getFrameAdoptionUpdates([rect("r")], rect("r"))).toEqual([]);
  });
});

describe("applyWheelGesture", () => {
  const viewport = { x: 10, y: 20, zoom: 1 };
  const wheel = {
    deltaX: 0,
    deltaY: 0,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    clientX: 0,
    clientY: 0,
  };

  it("pans vertically and horizontally with wheel deltas", () => {
    expect(
      applyWheelGesture(
        viewport,
        { left: 0, top: 0 },
        {
          ...wheel,
          deltaX: -4,
          deltaY: 7,
        }
      )
    ).toEqual({ x: 14, y: 13, zoom: 1 });
    expect(
      applyWheelGesture(
        viewport,
        { left: 0, top: 0 },
        {
          ...wheel,
          deltaY: 7,
          shiftKey: true,
        }
      )
    ).toEqual({ x: 3, y: 20, zoom: 1 });
  });

  it("zooms around the pointer and clamps the zoom range", () => {
    const zoomed = applyWheelGesture(
      viewport,
      { left: 5, top: 10 },
      { ...wheel, ctrlKey: true, deltaY: -100, clientX: 105, clientY: 110 }
    );

    expect(zoomed.zoom).toBeCloseTo(1.06);
    expect(zoomed.x).toBeCloseTo(4.6);
    expect(zoomed.y).toBeCloseTo(15.2);

    expect(
      applyWheelGesture(
        { x: 0, y: 0, zoom: 2.5 },
        { left: 0, top: 0 },
        { ...wheel, metaKey: true, deltaY: -100, clientX: 100, clientY: 100 }
      ).zoom
    ).toBe(2.5);
    expect(
      applyWheelGesture(
        { x: 0, y: 0, zoom: 0.3 },
        { left: 0, top: 0 },
        { ...wheel, ctrlKey: true, deltaY: 100, clientX: 100, clientY: 100 }
      ).zoom
    ).toBe(0.3);
  });
});
