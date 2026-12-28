import { useEffect, useState, type ReactNode } from 'react';
import { JapamWorld } from './JapamWorld';
import { ACHARYAS, LOBBY_IDS, setLobby, useLobby, type AcharyaLobbyId } from './acharyas';
import { useDepth } from './depth';
import { JAPAM_3D_ON, type Japam3DWorld } from './japam3d';

type LobbyProps = {
  /** Your landing page content: logo, headline, sign-in buttons. It sits over the hall. */
  children?: ReactNode;
  /** Fixes one hall and hides the three buttons. Leave out to let visitors switch. */
  lobby?: AcharyaLobbyId;
  /** True lets people drag to look around and tap the statue and stones. Page scrolling does not work over the hall then. */
  interactive?: boolean;
  /** Camera flight when a hall opens. */
  intro?: boolean;
  onWorld?: (world: Japam3DWorld) => void;
  className?: string;
};

const posterOf = (id: AcharyaLobbyId) => `/japam-3d/assets/posters/lobby-${id}${typeof window !== 'undefined' && window.innerWidth > window.innerHeight ? '-wide' : ''}.webp`;

/** Three buttons, one for each acharya. AcharyaLobby shows them by itself; use this only to place them somewhere else as well. */
export function AcharyaSwitcher({ className = '' }: { className?: string }) {
  const now = useLobby();
  return (
    <div role="group" aria-label="Choose an acharya" className={`mx-auto grid w-full max-w-xl grid-cols-3 gap-2 ${className}`}>
      {LOBBY_IDS.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={now === id}
          onClick={() => setLobby(id)}
          className={`flex min-h-14 flex-col items-center justify-center rounded-2xl border px-1.5 py-2 text-center leading-tight transition-colors ${now === id ? 'border-amber-200 bg-amber-500 text-black' : 'border-amber-200/40 bg-black/60 text-amber-50 hover:bg-black/75'}`}
        >
          <span className="text-xs font-semibold sm:text-sm">{ACHARYAS[id].name}</span>
          <span className="mt-0.5 text-xs opacity-80">{ACHARYAS[id].title}</span>
        </button>
      ))}
    </div>
  );
}

/** A landing page hall with the great statue of one acharya, and buttons to walk over to the other two. Without 3D it shows a still picture of the same hall. */
export function AcharyaLobby({ lobby, children, interactive = false, intro = true, onWorld, className = 'relative min-h-dvh w-full' }: LobbyProps) {
  const chosen = useLobby();
  const id = lobby ?? chosen;
  const [unavailable, setUnavailable] = useState(false);
  const [world, setWorld] = useState<Japam3DWorld | null>(null);
  useEffect(() => () => setWorld(null), [id]);
  useDepth(interactive ? null : world);
  /** The still pictures of the other halls, fetched once this hall stands, so that a switch never shows an empty screen. */
  useEffect(() => { if (world && !lobby) for (const other of LOBBY_IDS) new Image().src = posterOf(other); }, [world, lobby]);
  return (
    <section className={className} style={{ backgroundColor: '#1d0b12', isolation: 'isolate', display: 'flex', flexDirection: 'column' }} aria-label={`${ACHARYAS[id].name}, ${ACHARYAS[id].title}`}>
      {/* The hall stays in view while longer content scrolls over it. */}
      <div className="absolute inset-0" style={{ zIndex: 0 }}>
        <div className="sticky top-0 h-dvh max-h-full overflow-hidden">
          {JAPAM_3D_ON && !unavailable ? (
            <JapamWorld
              key={id}
              className="h-full w-full"
              options={{ scene: `lobby-${id}`, interactive, intro, labels: false, poster: posterOf(id), text: ACHARYAS[id] }}
              onWorld={(w) => { setWorld(w); onWorld?.(w); }}
              onUnavailable={() => setUnavailable(true)}
            />
          ) : (
            <img src={posterOf(id)} alt="" className="h-full w-full object-cover" />
          )}
        </div>
      </div>
      {/* Touches pass through empty parts of this layer to the hall; buttons and links still work. */}
      <div className="relative flex-1 pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto" style={{ zIndex: 1 }}>{children}</div>
      {!lobby && (
        <div className="sticky bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-8 pointer-events-none" style={{ zIndex: 2 }}>
          <AcharyaSwitcher className="pointer-events-auto" />
        </div>
      )}
    </section>
  );
}

/** The teaching of the open hall as readable page text, for phones, screen readers and search engines. It follows the buttons. */
export function AcharyaTeaching({ lobby, className }: { lobby?: AcharyaLobbyId; className?: string }) {
  const chosen = useLobby();
  const a = ACHARYAS[lobby ?? chosen];
  const rows = [['Era', a.era], ['Birthplace', a.birthplace], ['Philosophy', `${a.title} (${a.gloss})`], ['Core concept', a.concept], ['Path to liberation', `${a.path}: ${a.pathGloss}`]];
  return (
    <div className={className}>
      <h2 className="font-serif text-2xl">{a.name}</h2>
      <dl className="mt-3 grid gap-2">
        {rows.map(([k, v]) => (<div key={k}><dt className="text-sm opacity-80">{k}</dt><dd className="text-base">{v}</dd></div>))}
      </dl>
    </div>
  );
}
