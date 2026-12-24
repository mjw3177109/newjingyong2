// Startup-only reader for the original demo's manually saved checkpoint.
// Reads the storage key exactly once and never mutates or repairs persisted bytes.
export function readStartupCheckpoint(storage,key,decode,maxBytes) {
  if(!storage || typeof storage.getItem!=='function' ||
     typeof decode!=='function' || typeof key!=='string' ||
     !Number.isSafeInteger(maxBytes) || maxBytes<1) {
    return {status:'storage-unavailable'};
  }
  let raw;
  try { raw=storage.getItem(key); }
  catch { return {status:'storage-unavailable'}; }
  if(raw===null)return {status:'empty'};
  if(typeof raw!=='string')return {status:'invalid'};
  let byteLength;
  try { byteLength=new TextEncoder().encode(raw).byteLength; }
  catch { return {status:'invalid'}; }
  if(byteLength>maxBytes)return {status:'oversize'};
  let checkpoint;
  try { checkpoint=decode(raw); }
  catch { return {status:'invalid'}; }
  if(!checkpoint || typeof checkpoint!=='object' ||
     !checkpoint.game || typeof checkpoint.game!=='object' ||
     !checkpoint.eventHistory || typeof checkpoint.eventHistory!=='object' ||
     Array.isArray(checkpoint.eventHistory)) {
    return {status:'invalid'};
  }
  return {status:'restored',checkpoint};
}
