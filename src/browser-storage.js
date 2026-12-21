// Resolve browser storage once without allowing a throwing global getter or method getter
// to abort game startup. Resolve each operation method at call time so browser instrumentation
// and late method-getter failures remain observable; always preserve the native Storage receiver.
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
      getItem(key) {
        const method = target.getItem;
        if (typeof method !== 'function') throw new TypeError('Storage.getItem is unavailable');
        return Reflect.apply(method, target, [key]);
      },
      setItem(key, value) {
        const method = target.setItem;
        if (typeof method !== 'function') throw new TypeError('Storage.setItem is unavailable');
        return Reflect.apply(method, target, [key, value]);
      },
      removeItem(key) {
        const method = target.removeItem;
        if (typeof method !== 'function') throw new TypeError('Storage.removeItem is unavailable');
        return Reflect.apply(method, target, [key]);
      }
    });
  } catch {
    return null;
  }
}
