import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { getFestivalLandingOpenSnapshot, subscribeFestivalLandingOpen } from '../../lib/satsangApi';
import { JapamWorld } from './JapamWorld';
import { JAPAM_3D_ON, type Japam3DScene, type Japam3DWorld } from './japam3d';
import { setMountedJapam3DWorld } from './japam3dWorld';

/** Which world stands behind which page. The match-3 game and the mala have none on purpose. */
const SCENE_FOR_PATH: Record<string, Japam3DScene> = {
  '/menu': 'hub',
  '/pushpa-aradhana': 'pushpa',
  '/marathons': 'yagna',
  '/maha-yagnas': 'yagna',
  '/ganeshotsav': 'utsav-mandap',
};
function sceneForPath(pathname: string, festivalOpen: boolean): Japam3DScene | null {
  // GaneshotsavPage is shown only while Utsav is open, on `/` and on `/ganeshotsav`.
  // When Utsav is closed those addresses show the landing lobby, which already has its own hall.
  if (pathname === '/' || pathname === '/ganeshotsav') return festivalOpen ? 'utsav-mandap' : null;
  return SCENE_FOR_PATH[pathname] ?? null;
}

/** Fixed 3D backdrop. Shows `children` (today's mosaic) on other pages, or if 3D cannot be loaded. */
export function Japam3DBackdrop({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const festivalOpen = useSyncExternalStore(subscribeFestivalLandingOpen, getFestivalLandingOpenSnapshot, () => false);
  const [unavailable, setUnavailable] = useState(false);
  const scene = sceneForPath(pathname, festivalOpen);

  useEffect(() => {
    setUnavailable(false);
    return () => { setMountedJapam3DWorld(null); };
  }, [pathname]);

  useEffect(() => {
    const on = Boolean(scene) && JAPAM_3D_ON && !unavailable;
    document.documentElement.classList.toggle('japam-3d-scene', on);
    return () => { document.documentElement.classList.remove('japam-3d-scene'); };
  }, [scene, unavailable]);

  if (!JAPAM_3D_ON || unavailable || !scene) {
    if (JAPAM_3D_ON && pathname === '/levels') return null;
    return <>{children}</>;
  }

  const q = new URLSearchParams(search);
  // Pushpa keeps the chosen deity in `deity`; other pages use `mode`.
  const mode = q.get('deity') || q.get('mode') || 'general';
  const deityId = scene === 'utsav-mandap' || mode === 'general' ? 'ganesh' : mode;
  const onWorld = (world: Japam3DWorld) => { setMountedJapam3DWorld(world); };

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#1d0b12]" aria-hidden>
      <JapamWorld
        key={pathname}
        className="h-full w-full"
        options={{
          scene,
          interactive: false,
          labels: false,
          variant: pathname === '/marathons' ? 'marathon' : undefined,
        }}
        progress={{ mode, deityId, currentLevelIndex: Math.max(0, Number(q.get('level')) || 0) }}
        onWorld={onWorld}
        onUnavailable={() => setUnavailable(true)}
      />
    </div>
  );
}
