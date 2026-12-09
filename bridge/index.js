const express = require('express');
const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');
const app = express();
const PORT = 8787;
const HANDLE = (process.env.TIKTOK_USERNAME || 'namo_mc045').replace(/^@/, '');
const queue = [];
let connection;
let state = 'starting';

function push(type, user, name, amount = 1) {
  queue.push({ type, user: String(user || 'TikTok'), name: String(name || type), amount: Number(amount) || 1, at: Date.now() });
  if (queue.length > 200) queue.shift();
  console.log(new Date().toLocaleTimeString(), type, user, name, amount);
}
async function start() {
  try {
    connection = new TikTokLiveConnection(HANDLE);
    connection.on(WebcastEvent.CONNECTED, () => { state = 'connected'; console.log('TikTok LIVE connected:', HANDLE); });
    connection.on(WebcastEvent.DISCONNECTED, () => { state = 'disconnected'; });
    connection.on(WebcastEvent.CHAT, d => push('chat', d.uniqueId, d.comment, 1));
    connection.on(WebcastEvent.GIFT, d => push('gift', d.uniqueId, d.giftName, d.repeatCount || 1));
    connection.on(WebcastEvent.MEMBER, d => push('follow', d.uniqueId, 'LIVE katıldı', 1));
    connection.on(WebcastEvent.SOCIAL, d => {
      if (d.displayType && String(d.displayType).toLowerCase().includes('follow')) push('follow', d.uniqueId, 'Takip etti', 1);
      else if (d.displayType && String(d.displayType).toLowerCase().includes('share')) push('share', d.uniqueId, 'Paylaştı', 1);
    });
    await connection.connect();
  } catch (e) { state = 'error'; console.error('TikTok connection:', e.message); }
}
app.get('/events', (req, res) => res.json({ state, username: HANDLE, events: queue.splice(0, queue.length) }));
app.get('/status', (req, res) => res.json({ state, username: HANDLE, queued: queue.length }));
app.listen(PORT, '127.0.0.1', () => {
  console.log('TTBlock bridge http://127.0.0.1:' + PORT, 'account @' + HANDLE);
  start();
});