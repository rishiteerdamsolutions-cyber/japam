import { resolveDeityId, type DeityId } from '../data/deities';
import { FREE_JAPA_108_DEITY } from './freePaths';
import { free108RoundUsed } from './localFreeUse';

export { FREE_JAPA_108_DEITY };

/** Ganesha can be played once. Another 108 needs Pro. */
export function japa108DeityAllowed(deityId: DeityId, proOrPremiumActive: boolean): boolean {
  if (proOrPremiumActive) return true;
  if (deityId !== FREE_JAPA_108_DEITY) return false;
  return !free108RoundUsed('japa108');
}

export function parseJapa108Deity(raw: string | null): DeityId | null {
  return resolveDeityId(raw);
}
