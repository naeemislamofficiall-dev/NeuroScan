/** Client-side upload checks. The backend repeats them, this only gives fast feedback. */

import {
  ACCEPTED_IMAGE_EXTENSIONS,
  GRAYSCALE_SAMPLE_SIDE_PX,
  GRAYSCALE_TOLERANCE,
  JPEG_MAGIC,
  MAX_UPLOAD_BYTES,
  MIN_IMAGE_SIDE_PX,
  PNG_MAGIC,
  SEEN_HASHES_KEY,
  SHA256_ALGORITHM,
} from "@/constants/app-config";
import { messages } from "@/constants/messages";

const m = messages.wizard;

export interface FileCheck {
  error: string | null;
  warnings: string[];
  hash: string | null;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot).toLowerCase();
}

function startsWith(bytes: Uint8Array, magic: readonly number[]): boolean {
  return magic.every((value, i) => bytes[i] === value);
}

/** Compare the real file header with the extension, not only the name. */
export async function contentMatchesExtension(file: File): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, PNG_MAGIC.length).arrayBuffer());
  const ext = extensionOf(file.name);
  if (ext === ".png") return startsWith(bytes, PNG_MAGIC);
  return startsWith(bytes, JPEG_MAGIC);
}

export async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest(SHA256_ALGORITHM, await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function loadBitmap(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode_failed"));
    };
    img.src = url;
  });
}

/** Colour images are unlikely to be MRI slices. A heuristic only, so it warns and never blocks. */
export function looksColourful(img: HTMLImageElement): boolean {
  const canvas = document.createElement("canvas");
  canvas.width = GRAYSCALE_SAMPLE_SIDE_PX;
  canvas.height = GRAYSCALE_SAMPLE_SIDE_PX;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let spread = 0;
  for (let i = 0; i < data.length; i += 4) {
    spread +=
      Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
  }
  return spread / (data.length / 4) > GRAYSCALE_TOLERANCE;
}

function readSeen(): string[] {
  try {
    return JSON.parse(window.sessionStorage.getItem(SEEN_HASHES_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function rememberHash(hash: string): void {
  try {
    window.sessionStorage.setItem(SEEN_HASHES_KEY, JSON.stringify([...readSeen(), hash]));
  } catch {
    // Duplicate warning is best effort. The backend is the real check.
  }
}

function basicError(file: File): string | null {
  if (!(ACCEPTED_IMAGE_EXTENSIONS as readonly string[]).includes(extensionOf(file.name))) {
    return m.errType;
  }
  return file.size > MAX_UPLOAD_BYTES ? m.errSize : null;
}

export async function checkFile(file: File): Promise<FileCheck> {
  const early = basicError(file);
  if (early) return { error: early, warnings: [], hash: null };
  if (!(await contentMatchesExtension(file)))
    return { error: m.errContent, warnings: [], hash: null };
  let img: HTMLImageElement;
  try {
    img = await loadBitmap(file);
  } catch {
    return { error: m.errContent, warnings: [], hash: null };
  }
  if (Math.min(img.naturalWidth, img.naturalHeight) < MIN_IMAGE_SIDE_PX) {
    return { error: m.errDimensions, warnings: [], hash: null };
  }
  const hash = await sha256Hex(file);
  const warnings: string[] = [];
  if (readSeen().includes(hash)) warnings.push(m.warnDuplicate);
  if (looksColourful(img)) warnings.push(m.warnNotMri);
  return { error: null, warnings, hash };
}

export function isFutureDate(isoDate: string): boolean {
  return new Date(`${isoDate}T00:00:00`).getTime() > Date.now();
}
