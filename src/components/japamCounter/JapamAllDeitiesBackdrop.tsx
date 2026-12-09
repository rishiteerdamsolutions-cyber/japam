import { DEITIES, EXCLUSIVE_ISTA_PATH_IDS } from '../../data/deities';
import { JapamMosaicBackdrop } from './JapamMosaicBackdrop';

/** Mixed “all devatas” mosaic. Own-path deities stay off this collage (they use their own backdrop). */
const EXCLUSIVE = new Set<string>(EXCLUSIVE_ISTA_PATH_IDS);
const ALL_DEITY_IMAGES = DEITIES.filter((d) => !EXCLUSIVE.has(d.id)).map((d) => d.image);

/** Stagger deity assignment so adjacent tiles rarely repeat the same image. */
function imageForTile(tileIndex: number): string {
  const n = ALL_DEITY_IMAGES.length;
  const row = Math.floor(tileIndex / 4);
  const col = tileIndex % 4;
  const offset = (row * 3 + col * 5) % n;
  return ALL_DEITY_IMAGES[(tileIndex + offset) % n];
}

/**
 * All-deity mosaic for All Deity Japa and shared chrome.
 * Sai Baba and Bramhamgaaru are omitted here; their own japa uses their portrait.
 */
export function JapamAllDeitiesBackdrop() {
  return (
    <JapamMosaicBackdrop
      resolveTileImage={imageForTile}
      washImageUrl={ALL_DEITY_IMAGES[Math.floor(ALL_DEITY_IMAGES.length / 2)]}
    />
  );
}
