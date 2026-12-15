import {formatSnapshot} from './dual-screen-model.js';

// Main WebView owns all game state. Native only transports read-only JSON.
export function installDualScreen({read, copyText, doc = document, bridge = window.RogueDualNative}) {
  if (!bridge?.supported?.()) return;
  let active = false, last = '', timer = null, mode = 'other', lastContext = null;
  const root = doc.documentElement;
  const className = 'dual-screen-card-reader';
  function layout(c) {
    root.classList.toggle(className, !!(active && mode === 'card' && ['duel','online-duel'].includes(c?.screen) &&
      c.selected?.name && !doc.querySelector('#modal[open],#dual-screen-export[open]')));
  }
  function update() {
    timer = null;
    if (!active) return;
    try {
      const c = read(false);
      const json = JSON.stringify(c);
      if (json.length > 350000) throw new Error('Companion state exceeds transport limit');
      lastContext = c; layout(c);
      if (json !== last) { bridge.publish(json); last = json; }
    } catch (e) {
      layout(null); lastContext = null;
      const unavailable=JSON.stringify({screen:'unavailable'});
      if(last===unavailable)return;
      last=unavailable;bridge.publish(unavailable);
      console.warn('Dual-screen companion unavailable:', e?.message);
    }
  }
  function schedule() {
    if (active && timer === null) timer = setTimeout(update, 120);
  }
  const observer = new MutationObserver(schedule);
  function setActive(value) {
    active = !!value; mode = 'other';
    observer.disconnect(); clearTimeout(timer); timer = null; last = ''; lastContext = null;
    if (active) {
      // Do not watch animation class/style churn. A bounded timer handles status changes.
      observer.observe(doc.querySelector('#app'), {childList:true, subtree:true, characterData:true});
      observer.observe(doc.querySelector('#modal'), {attributes:true, attributeFilter:['open']});
      schedule();
    } else layout(null);
  }
  for (const event of ['pointerdown','pointerover','focusin','click']) doc.addEventListener(event,schedule,true);
  // Some state changes only patch attributes; sample at low cadence and skip identical JSON.
  setInterval(()=>{if(active && !doc.hidden) schedule();}, 500);
  function openExport() { if(active) { showSnapshotExport(read,copyText,doc); layout(null); } }
  window.RogueDualScreen = Object.freeze({setActive, setMode(next) {
    const nextMode = next === 'card' ? 'card' : 'other';
    if(mode!==nextMode){mode = nextMode; layout(lastContext); schedule();}
  }, openExport});
  setActive(bridge.available());
}

export function showSnapshotExport(read, copyText, doc = document) {
    if (doc.querySelector('#modal[open]') || doc.getElementById('dual-screen-export')) return;
    let c;
    try { c = read(true); } catch { return; }
    if (!['draft','shop','routes','reward','duel'].includes(c.screen)) return;
    const dialog = doc.createElement('dialog'); dialog.id = 'dual-screen-export'; dialog.className = 'dual-screen-export';
    const heading = doc.createElement('h2'); heading.textContent = 'Copy deck & run snapshot';
    const info = doc.createElement('p'); info.textContent = 'Review the text below. Copy it into any chat or notes app. Nothing is sent automatically.';
    const area = doc.createElement('textarea'); area.readOnly = true; area.value = formatSnapshot(c); area.setAttribute('aria-label','Game snapshot');
    const copy = doc.createElement('button'); copy.textContent = 'Copy';
    const close = doc.createElement('button'); close.textContent = 'Close';
    const status = doc.createElement('p'); status.setAttribute('role','status');
    copy.onclick = async () => { if (await copyText(area.value)) status.textContent = 'Copied to clipboard.';
      else { area.focus(); area.select(); status.textContent = 'Select and copy the text manually.'; } };
    close.onclick = () => dialog.close(); dialog.addEventListener('close', () => dialog.remove());
    dialog.append(heading, info, area, copy, close, status); doc.body.append(dialog); dialog.showModal();
    // Keep the original prompt/inspection visible while the user reviews.
  }
