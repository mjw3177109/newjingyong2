// Versioned sidecar for Canvas V2 fields not represented by World Session V1.
// This preserves original-demo state; it does not decode or infer source-SWF data.
const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

export const LEGACY_WORLD_EXTENSION_VERSION = 1;
export const LEGACY_WORLD_EXTENSION_MAX_BYTES = 64 * 1024;

function hasOnlyDataProperties(value, allowed) {
  try {
    const keys = Reflect.ownKeys(value);
    return keys.length === allowed.length &&
      keys.every(key => typeof key === 'string' && allowed.includes(key) &&
        (() => { const d = Object.getOwnPropertyDescriptor(value, key); return d && Object.hasOwn(d, 'value') && d.enumerable; })()) &&
      allowed.every(key => Object.hasOwn(value, key));
  } catch { return false; }
}

function isJsonValue(value, seen = new Set()) {
  try {
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
    if (typeof value === 'number') return Number.isFinite(value);
    if (typeof value !== 'object' || seen.has(value)) return false;
    seen.add(value);
    if (Array.isArray(value)) {
      if (Object.getPrototypeOf(value) !== Array.prototype) return false;
      const keys = Reflect.ownKeys(value);
      if (keys.some(key => key !== 'length' && (typeof key !== 'string' || !/^(0|[1-9]\\d*)$/.test(key) || Number(key) >= value.length))) return false;
      for (let i=0;i<value.length;i++) { const d=Object.getOwnPropertyDescriptor(value,String(i)); if(!d||!Object.hasOwn(d,'value')||!d.enumerable||!isJsonValue(d.value,seen)) return false; }
      return true;
    }
    if (!isRecord(value)) return false;
    for (const key of Reflect.ownKeys(value)) { if(typeof key!=='string') return false; const d=Object.getOwnPropertyDescriptor(value,key); if(!d||!Object.hasOwn(d,'value')||!d.enumerable||!isJsonValue(d.value,seen)) return false; }
    return true;
  } catch { return false; }
  finally { if(value&&typeof value==='object') seen.delete(value); }
}

const cloneJson = value => { if(!isJsonValue(value)) return null; const text=JSON.stringify(value); return typeof text==='string'?JSON.parse(text):null; };

export function createLegacyWorldExtension(input) {
  if(!isRecord(input)||!hasOnlyDataProperties(input,['equipment','journal','eventHistory','techniqueProgression'])) return null;
  try { if(!isRecord(input.equipment)||!Array.isArray(input.journal)||!input.journal.every(x=>typeof x==='string')||!isRecord(input.eventHistory)||!isRecord(input.techniqueProgression)) return null; }
  catch { return null; }
  try {
    const canonical=cloneJson({format:'legacy-world-extension',version:LEGACY_WORLD_EXTENSION_VERSION,equipment:input.equipment,journal:input.journal,eventHistory:input.eventHistory,techniqueProgression:input.techniqueProgression});
    if(!canonical||!isRecord(canonical)||new TextEncoder().encode(JSON.stringify(canonical)).byteLength>LEGACY_WORLD_EXTENSION_MAX_BYTES) return null;
    return canonical;
  } catch { return null; }
}

export function parseLegacyWorldExtension(raw) {
  if(typeof raw!=='string'||new TextEncoder().encode(raw).byteLength>LEGACY_WORLD_EXTENSION_MAX_BYTES) return null;
  try {
    const value=JSON.parse(raw);
    if(!isRecord(value)||Object.keys(value).sort().join(',')!=='equipment,eventHistory,format,journal,techniqueProgression,version'||value.format!=='legacy-world-extension'||value.version!==LEGACY_WORLD_EXTENSION_VERSION) return null;
    return createLegacyWorldExtension({equipment:value.equipment,journal:value.journal,eventHistory:value.eventHistory,techniqueProgression:value.techniqueProgression});
  } catch { return null; }
}
