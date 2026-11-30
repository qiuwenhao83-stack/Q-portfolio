import React, { useEffect, useRef, useState } from 'react';

const PASSWORD_HASH = '314e3b4178ad48cc56b4ccb3e7f95a3bbca42f88b96f1727cb35d767b3fefa46';

export default function EditorAccess({ onUnlock, onCancel }) {
  const dialog = useRef(null), input = useRef(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    const node = dialog.current, previous = document.activeElement;
    node.showModal(); input.current.focus();
    return () => { node.close(); previous?.focus?.({ preventScroll: true }); };
  }, []);
  const submit = async event => {
    event.preventDefault();
    if (checking) return;
    setChecking(true); setError('');
    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input.current.value));
      const hash = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
      if (hash === PASSWORD_HASH) { input.current.value = ''; onUnlock(); return; }
      setError('密码错误，请重新输入');
      input.current.value = ''; input.current.focus();
    } catch {
      setError('无法验证密码，请通过 HTTPS 或本地地址打开网站');
    }
    setChecking(false);
  };
  return <dialog ref={dialog} className="visualEditorAuth" aria-labelledby="editor-access-title"
    data-editor-ignore onCancel={event => { event.preventDefault(); onCancel(); }}>
    <form onSubmit={submit}>
      <h2 id="editor-access-title">进入编辑器</h2>
      <label htmlFor="editor-access-password">编辑密码</label>
      <input ref={input} id="editor-access-password" type="password" autoComplete="current-password"
        required aria-invalid={Boolean(error)} aria-describedby="editor-access-error" />
      <p id="editor-access-error" role="alert">{error}</p>
      <div><button type="button" onClick={onCancel}>取消</button>
        <button type="submit" disabled={checking}>{checking ? '验证中…' : '进入编辑器'}</button></div>
    </form>
  </dialog>;
}
