import { useEffect } from "react";
import { create } from "zustand";
import { loadIdentity, saveIdentity, type IdentityRow } from "@/lib/db";
import { applyNation, type Nation } from "@/features/theme/nations";
import { useNation } from "@/features/theme/useNation";

function generateUuid(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  const bytes = c!.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

interface IdentityState {
  identity: IdentityRow | null;
  loading: boolean;
  initialized: boolean;
  init: () => Promise<void>;
  complete: (input: {
    name: string;
    age: number;
    nation: Nation;
    handle?: string;
  }) => Promise<IdentityRow>;
}

export const useIdentityStore = create<IdentityState>((set, get) => ({
  identity: null,
  loading: true,
  initialized: false,
  async init() {
    if (get().initialized) return;
    set({ initialized: true });
    const existing = await loadIdentity();
    if (existing) {
      applyNation(existing.nation);
      useNation.getState().setNation(existing.nation);
    }
    set({ identity: existing, loading: false });
  },
  async complete(input) {
    const row = await saveIdentity({
      uuid: get().identity?.uuid ?? generateUuid(),
      name: input.name.trim(),
      age: input.age,
      nation: input.nation,
      handle: input.handle?.trim() || undefined,
    });
    applyNation(row.nation);
    useNation.getState().setNation(row.nation);
    set({ identity: row });
    return row;
  },
}));

/** React-friendly wrapper: subscribes to the store and triggers init once. */
export function useIdentity() {
  const identity = useIdentityStore((s) => s.identity);
  const loading = useIdentityStore((s) => s.loading);
  const init = useIdentityStore((s) => s.init);
  const complete = useIdentityStore((s) => s.complete);
  useEffect(() => {
    init();
  }, [init]);
  return { identity, loading, complete };
}
