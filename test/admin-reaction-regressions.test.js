'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { commands } = require('../command');
require('../plugins/group-admin');
const { registerViewOnceReactions } = require('../plugins/owner');

const wrappedAction = pattern => commands.find(command => command.pattern === pattern)?.function;

test('kick/promote/demote resolve a reply target against live participant JIDs', async () => {
  const expected = { kick: 'remove', promote: 'promote', demote: 'demote' };
  for (const [pattern, action] of Object.entries(expected)) {
    const updates = [];
    const messages = [];
    const conn = {
      groupMetadata: async () => ({ participants: [{ id: '12345:7@s.whatsapp.net', admin: null }] }),
      groupParticipantsUpdate: async (...args) => { updates.push(args); return [{ status: 200 }]; },
      sendMessage: async (...args) => { messages.push(args); },
    };
    await wrappedAction(pattern)(conn, { key: { remoteJid: 'g@g.us' } }, { quoted: { sender: '12345@lid' } }, {
      from: 'g@g.us', isGroup: true, isAdmins: true, isBotAdmins: true,
    });
    assert.deepEqual(updates, [['g@g.us', ['12345:7@s.whatsapp.net'], action]]);
    assert.match(messages[0][1].text, /12345/);
  }
});

test('moderation command reports failure instead of success when bot lacks admin privilege', async () => {
  const replies = [];
  const conn = { sendMessage: async (_jid, content) => replies.push(content.text) };
  await wrappedAction('kick')(conn, { key: { remoteJid: 'g@g.us' } }, { quoted: { sender: '12345@s.whatsapp.net' } }, {
    from: 'g@g.us', isGroup: true, isAdmins: true, isBotAdmins: false,
  });
  assert.match(replies[0], /need to be a group admin/i);
});

test('view-once reaction still saves after the original upsert object is normalized in place', async () => {
  const ev = new EventEmitter();
  const conn = {
    ev,
    user: { id: '12345@s.whatsapp.net' },
    downloadMediaMessage: async original => {
      assert.ok(original.message.viewOnceMessageV2);
      return Buffer.from('media-bytes');
    },
    sendMessage: async (jid, content) => { sent.push({ jid, content }); },
  };
  const sent = [];
  const stop = registerViewOnceReactions(conn);
  const original = {
    key: { remoteJid: 'group@g.us', id: 'vo-1', participant: '77777@s.whatsapp.net', fromMe: false },
    message: { viewOnceMessageV2: { message: { imageMessage: { mimetype: 'image/jpeg', mediaKey: Buffer.from('k') } } } },
  };
  ev.emit('messages.upsert', { messages: [original], type: 'notify' });
  original.message = {};
  ev.emit('messages.reaction', [{
    key: { remoteJid: 'group@g.us', id: 'vo-1', participant: '12345@s.whatsapp.net' },
    reaction: { text: '❤️' },
  }]);
  await new Promise(resolve => setTimeout(resolve, 20));
  stop();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].jid, '12345@s.whatsapp.net');
  assert.ok(Buffer.isBuffer(sent[0].content.image));
});
