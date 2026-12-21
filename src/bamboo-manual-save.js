// Manual-save adapter for the original demo's two-key bamboo recovery checkpoint.
// The entry checkpoint and region session are persisted by the existing compensating transaction.
function safeNotify(notify, message) {
  try { notify(message); } catch { /* UI notification failure must not change the persistence result. */ }
}

export function saveBambooManualProgress(session, persistPair, lockRuntime, notify) {
  if (!session || typeof persistPair !== 'function' || typeof lockRuntime !== 'function' ||
      typeof notify !== 'function') return false;

  let result;
  try { result = persistPair(session); } catch { result = null; }
  if (result?.status === 'saved') {
    safeNotify(notify, '山径进度已保存（入口快照与当前位置均已校验）');
    return true;
  }
  if (result?.status === 'rolled_back') {
    safeNotify(notify, '山径存档提交失败，旧记录已恢复；本次未保存');
    return false;
  }
  if (result?.status === 'rollback_failed') {
    let lockApplied = true;
    try { lockApplied = lockRuntime() !== false; } catch { lockApplied = false; }
    safeNotify(notify, lockApplied
      ? '山径存档恢复失败；游戏操作已锁定，请勿刷新或覆盖存档'
      : '山径存档恢复失败；锁定操作未能安装，请勿刷新或覆盖存档');
    return false;
  }
  safeNotify(notify, '山径存档预检或写入验证失败；当前进度未标记为已保存');
  return false;
}
