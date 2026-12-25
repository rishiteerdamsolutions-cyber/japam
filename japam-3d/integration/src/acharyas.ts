/** The three landing-page lobbies. These words are also carved on the stones inside the 3D hall, so change or translate them here only. */
export type AcharyaLobbyId = 'shankara' | 'ramanuja' | 'madhva';

export interface AcharyaWords {
  name: string;
  /** Name of the philosophy, and what it means. */
  title: string;
  gloss: string;
  era: string;
  birthplace: string;
  concept: string;
  path: string;
  pathGloss: string;
}

export const ACHARYAS: Record<AcharyaLobbyId, AcharyaWords> = {
  shankara: {
    name: 'Adi Shankaracharya', title: 'Advaita', gloss: 'Non-Dualism', era: 'c. 788 to 820 CE', birthplace: 'Kalady, Kerala',
    concept: 'Only one absolute reality, Brahman, exists. The individual soul, Atman, and Brahman are identical.',
    path: 'Jnana', pathGloss: 'Knowledge and self-realization',
  },
  ramanuja: {
    name: 'Ramanujacharya', title: 'Vishishtadvaita', gloss: 'Qualified Non-Dualism', era: 'c. 1017 to 1137 CE', birthplace: 'Sriperumbudur, Tamil Nadu',
    concept: 'Souls and matter are real and distinct, yet exist as inseparable parts of the Supreme Being, Narayana.',
    path: 'Bhakti and Prapatti', pathGloss: 'Devotion and total surrender',
  },
  madhva: {
    name: 'Madhvacharya', title: 'Dvaita', gloss: 'Dualism', era: 'c. 1238 to 1317 CE', birthplace: 'Pajaka, near Udupi, Karnataka',
    concept: 'God, Vishnu, individual souls and the material world are eternally and completely separate realities.',
    path: 'Bhakti', pathGloss: 'Selfless devotion and the grace of Vishnu',
  },
};

/** The lobby the landing page uses. Set VITE_JAPAM_LOBBY to shankara, ramanuja or madhva, then build again. */
export const DEFAULT_LOBBY: AcharyaLobbyId = (() => {
  const v = String(import.meta.env.VITE_JAPAM_LOBBY ?? '').trim().toLowerCase();
  return v === 'ramanuja' || v === 'madhva' ? v : 'shankara';
})();
