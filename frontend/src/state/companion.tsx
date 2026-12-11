// Companion store: a small React context that owns the persisted companion and
// keeps storage in sync. The rest of the app reads/writes through useCompanion().

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Companion } from "../lib/types";
import { companionStore } from "../lib/storage";

interface CompanionContextValue {
  companion: Companion | null;
  loaded: boolean;
  /** Create or replace the companion. */
  setCompanion: (c: Companion) => void;
  /** Patch the current companion (no-op if none). */
  update: (patch: Partial<Companion>) => void;
  /** Forget everything and return to a blank slate. */
  reset: () => void;
}

const Ctx = createContext<CompanionContextValue | null>(null);

export function CompanionProvider({ children }: { children: ReactNode }) {
  const [companion, setCompanionState] = useState<Companion | null>(null);
  const [loaded, setLoaded] = useState(false);
  const latest = useRef<Companion | null>(null);

  // Hydrate from local storage on first mount.
  useEffect(() => {
    let alive = true;
    companionStore.load().then((c) => {
      if (!alive) return;
      latest.current = c;
      setCompanionState(c);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const persist = useCallback((c: Companion | null) => {
    latest.current = c;
    setCompanionState(c);
    if (c) companionStore.save(c);
    else companionStore.clear();
  }, []);

  const setCompanion = useCallback(
    (c: Companion) => persist({ ...c, lastSeen: Date.now() }),
    [persist]
  );

  const update = useCallback(
    (patch: Partial<Companion>) => {
      const cur = latest.current;
      if (!cur) return;
      persist({ ...cur, ...patch });
    },
    [persist]
  );

  const reset = useCallback(() => persist(null), [persist]);

  return (
    <Ctx.Provider value={{ companion, loaded, setCompanion, update, reset }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCompanion(): CompanionContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCompanion must be used inside <CompanionProvider>");
  return v;
}
