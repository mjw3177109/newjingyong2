// Optional original-demo checkpoint storage, separate from V2 game saves.
// Callers explicitly provide a Storage-like object; no implicit browser writes.
import {encodeBambooSession, decodeBambooSession} from './bamboo-session-codec.js';

export const BAMBOO_SESSION_STORAGE_KEY = 'newjingyong2:bamboo-session:v1';

function restorePreviousValue(storage, previous) {
 try {
   if (previous === null) storage.removeItem(BAMBOO_SESSION_STORAGE_KEY);
   else storage.setItem(BAMBOO_SESSION_STORAGE_KEY, previous);
   return storage.getItem(BAMBOO_SESSION_STORAGE_KEY) === previous;
 } catch {
   return false;
 }
}

export function saveBambooSession(storage, session) {
 const encoded = encodeBambooSession(session);
 if (encoded === null || !storage) return false;
 let previous;
 let captured = false;
 try {
   if (typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') return false;
   // Never mutate storage unless the prior value was captured successfully.
   previous = storage.getItem(BAMBOO_SESSION_STORAGE_KEY);
   captured = true;
   storage.setItem(BAMBOO_SESSION_STORAGE_KEY, encoded);
   if (storage.getItem(BAMBOO_SESSION_STORAGE_KEY) === encoded) return true;
 } catch {
   // Storage adapters may throw after applying a write (for example quota/security
   // failures); treat every post-capture failure as a transaction requiring rollback.
 }
 if (captured) restorePreviousValue(storage, previous);
 return false;
}

export function loadBambooSession(storage) {
 if (!storage) return null;
 try {
   if (typeof storage.getItem !== 'function') return null;
   return decodeBambooSession(storage.getItem(BAMBOO_SESSION_STORAGE_KEY));
 } catch {
   return null;
 }
}

export function clearBambooSession(storage) {
 if (!storage) return false;
 try {
   if (typeof storage.removeItem !== 'function') return false;
   storage.removeItem(BAMBOO_SESSION_STORAGE_KEY);
   // Some Storage-like adapters silently ignore deletes. Verify removal before
   // allowing callers to reset game state and assume the checkpoint is gone.
   return typeof storage.getItem === 'function' && storage.getItem(BAMBOO_SESSION_STORAGE_KEY) === null;
 } catch {
   return false;
 }
}
