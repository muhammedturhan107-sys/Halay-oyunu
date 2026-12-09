import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
app.disable('x-powered-by');
app.use(express.static(path.join(root, 'public'), { etag: true, maxAge: '1h' }));

const sessions = new Map();
const FIXED_USER = 'wexussetuptr';

function send(session, payload) {
  const line = `data: ${JSON.stringify(payload)}\n\n`;
  for (const response of session.clients) {
    try { response.write(line); } catch { session.clients.delete(response); }
  }
}
function getUser(data) {
  return data?.user ?? data ?? {};
}
function displayName(data) {
  const user = getUser(data);
  return user.nickname || user.displayId || user.uniqueId || 'Biri';
}
function displayId(data) {
  const user = getUser(data);
  return String(user.displayId || user.uniqueId || user.id || displayName(data));
}
function status(session, state, error) {
  session.live = state === 'live';
  if (error) console.error(`[TikTok @${FIXED_USER}] ${error}`);
  send(session, { t: 'status', s: state, ...(error ? { err: error } : {}) });
}
function clearReconnect(session) {
  if (session.reconnectTimer) clearTimeout(session.reconnectTimer);
  session.reconnectTimer = null;
}
function stopSession(username, session) {
  session.closed = true;
  clearReconnect(session);
  if (session.demoTimer) clearInterval(session.demoTimer);
  try { session.connection?.disconnect(); } catch {}
  for (const response of session.clients) {
    try { response.end(); } catch {}
  }
  session.clients.clear();
  sessions.delete(username);
}
function reconnect(username, session) {
  if (session.closed || !session.clients.size || session.reconnectTimer) return;
  status(session, 'waiting', 'Yayın bağlantısı yenileniyor…');
  session.reconnectTimer = setTimeout(() => {
    session.reconnectTimer = null;
    connectTikTok(username, session);
  }, 12000);
  session.reconnectTimer.unref?.();
}
function startDemo(session) {
  status(session, 'waiting');
  const gifts = ['Rose', 'Finger Heart', 'Doughnut', 'Perfume', 'Hand Hearts', 'Money Gun', 'Galaxy'];
  const names = ['Ayşe', 'Mehmet', 'Zeynep', 'Can', 'Elif', 'Burak', 'Selin'];
  setTimeout(() => { if (!session.closed) status(session, 'live'); }, 900);
  session.demoTimer = setInterval(() => {
    if (session.closed) return;
    const user = names[Math.floor(Math.random() * names.length)];
    const r = Math.random();
    if (r < 0.5) send(session, { t: 'gift', user, id: user, gift: gifts[Math.floor(Math.random() * gifts.length)], coins: 1, count: 1 });
    else if (r < 0.75) send(session, { t: 'follow', user, id: user });
    else send(session, { t: 'like100', user, id: user });
  }, 4000);
}
async function connectTikTok(username, session) {
  if (session.closed || !session.clients.size) return;
  try {
    console.log(`[TikTok @${username}] Connection attempt started`);
    const connection = new TikTokLiveConnection(username, {
      fetchRoomInfoOnConnect: true,
      processInitialData: false,
      enableExtendedGiftInfo: false,
      connectTimeoutMs: 20000,
      requestTimeoutMs: 12000,
      signTimeoutMs: 20000
    });
    session.connection = connection;
    connection.on(ControlEvent.CONNECTED, (state) => {
      console.log(`[TikTok @${username}] CONNECTED room=${state?.roomId || 'unknown'}`);
    });

    connection.on(WebcastEvent.GIFT, (event) => {
      const gift = event.gift || event.extendedGiftInfo || {};
      if (gift.type === 1 && event.repeatEnd !== 1 && event.repeatEnd !== true) return;
      send(session, {
        t: 'gift',
        user: displayName(event),
        id: displayId(event),
        gift: gift.name || event.giftName || `Hediye #${event.giftId ?? ''}`,
        coins: gift.diamondCount || event.diamondCount || 0,
        count: event.repeatCount || 1
      });
    });
    connection.on(WebcastEvent.FOLLOW, (event) => send(session, { t: 'follow', user: displayName(event), id: displayId(event) }));
    connection.on(WebcastEvent.MEMBER, (event) => send(session, { t: 'join', user: displayName(event), id: displayId(event) }));
    connection.on(WebcastEvent.CHAT, (event) => send(session, { t: 'chat', user: displayName(event), id: displayId(event), msg: event.content || '' }));
    connection.on(WebcastEvent.LIKE, (event) => {
      session.likes += Number(event.count || 1);
      while (session.likes >= 100) {
        session.likes -= 100;
        send(session, { t: 'like100', user: displayName(event), id: displayId(event) });
      }
    });
    connection.on(ControlEvent.ERROR, (event) => {
      const message = String(event?.exception?.message || event?.info || 'TikTok bağlantı hatası').slice(0, 180);
      console.error(`[TikTok @${username}] connector error:`, event?.info || '', event?.exception || event);
      status(session, 'waiting', message);
    });
    connection.on(ControlEvent.DISCONNECTED, () => reconnect(username, session));
    connection.on(WebcastEvent.STREAM_END, () => reconnect(username, session));

    const connectTimeout = new Promise((_, reject) => {
      const timer = setTimeout(() => reject(new Error('TikTok bağlantısı 25 saniyede yanıt vermedi (zaman aşımı).')), 25000);
      timer.unref?.();
    });
    await Promise.race([connection.connect(), connectTimeout]);
    if (!session.closed) {
      clearReconnect(session);
      console.log(`[TikTok @${username}] connect() resolved; live session established`);
      status(session, 'live');
    }
  } catch (error) {
    const message = String(error?.message || error || 'Bağlantı kurulamadı').slice(0, 140);
    console.error(`[TikTok @${username}] connect failed:`, error);
    status(session, 'waiting', message);
    reconnect(username, session);
  }
}
function startSession(username) {
  console.log(`[SSE] Browser connected; starting TikTok session for @${username}`);
  const session = { clients: new Set(), connection: null, reconnectTimer: null, demoTimer: null, live: false, closed: false, likes: 0 };
  sessions.set(username, session);
  if (username === 'test') startDemo(session);
  else void connectTikTok(username, session);
  return session;
}

app.get('/health', (_req, res) => res.json({ ok: true, service: 'canli-halay', version: '2.0.0' }));
app.get('/events', (req, res) => {
  const username = FIXED_USER;
  const requested = String(req.query.u || '').trim().replace(/^@/, '').toLowerCase();
  if (requested && requested !== FIXED_USER) return res.status(403).json({ error: 'Bu oyun yalnızca @wexussetuptr yayınına bağlanır.' });
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.flushHeaders();
  const session = sessions.get(username) || startSession(username);
  session.clients.add(res);
  res.write(`data: ${JSON.stringify({ t: 'status', s: session.live ? 'live' : 'waiting' })}\n\n`);
  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(': ping\n\n');
  }, 15000);
  req.on('close', () => {
    clearInterval(heartbeat);
    session.clients.delete(res);
    if (!session.clients.size) {
      const cleanup = setTimeout(() => {
        if (!session.clients.size) stopSession(username, session);
      }, 20000);
      cleanup.unref?.();
    }
  });
});

const port = Number(process.env.PORT || 3000);
const server = app.listen(port, '0.0.0.0', () => console.log(`Halay hazır • port ${port}`));
function shutdown() {
  for (const [username, session] of sessions) stopSession(username, session);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref?.();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
