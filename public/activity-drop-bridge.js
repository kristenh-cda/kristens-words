(() => {
  const embedded = new URLSearchParams(location.search).has('embedded');
  let pending = null;
  let timer = null;
  const style = document.createElement('style');
  style.textContent = '.activity-paused body { pointer-events: none; } .activity-paused *, .activity-paused *::before, .activity-paused *::after { animation-play-state: paused !important; }';
  document.head.appendChild(style);

  window.queueActivityDrop = (action) => {
    if (!embedded) {
      action();
      return;
    }
    if (pending) return;
    pending = action;
    document.body.inert = true;
    document.documentElement.classList.add('activity-paused');
    window.parent.postMessage({ type: 'activity-drop' }, location.origin);
  };

  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== window.parent ||
        event.data?.type !== 'resume-activity-drop' || !pending || timer !== null) return;
    timer = window.setTimeout(() => {
      const action = pending;
      pending = null;
      timer = null;
      document.body.inert = false;
      document.documentElement.classList.remove('activity-paused');
      action();
    }, 300);
  });
})();
