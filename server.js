import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
const USERNAME = 'wexussetuptr';
const GAME_SERVER = { host: 'slimemc.mangoohost.live', port: 25565 };
const sessions = new Map();

app.disable('x-powered-by');
app.use(express.static(path.join(root, 'public'), { etag: true, maxAge: '5m' }));

function emit(session, data) {
  const packet = 'data: ' + JSON.stringify(data) + '\\n\\n';
  for (const client of session.clients) {
    if (client.writableEnded) session.clients.delete(client);
    else { try { client.write(packet); } catch { session.clients.delete(client); } }
  }
}
function userOf(e = {}) {
  const u = e.user || e;
  return {
    name: String(u.nickname || u.displayId || u.uniqueId || 'İzleyici').slice(0, 60),
    id: String(u.displayId || u.uniqueId || u.userId || u.id || u.nickname || 'viewer').slice(0, 100)
  };
}
function setStatus(s, state, message = '') {
  s.live = state === 'live';
  emit(s, { type: 'status', state, message });
  console.log('[TikTok] ' + state + (message ? ': ' + message : ''));
}
function stop(s) {
  if (s.closed) return;
  s.closed = true;
  if (s.retry) clearTimeout(s.retry);
  try { s.connection?.disconnect(); } catch {}
  for (const c of s.clients) { try { c.end(); } catch {} }
  s.clients.clear();
  sessions.delete(USERNAME);
}
function scheduleReconnect(s, reason = 'Bağlantı koptu') {
  if (s.closed || !s.clients.size || s.retry) return;
  setStatus(s, 'waiting', reason + ' · yeniden bağlanılıyor');
  s.retry = setTimeout(() => {
    s.retry = null;
    connectTikTok(s);
  }, 10000);
  s.retry.unref?.();
}
function connectTikTok(s) {
  if (s.closed || !s.clients.size) return;
  const connection = new TikTokLiveConnection(USERNAME, {
    fetchRoomInfoOnConnect: true,
    processInitialData: false,
    enableExtendedGiftInfo: true
  });
  s.connection = connection;
  connection.on(ControlEvent.CONNECTED, info => {
    console.log('[TikTok] CONNECTED room=' + String(info?.roomId || 'unknown'));
    if (s.retry) clearTimeout(s.retry);
    s.retry = null;
    setStatus(s, 'live', 'TikTok yayınına bağlandı');
  });
  connection.on(ControlEvent.ERROR, err => {
    const msg = String(err?.exception?.message || err?.info || 'TikTok bağlantı hatası').slice(0, 160);
    console.error('[TikTok] ERROR', msg);
    setStatus(s, 'waiting', msg);
  });
  connection.on(ControlEvent.DISCONNECTED, info => {
    scheduleReconnect(s, info?.reason || 'TikTok bağlantısı kesildi');
  });
  connection.on(WebcastEvent.STREAM_END, () => {
    scheduleReconnect(s, 'Yayın sona erdi; yeniden kontrol ediliyor');
  });

  connection.on(WebcastEvent.GIFT, e => {
    const g = e.gift || e.extendedGiftInfo || {};
    if ((e.giftType === 1 || g.type === 1) && e.repeatEnd === false) return;
    const u = userOf(e);
    emit(s, {
      type: 'gift', user: u.name, userId: u.id,
      gift: String(g.name || e.giftName || ('Hediye #' + (e.giftId || ''))).slice(0, 80),
      coins: Number(g.diamondCount || e.diamondCount || 0),
      count: Number(e.repeatCount || 1),
      image: g.image?.url_list?.[0] || g.imageUrl || ''
    });
  });
  connection.on(WebcastEvent.FOLLOW, e => {
    const u = userOf(e);
    emit(s, { type: 'follow', user: u.name, userId: u.id });
  });
  connection.on(WebcastEvent.SHARE, e => {
    const u = userOf(e);
    emit(s, { type: 'share', user: u.name, userId: u.id });
  });
  connection.on(WebcastEvent.MEMBER, e => {
    const u = userOf(e);
    emit(s, { type: 'join', user: u.name, userId: u.id });
  });
  connection.on(WebcastEvent.CHAT, e => {
    const u = userOf(e);
    emit(s, { type: 'chat', user: u.name, userId: u.id, message: String(e.comment || e.content || '').slice(0, 250) });
  });
  connection.on(WebcastEvent.LIKE, e => {
    const u = userOf(e);
    emit(s, { type: 'like', user: u.name, userId: u.id, count: Number(e.likeCount || e.count || 1) });
  });

  Promise.resolve(connection.connect()).then(info => {
    if (s.closed) return;
    console.log('[TikTok] connect() resolved room=' + String(info?.roomId || 'unknown'));
    if (!s.live) setStatus(s, 'live', 'Yayın bağlantısı kuruldu');
  }).catch(err => {
    const msg = String(err?.message || err || 'Bağlantı kurulamadı').slice(0, 160);
    console.error('[TikTok] CONNECT FAILED', msg);
    setStatus(s, 'waiting', msg);
    scheduleReconnect(s, msg);
  });
}
function getSession() {
  let s = sessions.get(USERNAME);
  if (!s || s.closed) {
    s = { clients: new Set(), connection: null, retry: null, live: false, closed: false };
    sessions.set(USERNAME, s);
  }
  return s;
}

app.get('/health', (_req, res) => res.json({ ok: true, service: 'dugun-halay', user: USERNAME }));
app.get('/api/config', (_req, res) => res.json({
  tiktokUser: USERNAME,
  gameServer: GAME_SERVER,
  gifts: ['Rose', 'Finger Heart', 'Perfume', 'Doughnut', 'Hand Hearts', 'Money Gun', 'Galaxy']
}));
app.get('/events', (req, res) => {
  const requested = String(req.query.u || '').replace(/^@/, '').trim().toLowerCase();
  if (requested && requested !== USERNAME) return res.status(403).json({ error: 'Bu sayfa yalnızca @' + USERNAME + ' yayınına bağlanır.' });
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.flushHeaders();
  const s = getSession();
  s.clients.add(res);
  res.write('data: ' + JSON.stringify({ type: 'status', state: s.live ? 'live' : 'waiting', message: '' }) + '\\n\\n');
  if (!s.connection && !s.retry) connectTikTok(s);
  const heartbeat = setInterval(() => { if (!res.writableEnded) res.write(': ping\\n\\n'); }, 15000);
  req.on('close', () => {
    clearInterval(heartbeat);
    s.clients.delete(res);
    if (!s.clients.size) {
      const timer = setTimeout(() => { if (!s.clients.size) stop(s); }, 30000);
      timer.unref?.();
    }
  });
});
const port = Number(process.env.PORT || 3000);
const server = app.listen(port, '0.0.0.0', () => console.log('Düğün Halay hazır • port ' + port));
function shutdown() {
  for (const s of sessions.values()) stop(s);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref?.();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
