import { resolveDeityId, type DeityId } from '../data/deities';
import { FREE_JAPAM_COUNTER_AUTO_DEITY, FREE_JAPAM_COUNTER_MANUAL_DEITY } from './freePaths';

export type JapamCounterMode = 'manual' | 'auto';

export { FREE_JAPAM_COUNTER_AUTO_DEITY, FREE_JAPAM_COUNTER_MANUAL_DEITY };

/** One round is 108. Saving or finishing starts the count for another round. */
export const AUTO_JAPAM_SESSION_TARGET = 108;

/** Manual counter always starts at zero. */
export const MANUAL_JAPAM_COUNTER_INITIAL_COUNT = 0;

export function freeJapamCounterDeity(mode: JapamCounterMode): DeityId {
  return mode === 'auto' ? FREE_JAPAM_COUNTER_AUTO_DEITY : FREE_JAPAM_COUNTER_MANUAL_DEITY;
}

export function japamCounterDeityAllowed(
  deityId: DeityId,
  proOrPremiumActive: boolean,
  mode: JapamCounterMode = 'manual',
): boolean {
  if (proOrPremiumActive) return true;
  return deityId === freeJapamCounterDeity(mode);
}

export function parseJapamCounterDeity(raw: string | null): DeityId | null {
  return resolveDeityId(raw);
}
