import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { getFestivalLandingOpenSnapshot, subscribeFestivalLandingOpen } from '../../lib/satsangApi';
import { setBackdrop3D } from './backdrop';
import { useDepth } from './depth';
import { JapamWorld } from './JapamWorld';
import { JAPAM_3D_ON, type Japam3DScene, type Japam3DWorld } from './japam3d';

type Place = { scene: Japam3DScene; variant?: string; /** Where the camera stands. */ anchor?: string };

/** Which world stands behind which page. An address also covers the pages below it: '/marathons' covers '/marathons/12'. */
const PLACE_FOR_PATH: Record<string, Place> = {
  '/menu': { scene: 'hub', anchor: 'hub.home' },
  '/specials': { scene: 'hub', anchor: 'hub.specials' },
  '/pushpa-aradhana': { scene: 'pushpa' },
  '/marathons': { scene: 'yagna', variant: 'marathon', anchor: 'yagna.marathons' },
  '/maha-yagnas': { scene: 'yagna' },
  '/ganeshotsav': { scene: 'utsav-mandap' },
};
/** Every page that is not named above or below stands in the temple courtyard. Set to null to keep the 2D background there. */
const OTHER_PAGES: Place | null = { scene: 'hub', anchor: 'hub.home' };
/** Pages without a background world. The match-3 game and the japamala have none on purpose; the landing page and the levels bring their own. */
const NONE = ['/game', '/japa', '/japamala', '/mala', '/levels', '/admin'];

/** Darkness between the world and the page, [top, middle, bottom]. Keep it light: a dark layer makes the world look like a flat picture. */
const VEIL: Partial<Record<Japam3DScene, [number, number, number]>> = { hub: [0.1, 0.26, 0.4], yagna: [0, 0, 0.15], 'utsav-mandap': [0.05, 0.16, 0.25], pushpa: [0.05, 0.12, 0.3] };

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);
function placeFor(pathname: string, festivalOpen: boolean): Place | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  // `/` and `/ganeshotsav` show the landing hall, except while Ganesh Utsav is open and those addresses show the festival page.
  if (path === '/' || path === '/ganeshotsav') return festivalOpen ? PLACE_FOR_PATH['/ganeshotsav'] : null;
  if (NONE.some((p) => under(path, p))) return null;
  const hit = Object.keys(PLACE_FOR_PATH).filter((p) => under(path, p)).sort((a, b) => b.length - a.length)[0];
  return hit ? PLACE_FOR_PATH[hit] : OTHER_PAGES;
}

/** Fixed 3D background. Shows `children` (today's mosaic) on pages without a world, or if 3D cannot be loaded. */
export function Japam3DBackdrop({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const festivalOpen = useSyncExternalStore(subscribeFestivalLandingOpen, getFestivalLandingOpenSnapshot, () => false);
  const [unavailable, setUnavailable] = useState(false);
  const [world, setWorld] = useState<Japam3DWorld | null>(null);
  const place = JAPAM_3D_ON && !unavailable ? placeFor(pathname, festivalOpen) : null;
  /** Pages that share a world keep it, and the camera walks to its new place. */
  const id = place ? `${place.scene}:${place.variant ?? ''}` : '';
  const anchor = place?.anchor;

  const onWorld = useCallback((w: Japam3DWorld) => { setWorld(w); setBackdrop3D(w); }, []);
  useEffect(() => () => { setWorld(null); setBackdrop3D(null); }, [id]);
  useEffect(() => { if (world && anchor) void world.focus(anchor, 2.4); }, [world, anchor]);
  useDepth(world);

  if (!place) return <>{children}</>;
  const q = new URLSearchParams(search);
  const mode = q.get('mode') || 'general';
  const deityId = place.scene === 'utsav-mandap' || mode === 'general' ? 'ganesh' : mode;
  const [top, middle, bottom] = VEIL[place.scene] ?? [0, 0, 0];
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#1d0b12]" aria-hidden data-japam3d={place.scene}>
      <JapamWorld
        key={id}
        className="h-full w-full"
        options={{ scene: place.scene, variant: place.variant, anchor, interactive: false, labels: false }}
        progress={{ mode, deityId, currentLevelIndex: Math.max(0, Number(q.get('level')) || 0) }}
        onWorld={onWorld}
        onUnavailable={() => setUnavailable(true)}
      />
      <div className="absolute inset-0" style={{ background: `linear-gradient(rgba(16,6,10,${top}), rgba(16,6,10,${middle}) 50%, rgba(16,6,10,${bottom}))` }} />
    </div>
  );
}
