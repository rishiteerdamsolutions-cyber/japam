// Deity names and colours copied from Japam (src/data/deities.ts).
// The 100 kshetras, their landscapes and their deities live in destinations.js.
import { DESTINATIONS } from './destinations.js';

export const BIOMES = ['kshetra', 'vana', 'dravida', 'nagara', 'himalaya', 'ghat', 'samudra', 'maru', 'kamala', 'gokul', 'deva', 'shakti', 'giri', 'alpine', 'plateau', 'seshadri', 'yamuna', 'sangam', 'kerala', 'kaliforest'];
/** { id, name, biome, light, landmark, style, art, deity, flower, tree, animal, bird, vista, places } */
export const EPISODES = DESTINATIONS;

export const DEITIES = {
  rama: { name: 'Rama', color: '#2E8B57' },
  shiva: { name: 'Shiva', color: '#4FC3F7' },
  ganesh: { name: 'Ganesh', color: '#E53935' },
  surya: { name: 'Surya', color: '#FFD600' },
  shakthi: { name: 'Shakthi', color: '#C51162' },
  krishna: { name: 'Krishna', color: '#1A237E' },
  shanmukha: { name: 'Shanmukha', color: '#FF6F00' },
  venkateswara: { name: 'Venkateswara', color: '#6A1B9A' },
  hanuman: { name: 'Hanuman', color: '#FF6F00' },
  narasimha: { name: 'Narasimha', color: '#E65100' },
  lakshmi: { name: 'Lakshmi', color: '#FF8F00' },
  durga: { name: 'Durga', color: '#B71C1C' },
  saraswati: { name: 'Saraswati', color: '#00897B' },
  ayyappan: { name: 'Ayyappan', color: '#1B5E20' },
  jagannath: { name: 'Jagannath', color: '#0D47A1' },
  dattatreya: { name: 'Dattatreya', color: '#1565C0' },
  narayana: { name: 'Narayana', color: '#283593' },
  iskcon: { name: 'ISKCON', color: '#FF9800' },
  guru: { name: 'Guru', color: '#FBC02D' },
  shani: { name: 'Shani', color: '#37474F' },
  rahu: { name: 'Rahu', color: '#455A64' },
  ketu: { name: 'Ketu', color: '#5D4037' },
  saiBaba: { name: 'Sai Baba', color: '#FF8F00' },
  bramhamgaaru: { name: 'Bramhamgaaru', color: '#B71C1C' },
};
export const DEITY_IDS = Object.keys(DEITIES);
export const LEVELS_PER_EPISODE = 10;
export const TOTAL_LEVELS = 1000;
export const episodeOf = (levelIndex) => EPISODES[Math.min(99, Math.max(0, Math.floor(levelIndex / 10)))];
