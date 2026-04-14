import { createStore } from "zustand/vanilla";

export type AppState = {
  hydrated: boolean;
};

export const appStore = createStore<AppState>(() => ({
  hydrated: false,
}));
