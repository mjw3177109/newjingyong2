const lockedDocuments = new WeakSet();

export function installBambooRecoveryRuntimeLock(documentRef) {
  if (!documentRef || typeof documentRef.createElement !== 'function' ||
      !documentRef.body || typeof documentRef.addEventListener !== 'function') {
    return false;
  }
  if (lockedDocuments.has(documentRef)) return true;

  // Install the input barrier before touching presentation DOM. If overlay
  // construction fails, the page must still reject user input.
  const blockInput = event => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  for (const type of ['click', 'keydown', 'pointerdown', 'submit']) {
    documentRef.addEventListener(type, blockInput, true);
  }
  lockedDocuments.add(documentRef);

  try {
    const gate = documentRef.createElement('section');
    gate.setAttribute('role', 'alert');
    gate.setAttribute('aria-live', 'assertive');
    gate.dataset.recoveryLock = 'bamboo';
    gate.style.cssText = 'position:fixed;inset:0;z-index:10000;display:grid;place-content:center;gap:12px;padding:24px;background:rgba(12,18,16,.98);color:#fff;text-align:center;font:16px/1.6 system-ui';
    const heading = documentRef.createElement('h1');
    heading.textContent = '竹径存档状态不安全';
    const detail = documentRef.createElement('p');
    detail.textContent = '双键存档写入与回滚均未能验证。游戏操作已锁定；请勿刷新、关闭页面或继续覆盖存档。先备份浏览器数据，再进行人工恢复。';
    gate.append(heading, detail);
    documentRef.body.appendChild(gate);
  } catch {
    // The capture-phase barrier remains installed even if the visual layer
    // cannot be created (for example, a detached or restricted document).
  }
  return true;
}
