// Single-key verified checkpoint commit for an already validated next game state.
// The caller must publish the in-memory state only after status === 'saved'.
export function commitVerifiedCheckpoint(storage,key,raw,maxBytes){
  if(!storage||typeof key!=='string'||!key||typeof raw!=='string'||
     !Number.isSafeInteger(maxBytes)||maxBytes<1)return {status:'invalid'};
  try{
    if(new TextEncoder().encode(raw).byteLength>maxBytes)return {status:'invalid'};
  }catch{return {status:'invalid'};}
  let previous;
  try{previous=storage.getItem(key);}catch{return {status:'unavailable'};}
  try{
    storage.setItem(key,raw);
    if(storage.getItem(key)!==raw)throw new Error('checkpoint readback mismatch');
    return {status:'saved'};
  }catch{
    try{
      if(previous===null)storage.removeItem(key);
      else storage.setItem(key,previous);
      if(storage.getItem(key)!==previous)throw new Error('checkpoint rollback mismatch');
      return {status:'rolled_back'};
    }catch{return {status:'rollback_failed'};}
  }
}
