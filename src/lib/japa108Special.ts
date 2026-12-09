import { resolveDeityId, type DeityId } from '../data/deities';
import { FREE_JAPA_108_DEITY } from './freePaths';

export { FREE_JAPA_108_DEITY };

/** Ganesha can play 108 again and again. Other Devatās need Pro. */
export function japa108DeityAllowed(deityId: DeityId, proOrPremiumActive: boolean): boolean {
  if (proOrPremiumActive) return true;
  return deityId === FREE_JAPA_108_DEITY;
}

export function parseJapa108Deity(raw: string | null): DeityId | null {
  return resolveDeityId(raw);
}
