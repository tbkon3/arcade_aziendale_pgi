'use strict';
async function syncTV() {
  try {
    const res = await fetch('/api/tv');
    if (res.status === 401) return location.reload();
    const s = await res.json();
    if (s.code) return location.reload();
    document.querySelector('#pin').textContent = s.pin || 'Riprova';
  } catch {
    document.querySelector('#pin').textContent = 'Offline';
  }
  setTimeout(syncTV, 1300);
}
syncTV();
