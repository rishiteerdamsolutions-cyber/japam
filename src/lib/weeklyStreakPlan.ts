import type { DeityId } from '../data/deities';
import { FREE_WEEKLY_STREAK_DEITY_ID } from './freePaths';
import { istIsoWeekdayMon1Sun7FromYmd } from './weeklyStreakIst';

export { FREE_WEEKLY_STREAK_DEITY_ID };

/** Monday=1 … Sunday=7 (IST). */
export type StreakIsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Free weekly streak path. Surya, 108 japas once. Pro unlocks a deity per weekday. */
export const FREE_WEEKLY_STREAK_DEITY: Record<StreakIsoWeekday, DeityId> = {
  1: FREE_WEEKLY_STREAK_DEITY_ID,
  2: FREE_WEEKLY_STREAK_DEITY_ID,
  3: FREE_WEEKLY_STREAK_DEITY_ID,
  4: FREE_WEEKLY_STREAK_DEITY_ID,
  5: FREE_WEEKLY_STREAK_DEITY_ID,
  6: FREE_WEEKLY_STREAK_DEITY_ID,
  7: FREE_WEEKLY_STREAK_DEITY_ID,
};

export function weeklyStreakDeityAllowed(
  deityId: DeityId,
  proOrPremiumActive: boolean,
  lifetimeUsed = false,
): boolean {
  if (proOrPremiumActive) return true;
  if (deityId !== FREE_WEEKLY_STREAK_DEITY_ID) return false;
  return !lifetimeUsed;
}

export function defaultDeityForWeekday(wd: StreakIsoWeekday): DeityId {
  return FREE_WEEKLY_STREAK_DEITY[wd];
}

export function resolveStreakDeityForYmd(
  ymd: string,
  options: {
    isPro: boolean;
    proPlanByWeekday: Partial<Record<StreakIsoWeekday, DeityId>> | null;
  },
): DeityId {
  const wd = Number(istIsoWeekdayMon1Sun7FromYmd(ymd)) as StreakIsoWeekday;
  if (options.isPro && options.proPlanByWeekday) {
    const pick = options.proPlanByWeekday[wd];
    if (pick) return pick;
  }
  return defaultDeityForWeekday(wd);
}
