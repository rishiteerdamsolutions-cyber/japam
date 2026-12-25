import { useNavigate } from 'react-router-dom';
import { withReturnTo } from '../lib/navigationReturn';
import { LevelsYatra } from '../components/japam3d/LevelsYatra';
import { useUnlockStore } from '../store/unlockStore';
import { getFirstLockedLevelIndex } from '../lib/levelGates';
import type { GameMode } from '../types';

export function LevelsPage() {
  const navigate = useNavigate();
  const levelsUnlocked = useUnlockStore((s) => s.levelsUnlocked);

  const handleSelectLevel = (levelIndex: number, mode: GameMode) => {
    const firstLock = getFirstLockedLevelIndex(mode);
    const isLocked = levelIndex >= firstLock && levelsUnlocked === false;
    const gameState = withReturnTo('/levels');
    if (isLocked) {
      navigate(`/game?mode=${encodeURIComponent(mode)}&level=${levelIndex}`, { state: gameState });
      return;
    }
    navigate(`/game?mode=${encodeURIComponent(mode)}&level=${levelIndex}`, { state: gameState });
  };

  return <LevelsYatra onSelectLevel={handleSelectLevel} />;
}
