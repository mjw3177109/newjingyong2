// Resolve browser storage once without allowing a throwing global getter or method getter
// to abort game startup. The returned facade preserves the native Storage receiver.
export function resolveBrowserStorage(scope = globalThis) {
  if (scope === null || (typeof scope !== 'object' && typeof scope !== 'function')) return null;

  try {
    const target = scope.localStorage;
    if (!target) return null;

    const getItem = target.getItem;
    const setItem = target.setItem;
    const removeItem = target.removeItem;
    if (typeof getItem !== 'function' ||
        typeof setItem !== 'function' ||
        typeof removeItem !== 'function') return null;

    return Object.freeze({
      getItem(key) { return Reflect.apply(getItem, target, [key]); },
      setItem(key, value) { return Reflect.apply(setItem, target, [key, value]); },
      removeItem(key) { return Reflect.apply(removeItem, target, [key]); }
    });
  } catch {
    return null;
  }
}
