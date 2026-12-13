'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { saveStatusHandler, registerStatusSaver } = require('../plugins/owner');

test('status saver sends media to the replier while quoting the original status', async () => {
  const sent = [];
  const statusMessage = {
    imageMessage: { mimetype: 'image/jpeg', caption: 'status caption' },
  };
  const originalStatus = {
    key: { remoteJid: 'status@broadcast', id: 'status-1', participant: '15550001111@s.whatsapp.net' },
    message: statusMessage,
  };
  const m = {
    quoted: {
      id: 'status-1',
      sender: '15550001111@s.whatsapp.net',
      rawMessage: statusMessage,
      fakeObj: originalStatus,
      download: async () => Buffer.from('image-bytes'),
    },
  };
  const mek = {
    key: { remoteJid: '15559990000@s.whatsapp.net', id: 'reply-1' },
    message: { extendedTextMessage: { text: '📌', contextInfo: {
      remoteJid: 'status@broadcast', stanzaId: 'status-1',
    } } },
  };
  m.type = 'extendedTextMessage';
  m.message = mek.message;
  const conn = { sendMessage: async (...args) => sent.push(args) };

  await saveStatusHandler(conn, mek, m, { sender: '15559990000@s.whatsapp.net' });

  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], '15559990000@s.whatsapp.net');
  assert.deepEqual(sent[0][1].image, Buffer.from('image-bytes'));
  assert.equal(sent[0][2].quoted, originalStatus);
});

test('status saver registration can be removed cleanly', () => {
  const ev = new EventEmitter();
  const conn = { ev, user: { id: '15559990000@s.whatsapp.net' } };
  const cleanup = registerStatusSaver(conn);
  assert.equal(ev.listenerCount('messages.upsert'), 1);
  cleanup();
  assert.equal(ev.listenerCount('messages.upsert'), 0);
});
