import { useSyncExternalStore } from "react";

type Listener = () => void;

export type Store<T> = {
  getState: () => T;
  setState: (change: (state: T) => Partial<T>) => void;
  subscribe: (listener: Listener) => () => void;
};

export function createStore<T extends object>(initialState: T): Store<T> {
  let state = initialState;
  const listeners = new Set<Listener>();

  return {
    getState: () => state,
    setState: (change) => {
      state = { ...state, ...change(state) };
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useStore<T, Part>(store: Store<T>, selector: (state: T) => Part): Part {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}
