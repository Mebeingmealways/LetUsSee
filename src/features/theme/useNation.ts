import { create } from "zustand";
import { type Nation, applyNation } from "./nations";

interface NationState {
  nation: Nation;
  setNation: (n: Nation) => void;
}

export const useNation = create<NationState>((set) => ({
  nation: "water",
  setNation: (n) => {
    applyNation(n);
    set({ nation: n });
  },
}));
