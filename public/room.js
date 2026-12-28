// The online version. One browser runs the game in worker.js and the others join it with a four-letter code.
// The laptop version (server.mjs) does not use this file.
const Q = new URLSearchParams(location.search); export const ONLINE = !location.port || Q.has('online');
const extra = location.port ? '&online' : '', ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
const link = (page, r) => `${location.origin}/${page}?r=${r}${extra}`, socket = () => new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`);
const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ', newCode = () => [...crypto.getRandomValues(new Uint8Array(4))].map(n => letters[n % letters.length]).join('');

export function online(hello, on) {
  const early = [], api = { send: m => early.push(m) }; const got = text => { const m = JSON.parse(text); if (m.v) { if (api.v && api.v !== m.v) return location.reload(); api.v = m.v; } on(m); };
  const ready = send => { api.send = send; send(hello); on({ t: 'up' }); for (const m of early.splice(0)) send(m); };
  if (hello.t === 'screen') host(ready, got, true); else if (Q.get('r')) join(Q.get('r').toUpperCase(), ready, got, on, api); else ask(hello.t).then(r => r ? location.assign(link(hello.t === 'god' ? 'god' : 'play', r)) : host(ready, got, false));
  return api;
}

// This browser runs the game. With open, others can join it through a room code.
function host(ready, got, open) {
  const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), peers = new Map(); let ws, used = Date.now();
  w.onmessage = ({ data: m }) => { if (m.id === 'me') return m.s && got(m.s); const p = peers.get(m.id); if (!p) return; if (m.end) return drop(m.id); p.send(m.s); };
  w.postMessage({ t: 'open', id: 'me', local: true }); ready(m => w.postMessage({ t: 'msg', id: 'me', m })); if (!open) return;
  let code = sessionStorage.room || (sessionStorage.room = newCode()); const key = sessionStorage.key || (sessionStorage.key = crypto.randomUUID());
  function drop(id) { const p = peers.get(id); if (!p) return; peers.delete(id); p.close(); w.postMessage({ t: 'gone', id }); }
  function meet(id) {
    const pc = new RTCPeerConnection(ICE), ch = pc.createDataChannel('game'), tell = d => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'to', id, d })); let relay = false; used = Date.now();
    const p = { direct: () => ch.readyState === 'open', send: s => { if (p.direct()) { if (ch.bufferedAmount < 200000) ch.send(s); } else if (relay) tell({ g: s }); }, close: () => pc.close(), hear: async d => { if (d.sdp) await pc.setRemoteDescription(d.sdp); else if (d.ice) await pc.addIceCandidate(d.ice).catch(() => {}); else if (d.g) { relay = true; w.postMessage({ t: 'msg', id, m: JSON.parse(d.g) }); } } };
    peers.set(id, p); w.postMessage({ t: 'open', id }); pc.onicecandidate = e => e.candidate && tell({ ice: e.candidate }); ch.onmessage = e => { used = Date.now(); w.postMessage({ t: 'msg', id, m: JSON.parse(e.data) }); }; ch.onclose = () => drop(id);
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && !relay) drop(id); }; pc.setLocalDescription().then(() => tell({ sdp: pc.localDescription }));
  }
  (function dial() {
    ws = socket(); ws.onopen = () => ws.send(JSON.stringify({ t: 'host', r: code, key, url: link('play', code) }));
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'taken') { code = sessionStorage.room = newCode(); ws.close(); } else if (m.t === 'hosting') w.postMessage({ t: 'info', info: { url: `${location.host}/play`, code, svg: m.svg, god: link('god', code) } }); else if (m.t === 'met') meet(m.id); else if (m.t === 'from') peers.get(m.id)?.hear(m.d); else if (m.t === 'gone') { const p = peers.get(m.id); if (p && !p.direct()) drop(m.id); } };
    ws.onclose = () => { for (const [id, p] of peers) if (!p.direct()) drop(id); if (Date.now() - used < 36e5) setTimeout(dial, 800); }; // a forgotten tab stops asking after an hour
  })();
}

// Join a game that another browser runs.
function join(code, ready, got, on, api) {
  let tries = 0; (function dial() {
    const ws = socket(), pc = new RTCPeerConnection(ICE); let live = false, over = false, ch, timer; const tell = d => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'to', d }));
    const end = wait => { if (over) return; over = true; clearTimeout(timer); pc.close(); ws.close(); if (api.quit) return; on({ t: 'down' }); setTimeout(dial, wait); }, start = send => { if (live) return; live = true; tries = 0; clearTimeout(timer); ready(send); };
    const hear = text => { if (over) return; const m = JSON.parse(text); if (['full', 'refused', 'replaced'].includes(m.t)) api.quit = true; got(text); };
    addEventListener('pagehide', () => pc.close()); // tells the game at once that this player left
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', r: code }));
    ws.onmessage = async e => { const m = JSON.parse(e.data); if (m.t === 'none') { on({ t: 'nobody', code, tries: ++tries }); return end(Math.min(4000, 400 + tries * 250)); } if (m.t === 'busy') { api.quit = true; on({ t: 'full' }); return end(); }
      if (m.t === 'met') timer = setTimeout(() => start(x => tell({ g: JSON.stringify(x) })), Q.has('relay') ? 0 : 5000); // no direct path: go through the meeting point
      if (m.t === 'from') { const d = m.d; if (d.g) hear(d.g); else if (Q.has('relay')) return; else if (d.sdp) { await pc.setRemoteDescription(d.sdp); await pc.setLocalDescription(); tell({ sdp: pc.localDescription }); } else if (d.ice) await pc.addIceCandidate(d.ice).catch(() => {}); } };
    pc.onicecandidate = e => e.candidate && tell({ ice: e.candidate }); pc.ondatachannel = e => { ch = e.channel; ch.onmessage = x => hear(x.data); ch.onclose = () => end(700); const go = () => start(x => ch.readyState === 'open' && ch.send(JSON.stringify(x))); if (ch.readyState === 'open') go(); else ch.onopen = go; };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && ch) end(700); }; ws.onclose = () => { if (!ch || ch.readyState !== 'open') end(1000); };
  })();
}

// No code in the address: join someone, or play alone on this device.
function ask(role) {
  const god = role === 'god', d = document.createElement('form'); d.id = 'ask'; d.innerHTML = `<h1>God Needs a Hand</h1><label for="code">${god ? 'Play the god in a room' : 'Join a room'}</label><div><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Code"><button>Join</button></div><p id="codehelp">The code is on the big screen: open ${location.host} on a laptop.</p><button type="button" class="quiet" id="alone">Play alone</button><p>${god ? 'Computer players take the villagers and the Shadow.' : 'The computer plays the god and everyone else.'}</p>`; document.body.append(d);
  return new Promise(res => { d.onsubmit = e => { e.preventDefault(); const c = d.querySelector('#code').value.trim().toUpperCase(); if (/^[A-Z]{4}$/.test(c)) res(c); else d.querySelector('#codehelp').textContent = 'A code is four letters, like KFTM.'; }; d.querySelector('#alone').onclick = () => { d.remove(); res(null); }; });
}
