import { AsyncLocalStorage } from "node:async_hooks";

// Store selection follows the asynchronous request even when demo and live traffic overlap.
declare global {
  var commandSkillScope: AsyncLocalStorage<boolean> | undefined;
}
const scope = globalThis.commandSkillScope ??= new AsyncLocalStorage<boolean>();
export const isDemoWorkspace = () => scope.getStore() === true;
export function inWorkspace<T>(demo: boolean, operation: () => T): T {
  return scope.run(demo, operation);
}

export function scopedStore<T extends object>(live: T, demo: T): T {
  const current = () => isDemoWorkspace() ? demo : live;
  return new Proxy(live, {
    get: (_, field) => Reflect.get(current(), field),
    set: (_, field, value) => Reflect.set(current(), field, value),
    deleteProperty: (_, field) => Reflect.deleteProperty(current(), field),
  });
}
