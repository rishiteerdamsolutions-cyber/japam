/** Types for the plain JavaScript package in public/japam-3d, and the one function that loads it. */
export type Japam3DScene = 'hub' | 'levels-yatra' | 'pushpa' | 'yagna' | 'utsav-mandap' | 'kids-city' | 'lobby-shankara' | 'lobby-ramanuja' | 'lobby-madhva';
export type Japam3DLevelState = 'current' | 'completed' | 'locked' | 'pro' | 'pro-gate';

export interface Japam3DProgress {
  mode?: string;
  deityId?: string;
  episodeId?: number;
  currentLevelIndex?: number;
  completedLevelIndexes?: number[];
  /** First level that needs Pro. Leave undefined when nothing is locked. */
  lockedFromIndex?: number;
  revealedMaxIndex?: number;
}
export interface Japam3DOptions extends Japam3DProgress {
  scene: Japam3DScene;
  quality?: 'auto' | 'low' | 'medium' | 'high';
  locale?: string;
  reducedMotion?: boolean;
  /** Set false for a still backdrop that must not take touches. */
  interactive?: boolean;
  labels?: boolean;
  poster?: string;
  fallbackList?: boolean;
  stars?: Record<number, number>;
  text?: { start?: string; pro?: string; next?: string; salokyam?: string; skip?: string; name?: string; title?: string; gloss?: string; era?: string; birthplace?: string; concept?: string; path?: string; pathGloss?: string; words?: { concept?: string; era?: string; birthplace?: string; philosophy?: string; path?: string } };
  /** Lobbies only: false skips the opening camera flight. */
  intro?: boolean;
  /** Lobbies only: first view, such as 'lobby.face'. */
  anchor?: string;
  variant?: string;
  step?: string;
  murti?: number;
  /** Levels: the full sound of the place; 'bell' = only the bell of a finished level. Silent when left out. */
  sound?: boolean | 'bell' | (() => boolean | 'bell');
  /** Levels: start with the ending (Salokyam, the Divya Vimanas, APAVARGA). Only when level 1000 is completed. */
  ending?: boolean;
  statueUrl?: (name: string, lite: boolean) => string | undefined;
  signal?: AbortSignal;
}
export interface Japam3DEvents {
  ready: { scene: Japam3DScene; fallback: boolean };
  error: Error;
  selectLevel: { levelIndex: number; mode: string; state: Japam3DLevelState; proGated?: boolean };
  lockedLevel: { levelIndex: number; mode: string; state: Japam3DLevelState };
  hotspot: { id: string };
  /** A level was just finished and its bells swing. */
  bell: { levelIndex: number };
  /** The ending after level 1000. Hide your own buttons from `start` until `closed`. */
  ending: { levelIndex: number; phase: 'start' | 'aboard' | 'rising' | 'apavarga' | 'closed' };
}
export interface Japam3DWorld {
  readonly failed: boolean;
  readonly api: Record<string, (...args: unknown[]) => unknown>;
  /** The scene itself. Only depth.ts uses it, to turn the camera a little. */
  readonly impl?: { drag?(dx: number, dy: number): void } | null;
  on<K extends keyof Japam3DEvents>(name: K, fn: (e: Japam3DEvents[K]) => void): () => void;
  on(name: string, fn: (e: unknown) => void): () => void;
  setProgress(p: Japam3DProgress): Japam3DWorld;
  setReducedMotion(on: boolean): Japam3DWorld;
  focus(anchor: string, seconds?: number): Promise<unknown>;
  getAnchor(name: string): { x: number; y: number; visible: boolean } | null;
  pause(why?: string): void;
  resume(why?: string): void;
  resize(force?: boolean): void;
  dispose(): void;
}
interface Japam3DModule { mount(target: HTMLElement, options: Japam3DOptions): Promise<Japam3DWorld> }

/** Kill switch: set VITE_JAPAM_3D=off and redeploy to go back to the 2D screens. */
export const JAPAM_3D_ON = String(import.meta.env.VITE_JAPAM_3D ?? 'on').toLowerCase() !== 'off';

// The full address matters: `vite dev` refuses to import a /public file that is written as a plain path.
const URL_3D = () => new URL('/japam-3d/runtime/Japam3D.js', window.location.origin).href;
let engine: Promise<Japam3DModule> | null = null;
/** Loaded on first use, so screens without 3D never download it. */
export function loadJapam3D(): Promise<Japam3DModule> {
  engine ??= (import(/* @vite-ignore */ URL_3D()) as Promise<{ default: Japam3DModule }>).then((m) => m.default);
  engine.catch(() => { engine = null; });
  return engine;
}
