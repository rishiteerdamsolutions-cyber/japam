import { useEffect, useRef, type CSSProperties } from 'react';
import { loadJapam3D, type Japam3DOptions, type Japam3DProgress, type Japam3DWorld } from './japam3d';

type Props = {
  /** Read once per scene. Later changes go through `progress`. */
  options: Japam3DOptions;
  progress?: Japam3DProgress;
  /** Called with the world once it is on screen, also when only the poster could be shown. Attach `on(...)` here. */
  onWorld?: (world: Japam3DWorld) => void;
  /** The 3D files could not be loaded at all. */
  onUnavailable?: () => void;
  className?: string;
  style?: CSSProperties;
};

/** Mounts one 3D world into a div and frees everything when the scene changes or the page closes. */
export function JapamWorld({ options, progress, onWorld, onUnavailable, className, style }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<Japam3DWorld | null>(null);
  const latest = useRef({ options, progress, onWorld, onUnavailable });
  useEffect(() => { latest.current = { options, progress, onWorld, onUnavailable }; });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const stop = new AbortController();
    loadJapam3D()
      .then((J) => (stop.signal.aborted ? null : J.mount(el, { ...latest.current.options, ...latest.current.progress, signal: stop.signal })))
      .then((w) => {
        if (!w || stop.signal.aborted) return;
        world.current = w;
        if (latest.current.progress) w.setProgress(latest.current.progress);
        latest.current.onWorld?.(w);
      })
      .catch(() => { if (!stop.signal.aborted) latest.current.onUnavailable?.(); });
    return () => { stop.abort(); world.current = null; };
  }, [options.scene]);

  const key = JSON.stringify(progress ?? null);
  useEffect(() => { if (world.current && latest.current.progress) world.current.setProgress(latest.current.progress); }, [key]);

  return <div ref={host} className={className} style={{ position: 'relative', overflow: 'hidden', ...style }} />;
}
