import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { peekFestivalLandingOpen } from '../../lib/satsangApi';
import { JapamWorld } from './JapamWorld';
import { JAPAM_3D_ON, type Japam3DScene } from './japam3d';

/** Which world stands behind which page. Match-3 and the mala keep today's mosaic on purpose. */
const SCENE_FOR_PATH: Record<string, Japam3DScene> = {
  '/menu': 'hub',
  '/pushpa-aradhana': 'pushpa',
  '/marathons': 'yagna',
  '/maha-yagnas': 'yagna',
  '/ganeshotsav': 'utsav-mandap',
};
/** Darkness laid over the world so the page's own text stays easy to read. */
const VEIL: Partial<Record<Japam3DScene, number>> = { hub: 0.5, yagna: 0.5, 'utsav-mandap': 0.55, pushpa: 0.5 };

function sceneForPath(pathname: string): Japam3DScene | null {
  if (pathname === '/' || pathname === '/ganeshotsav') {
    return peekFestivalLandingOpen() === true ? 'utsav-mandap' : null;
  }
  return SCENE_FOR_PATH[pathname] ?? null;
}

/** Fixed 3D backdrop. Shows `children` (today's mosaic) on other pages, or if 3D cannot be loaded. */
export function Japam3DBackdrop({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const [unavailable, setUnavailable] = useState(false);
  const scene = sceneForPath(pathname);

  useEffect(() => {
    setUnavailable(false);
  }, [pathname]);

  if (!JAPAM_3D_ON || unavailable || !scene) {
    if (JAPAM_3D_ON && pathname === '/levels') return null;
    return <>{children}</>;
  }

  const q = new URLSearchParams(search);
  const mode = q.get('mode') || 'general';
  const deityId = scene === 'utsav-mandap' || mode === 'general' ? 'ganesh' : mode;
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#1d0b12]" aria-hidden>
      <JapamWorld
        key={scene}
        className="h-full w-full"
        options={{
          scene,
          interactive: false,
          labels: false,
          variant: pathname === '/marathons' ? 'marathon' : undefined,
        }}
        progress={{ mode, deityId, currentLevelIndex: Math.max(0, Number(q.get('level')) || 0) }}
        onUnavailable={() => setUnavailable(true)}
      />
      <div className="absolute inset-0" style={{ background: `rgba(16,6,10,${VEIL[scene] ?? 0})` }} />
    </div>
  );
}
