/* KTM Bikeville — tiny shared client store (prompt 24).
 * No library, no backend. Cart persisted in localStorage.
 * Subscribers: header badge, configurator "Add to cart", cart panel.
 */

export type CartItem = {
  bikeId: string;
  finishId: string;
  price: number;
  name: string;
  numeral: string;
};

type CartState = { items: CartItem[]; open: boolean };

const state: CartState = { items: [], open: false };
const listeners = new Set<() => void>();
const loaded = typeof localStorage !== "undefined" ? JSON.parse(localStorage.getItem("ktm:cart") ?? "null") : null;
if (loaded && Array.isArray(loaded.items)) state.items = loaded.items;

function persist() {
  if (typeof localStorage === "undefined") return;
  try { localStorage.setItem("ktm:cart", JSON.stringify(state)); } catch {}
}

function notify() {
  persist();
  listeners.forEach((fn) => fn());
}

export const cartStore = {
  get(): CartState { return state; },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  add(item: CartItem) {
    const exists = state.items.some(
      (i) => i.bikeId === item.bikeId && i.finishId === item.finishId
    );
    if (exists) return;
    state.items.push(item);
    notify();
  },
  remove(index: number) {
    state.items.splice(index, 1);
    notify();
  },
  setOpen(open: boolean) { state.open = open; notify(); },
  toggle() { state.open = !state.open; notify(); },
  subtotal() {
    return state.items.reduce((s, i) => s + i.price, 0);
  },
};
