import { DEITY_IDS, type DeityId, type PlayableDeityId } from '../data/deities';
import type { GameMode } from '../types';

/**
 * Every Ista Devata can be played. The Pro gate is level 6 (after the first 108 japas),
 * not the deity picker. Finished levels stay finished and can be played again.
 */
export function istaDevataDeityAllowed(_deityId: DeityId, _proOrPremiumActive: boolean): boolean {
  return true;
}

export function isPlayableDeityMode(mode: GameMode): mode is PlayableDeityId {
  return mode !== 'general' && (DEITY_IDS as readonly string[]).includes(mode);
}
