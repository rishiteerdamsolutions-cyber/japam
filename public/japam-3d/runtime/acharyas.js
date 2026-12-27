// Words for the three acharya lobbies. The app can show the same text as HTML: import { LOBBIES } or use Japam3D.LOBBIES.
export const LOBBIES = {
  shankara: {
    scene: 'lobby-shankara', name: 'Adi Shankaracharya', title: 'Advaita', gloss: 'Non-Dualism', era: 'c. 788 to 820 CE', birthplace: 'Kalady, Kerala',
    concept: 'Only one absolute reality, Brahman, exists. The individual soul, Atman, and Brahman are identical.', path: 'Jnana', pathGloss: 'Knowledge and self-realization',
  },
  ramanuja: {
    scene: 'lobby-ramanuja', name: 'Ramanujacharya', title: 'Vishishtadvaita', gloss: 'Qualified Non-Dualism', era: 'c. 1017 to 1137 CE', birthplace: 'Sriperumbudur, Tamil Nadu',
    concept: 'Souls and matter are real and distinct, yet exist as inseparable parts of the Supreme Being, Narayana.', path: 'Bhakti and Prapatti', pathGloss: 'Devotion and total surrender',
  },
  madhva: {
    scene: 'lobby-madhva', name: 'Madhvacharya', title: 'Dvaita', gloss: 'Dualism', era: 'c. 1238 to 1317 CE', birthplace: 'Pajaka, near Udupi, Karnataka',
    concept: 'God, Vishnu, individual souls and the material world are eternally and completely separate realities.', path: 'Bhakti', pathGloss: 'Selfless devotion and the grace of Vishnu',
  },
};
/** Words carved in the hall. Pass your own through the `text` option to translate them. */
export const LOBBY_WORDS = { concept: 'Core concept', era: 'Era', birthplace: 'Birthplace', philosophy: 'Philosophy', path: 'Path to liberation' };
