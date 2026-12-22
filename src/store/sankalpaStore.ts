import { create } from 'zustand';
import type { DeityId } from '../data/deities';
import { loadRemoteSankalpa, saveRemoteSankalpa } from '../lib/sankalpaApi';
import type { SankalpaDeityTarget, SankalpaPlan } from '../lib/sankalpaPlan';
import { understandWish, type SankalpaIntent, type SankalpaSeverity } from '../lib/sankalpaModel';

const LOCAL_KEY = 'japam_sankalpa_v1';

export type SankalpaRecord = {
  id: string;
  wish: string;
  intent: SankalpaIntent;
  severity: SankalpaSeverity;
  reasonKey: string;
  duties: SankalpaDeityTarget[];
  status: 'active' | 'complete';
  createdAt: number;
  completedAt: number | null;
};

function readLocal(): SankalpaRecord | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SankalpaRecord;
    return parsed && typeof parsed.wish === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function writeLocal(record: SankalpaRecord | null) {
  try {
    if (!record) localStorage.removeItem(LOCAL_KEY);
    else localStorage.setItem(LOCAL_KEY, JSON.stringify(record));
  } catch {
    /* ignore */
  }
}

type SankalpaState = {
  record: SankalpaRecord | null;
  loaded: boolean;
  load: (uid?: string | null) => Promise<void>;
  savePlan: (wish: string, plan: SankalpaPlan) => Promise<SankalpaRecord>;
  addJapas: (deityId: DeityId, count: number) => Promise<void>;
  flush: () => Promise<void>;
  clear: () => Promise<void>;
};

let remoteSaveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleRemoteSave(record: SankalpaRecord | null) {
  if (remoteSaveTimer) clearTimeout(remoteSaveTimer);
  remoteSaveTimer = setTimeout(() => {
    remoteSaveTimer = null;
    void saveRemoteSankalpa(record);
  }, 700);
}

export const useSankalpaStore = create<SankalpaState>((set, get) => ({
  record: null,
  loaded: false,

  load: async (uid) => {
    const local = readLocal();
    if (local) set({ record: local, loaded: true });
    if (!uid) {
      set({ loaded: true });
      return;
    }
    const remote = await loadRemoteSankalpa();
    if (remote) {
      writeLocal(remote);
      set({ record: remote, loaded: true });
      return;
    }
    set({ record: local, loaded: true });
  },

  savePlan: async (wish, plan) => {
    const understood = await understandWish(wish);
    if (understood.harmful) {
      throw new Error('harmful-sankalpa');
    }
    const record: SankalpaRecord = {
      id: `sk_${Date.now()}`,
      wish: wish.trim(),
      intent: plan.intent,
      severity: plan.severity,
      reasonKey: plan.reasonKey,
      duties: plan.duties.map((d) => ({ ...d, done: 0 })),
      status: 'active',
      createdAt: Date.now(),
      completedAt: null,
    };
    writeLocal(record);
    set({ record });
    if (remoteSaveTimer) {
      clearTimeout(remoteSaveTimer);
      remoteSaveTimer = null;
    }
    await saveRemoteSankalpa(record);
    return record;
  },

  addJapas: async (deityId, count) => {
    let current = get().record;
    if (!current) {
      current = readLocal();
      if (current) set({ record: current, loaded: true });
    }
    if (!current || current.status !== 'active' || count <= 0) return;
    const duties = current.duties.map((d) =>
      d.deityId === deityId ? { ...d, done: Math.min(d.target, d.done + count) } : d,
    );
    const complete = duties.every((d) => d.done >= d.target);
    const next: SankalpaRecord = {
      ...current,
      duties,
      status: complete ? 'complete' : 'active',
      completedAt: complete ? Date.now() : null,
    };
    writeLocal(next);
    set({ record: next });
    scheduleRemoteSave(next);
  },

  flush: async () => {
    if (remoteSaveTimer) {
      clearTimeout(remoteSaveTimer);
      remoteSaveTimer = null;
    }
    await saveRemoteSankalpa(get().record);
  },

  clear: async () => {
    if (remoteSaveTimer) {
      clearTimeout(remoteSaveTimer);
      remoteSaveTimer = null;
    }
    writeLocal(null);
    set({ record: null });
    await saveRemoteSankalpa(null);
  },
}));
