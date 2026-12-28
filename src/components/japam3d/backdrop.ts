import type { Japam3DWorld } from './japam3d';

let now: Japam3DWorld | null = null;
export const setBackdrop3D = (w: Japam3DWorld | null) => { now = w; };
/**
 * The world that stands behind the page now, or null. Always safe to call:
 *   backdrop3D()?.api.offer?.('tulasi', 5)     flowers fall in Pushpa Aradhana
 *   backdrop3D()?.api.setStep?.('mala')        Ganesh Utsav follows its steps
 */
export const backdrop3D = () => now;
