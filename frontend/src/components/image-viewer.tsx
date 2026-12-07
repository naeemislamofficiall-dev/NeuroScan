"use client";

import { Maximize, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  VIEWER_DEFAULT_OPACITY,
  VIEWER_ZOOM_MAX,
  VIEWER_ZOOM_MIN,
  VIEWER_ZOOM_STEP,
} from "@/constants/app-config";
import { messages } from "@/constants/messages";
import { cn } from "@/lib/utils";
import { Button } from "./button";

type Mode = "original" | "heatmap" | "mask";

interface ImageViewerProps {
  originalSrc: string;
  heatmapSrc: string | null;
  maskSrc: string | null;
}

const m = messages.scan.viewer;

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

export function ImageViewer({ originalSrc, heatmapSrc, maskSrc }: ImageViewerProps) {
  const [mode, setMode] = useState<Mode>("original");
  const [zoom, setZoom] = useState(1);
  const [opacity, setOpacity] = useState(VIEWER_DEFAULT_OPACITY);
  const frame = useRef<HTMLDivElement>(null);

  const changeZoom = useCallback((delta: number) => {
    setZoom((z) => Math.min(VIEWER_ZOOM_MAX, Math.max(VIEWER_ZOOM_MIN, z + delta)));
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (isTypingTarget(event.target) || event.ctrlKey || event.metaKey) return;
      const key = event.key.toLowerCase();
      if (key === "o") setMode("original");
      else if (key === "h" && heatmapSrc) setMode("heatmap");
      else if (key === "+" || key === "=") changeZoom(VIEWER_ZOOM_STEP);
      else if (key === "-") changeZoom(-VIEWER_ZOOM_STEP);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [changeZoom, heatmapSrc]);

  const modes: { id: Mode; label: string; enabled: boolean }[] = [
    { id: "original", label: m.original, enabled: true },
    { id: "heatmap", label: m.heatmap, enabled: heatmapSrc !== null },
    { id: "mask", label: m.mask, enabled: maskSrc !== null },
  ];

  return (
    <section aria-label={m.label} className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={m.label} className="flex gap-1">
          {modes.map((item) => (
            <Button
              key={item.id}
              variant={mode === item.id ? "primary" : "outline"}
              aria-pressed={mode === item.id}
              disabled={!item.enabled}
              title={item.enabled ? undefined : m.unavailable}
              onClick={() => setMode(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <Button
          variant="outline"
          aria-label={m.zoomOut}
          onClick={() => changeZoom(-VIEWER_ZOOM_STEP)}
        >
          <ZoomOut className="h-4 w-4" aria-hidden />
        </Button>
        <Button
          variant="outline"
          aria-label={m.zoomIn}
          onClick={() => changeZoom(VIEWER_ZOOM_STEP)}
        >
          <ZoomIn className="h-4 w-4" aria-hidden />
        </Button>
        <Button variant="outline" onClick={() => setZoom(1)}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          {m.reset}
        </Button>
        <Button variant="outline" onClick={() => void frame.current?.requestFullscreen?.()}>
          <Maximize className="h-4 w-4" aria-hidden />
          {m.fullscreen}
        </Button>
      </div>

      <div
        ref={frame}
        className="relative flex aspect-square max-h-[70vh] w-full items-center justify-center overflow-hidden rounded-lg bg-viewer"
      >
        <div
          className="relative h-full w-full transition-transform"
          style={{ transform: `scale(${zoom})` }}
        >
          {mode !== "mask" && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={originalSrc}
              alt={m.imageAlt}
              className="absolute inset-0 h-full w-full object-contain"
            />
          )}
          {mode === "heatmap" && heatmapSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={heatmapSrc}
              alt={m.heatmapAlt}
              className="absolute inset-0 h-full w-full object-contain"
              style={{ opacity: opacity / 100 }}
            />
          )}
          {mode === "mask" && maskSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={maskSrc}
              alt={m.maskAlt}
              className="absolute inset-0 h-full w-full object-contain"
            />
          )}
        </div>
      </div>

      <div className={cn("flex flex-wrap items-center gap-3", mode !== "heatmap" && "opacity-50")}>
        <label htmlFor="viewer-opacity" className="font-medium">
          {m.opacity}
        </label>
        <input
          id="viewer-opacity"
          type="range"
          min={0}
          max={100}
          value={opacity}
          disabled={mode !== "heatmap"}
          onChange={(e) => setOpacity(Number(e.target.value))}
          className="min-h-target"
        />
        <span>{opacity}%</span>
      </div>
      {mode === "heatmap" && <p className="text-muted-foreground">{m.heatmapNote}</p>}
      <p className="text-muted-foreground">{m.shortcuts}</p>
    </section>
  );
}
