/** Synthetic images built in code. No real scans, no binary assets. */

import type { ImageKind } from "../api-types";

const SIZE = 512;
const CENTER = SIZE / 2;

interface Blob {
  x: number;
  y: number;
  r: number;
}

function toDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function seedFrom(id: string): number {
  return [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
}

export function blobFor(id: string): Blob {
  const seed = seedFrom(id);
  return { x: 280 + (seed % 90), y: 200 + ((seed * 7) % 100), r: 50 + (seed % 25) };
}

function brainBase(): string {
  return `
    <rect width="${SIZE}" height="${SIZE}" fill="#05070b"/>
    <ellipse cx="${CENTER}" cy="${CENTER}" rx="190" ry="220" fill="url(#tissue)"/>
    <ellipse cx="${CENTER}" cy="${CENTER}" rx="150" ry="180" fill="none" stroke="#6b7280" stroke-width="3" opacity="0.5"/>
    <ellipse cx="${CENTER - 40}" cy="${CENTER}" rx="26" ry="60" fill="#111827"/>
    <ellipse cx="${CENTER + 40}" cy="${CENTER}" rx="26" ry="60" fill="#111827"/>`;
}

const DEFS = `<defs>
  <radialGradient id="tissue"><stop offset="0%" stop-color="#9ca3af"/><stop offset="100%" stop-color="#374151"/></radialGradient>
  <radialGradient id="heat"><stop offset="0%" stop-color="#ef4444" stop-opacity="0.9"/><stop offset="60%" stop-color="#f59e0b" stop-opacity="0.5"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
</defs>`;

function wrap(body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">${DEFS}${body}</svg>`;
}

export function mockImage(kind: ImageKind, id: string): string {
  const blob = blobFor(id);
  if (kind === "image") return toDataUri(wrap(brainBase()));
  if (kind === "overlay") {
    const heat = `<circle cx="${blob.x}" cy="${blob.y}" r="${blob.r * 1.6}" fill="url(#heat)"/>`;
    return toDataUri(wrap(brainBase() + heat));
  }
  const mask = `<rect width="${SIZE}" height="${SIZE}" fill="#000"/><circle cx="${blob.x}" cy="${blob.y}" r="${blob.r}" fill="#fff"/>`;
  return toDataUri(wrap(mask));
}
