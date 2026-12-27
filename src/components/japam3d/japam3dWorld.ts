import type { Japam3DWorld } from './japam3d';

/** The backdrop world currently on screen. Pages call into it; the backdrop clears it on leave. */
let mounted: Japam3DWorld | null = null;
let pendingStep: string | null = null;

export function setMountedJapam3DWorld(world: Japam3DWorld | null) {
  mounted = world;
  if (world && pendingStep) world.api.setStep?.(pendingStep);
}

export function getMountedJapam3DWorld() {
  return mounted;
}

export function offerPushpaFlowers(kind: string, count: number) {
  mounted?.api.offer?.(kind, count);
}

export function setUtsavStep(step: string) {
  pendingStep = step;
  mounted?.api.setStep?.(step);
}
