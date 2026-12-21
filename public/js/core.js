import { save, load, storageOk, currentRev } from './store.js';

// Transient UI selections that should not persist across reloads.
export const ui = {
  aid: '', sid: '', q: 0, filter: 'all', familySid: '', assessFilter: 'all', insightsAid: '', section: 'all', profile: '',
  requestFilter: 'open', dirty: false, thread: '', pages: { aid: '', list: [] }, supportBelow: 60, auditActor: 'all', parentTeacher: '',
};

let renderFn = () => {};
let timer;
export const onRender = (fn) => { renderFn = fn; };
export const render = () => renderFn();

export function notify(message) {
  const box = document.getElementById('notice');
  clearTimeout(timer);
  box.textContent = storageOk ? message : `${message} Browser storage is unavailable; changes will not survive a reload.`;
  timer = setTimeout(() => { box.textContent = ''; }, 7000);
}

// The rendered revision binds every form to the data it was drawn from.
export function commit(message, focus) {
  const stale = ui.renderedRev !== undefined && ui.renderedRev !== currentRev();
  if (stale) load();
  if (stale || !save()) {
    ui.dirty = false;
    renderFn();
    notify('Another tab changed this data first, so your last action was not saved. The view now shows the latest data — please check and try again.');
    return false;
  }
  renderFn();
  if (focus) document.getElementById(focus)?.focus();
  if (message) notify(message);
  return true;
}

export const go = (hash) => { location.hash = hash; };
export const text = (fd, name) => String(fd.get(name) ?? '').trim();
