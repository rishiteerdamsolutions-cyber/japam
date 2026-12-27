import { useEffect, useState, type ReactNode } from 'react';
import { JapamWorld } from './JapamWorld';
import { ACHARYAS, DEFAULT_LOBBY, type AcharyaLobbyId } from './acharyas';
import { JAPAM_3D_ON, type Japam3DWorld } from './japam3d';

type LobbyProps = {
  /** Which hall. Leave out to use VITE_JAPAM_LOBBY. */
  lobby?: AcharyaLobbyId;
  /** Your landing page content: logo, headline, sign-in buttons. It sits over the hall. */
  children?: ReactNode;
  /** True lets people drag to look around and tap the statue and stones. Page scrolling does not work over the hall then. */
  interactive?: boolean;
  /** Camera flight when the hall opens. */
  intro?: boolean;
  onWorld?: (world: Japam3DWorld) => void;
  className?: string;
};

/** A landing page hall with the great statue of one acharya. Without 3D it shows a still picture of the same hall. */
export function AcharyaLobby({ lobby = DEFAULT_LOBBY, children, interactive = false, intro = true, onWorld, className = 'relative min-h-dvh w-full' }: LobbyProps) {
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => { setUnavailable(false); }, [lobby]);
  const wide = typeof window !== 'undefined' && window.innerWidth > window.innerHeight;
  const poster = `/japam-3d/assets/posters/lobby-${lobby}${wide ? '-wide' : ''}.webp`;
  return (
    <section className={className} style={{ backgroundColor: '#1d0b12', isolation: 'isolate' }} aria-label={`${ACHARYAS[lobby].name}, ${ACHARYAS[lobby].title}`}>
      <div className="absolute inset-0 overflow-hidden" style={{ zIndex: 0 }}>
        {JAPAM_3D_ON && !unavailable ? (
          <JapamWorld
            key={lobby}
            className="h-full w-full"
            options={{ scene: `lobby-${lobby}`, interactive, intro, labels: false, poster, text: ACHARYAS[lobby] }}
            onWorld={onWorld}
            onUnavailable={() => setUnavailable(true)}
          />
        ) : (
          <img src={poster} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      {/* Touches pass through empty parts of this layer to the hall; buttons and links still work. */}
      <div className="relative min-h-[inherit] pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_input]:pointer-events-auto [&_[data-landing-hit]]:pointer-events-auto" style={{ zIndex: 1 }}>{children}</div>
    </section>
  );
}

/** The same teaching as readable page text, for phones, screen readers and search engines. Place it anywhere on the page. */
export function AcharyaTeaching({ lobby = DEFAULT_LOBBY, className }: { lobby?: AcharyaLobbyId; className?: string }) {
  const a = ACHARYAS[lobby];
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
