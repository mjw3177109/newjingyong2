import { classifyLegacyRecoverySources } from './legacy-recovery-source-preflight.js';
import { BAMBOO_SESSION_STORAGE_KEY } from './bamboo-session-storage.js';
import { decodeBambooSession } from './bamboo-session-codec.js';
import { MULTI_ENEMY_SESSION_KEY, decodeMultiEnemySession } from './multi-enemy-session-storage.js';
import { decodeBambooEntry, BAMBOO_ENTRY_STORAGE_KEY } from './bamboo-entry-validation.js';
import { decodeDemoProgressCheckpoint } from './demo-progress-checkpoint.js';
import { parseMultiEnemyCombatSave } from './multi-enemy-combat-save.js';
import { isApprovedMultiEnemyEncounter } from './multi-enemy-encounter-catalog.js';
import { ACTORS } from './demo-data.js';

// Re-export the canonical key for startup consumers and focused preflight tests.
export { BAMBOO_ENTRY_STORAGE_KEY };

function blocked(reason, raw = {}) {
  return Object.freeze({ status: 'blocked', reason, preserveStoredData: true,
    raw: Object.freeze(raw), candidates: Object.freeze({}) });
}

// Capture each key exactly once. All later startup recovery consumes this immutable
// snapshot; loaders must not re-read Storage after the decision has been made.
export function inspectLegacyRecoveryStorage(storage) {
  if (storage === null || storage === undefined) {
    return Object.freeze({ status: 'empty', reason: null, preserveStoredData: true,
      raw: Object.freeze({ bambooSession: null, bambooEntry: null, multiEnemySession: null }),
      candidates: Object.freeze({}) });
  }
  let bambooSessionRaw, bambooEntryRaw, multiEnemySessionRaw;
  try {
    bambooSessionRaw = storage.getItem(BAMBOO_SESSION_STORAGE_KEY);
    bambooEntryRaw = storage.getItem(BAMBOO_ENTRY_STORAGE_KEY);
    multiEnemySessionRaw = storage.getItem(MULTI_ENEMY_SESSION_KEY);
  } catch {
    return blocked('storage-read-failed');
  }
  const raw = Object.freeze({ bambooSession: bambooSessionRaw, bambooEntry: bambooEntryRaw,
    multiEnemySession: multiEnemySessionRaw });
  const classified = classifyLegacyRecoverySources({
    bambooSessionPresent: bambooSessionRaw !== null,
    bambooEntryPresent: bambooEntryRaw !== null,
    multiEnemySessionPresent: multiEnemySessionRaw !== null
  });
  if (classified.status === 'blocked') return blocked(classified.reason, raw);
  if (classified.status === 'empty') return Object.freeze({ ...classified, raw, candidates: Object.freeze({}), preserveStoredData: true });

  const candidates = {};
  if (classified.sources.bambooSession) {
    const session = decodeBambooSession(bambooSessionRaw);
    const entry = decodeBambooEntry(bambooEntryRaw);
    if (!session || !entry) return blocked('invalid-bamboo-payload', raw);
    candidates.bamboo = Object.freeze({ session, entry });
  }
  if (classified.sources.multiEnemy) {
    const session = decodeMultiEnemySession(multiEnemySessionRaw);
    if (!session) return blocked('invalid-multi-enemy-payload', raw);
    const checkpoint = decodeDemoProgressCheckpoint(session.checkpoint);
    const combatSave = parseMultiEnemyCombatSave(session.combatSave);
    if (!checkpoint || !combatSave || !isApprovedMultiEnemyEncounter(combatSave.encounter) ||
        checkpoint.game.player.hp !== combatSave.playerHp ||
        checkpoint.game.combat !== null || checkpoint.game.dialog !== '' ||
        !['active', 'completed'].includes(checkpoint.game.quest)) {
      return blocked('invalid-multi-enemy-business-state', raw);
    }
    const gate = checkpoint.game.quest === 'active' ? ACTORS.bandit : ACTORS.elder;
    const distance = Math.abs(checkpoint.game.player.x - gate.x) +
      Math.abs(checkpoint.game.player.y - gate.y);
    if (distance !== 1) return blocked('invalid-multi-enemy-entry-position', raw);
    candidates.multiEnemy = Object.freeze({ session, checkpoint, combatSave });
  }
  return Object.freeze({ status: 'candidate', reason: null, preserveStoredData: true,
    sources: classified.sources, raw, candidates: Object.freeze(candidates) });
}
