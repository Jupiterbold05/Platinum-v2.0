'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

// These tests use the real lightweight Nexus helpers and mock only WhatsApp I/O.
test('view-once reaction actor matches the deployed bot number and resolves LIDs', async () => {
  const { actorIsOwnerOrSudo } = require('../plugins/owner');
  const conn = {
    user: { id: '15551234567:7@s.whatsapp.net' },
    signalRepository: {
      lidMapping: {
        getPNForLID: async jid => jid === '998877@lid' ? '15551234567' : null,
      },
    },
  };
  assert.equal(await actorIsOwnerOrSudo('15551234567@s.whatsapp.net', conn), true);
  assert.equal(await actorIsOwnerOrSudo('998877@lid', conn), true);
  assert.equal(await actorIsOwnerOrSudo('15551234568@s.whatsapp.net', conn), false);
});

test('anti-tag warns and deletes a full-group mention', async () => {
  const botdb = require('../lib/botdb');
  const { handleAntiTag } = require('../plugins/group-mod');
  const group = 'repairs@g.us';
  botdb.setGroupSetting(group, 'antitag', 1);
  botdb.setGroupSetting(group, 'antitag_action', 'delete');
  const sent = [];
  const conn = {
    sendMessage: async (...args) => { sent.push(args); },
  };
  const mek = {
    key: { remoteJid: group, id: 'tagall-1', participant: '111@s.whatsapp.net' },
    message: { extendedTextMessage: { text: '@all', contextInfo: {
      mentionedJid: ['111@s.whatsapp.net', '222@s.whatsapp.net', '333@s.whatsapp.net'],
    } } },
  };
  const handled = await handleAntiTag(conn, mek, {
    from: group,
    sender: '111@s.whatsapp.net',
    isGroup: true,
    isAdmins: false,
    isOwner: false,
    isBotAdmins: true,
    participants: [{ id: '111@s.whatsapp.net' }, { id: '222@s.whatsapp.net' }, { id: '333@s.whatsapp.net' }],
  });
  assert.equal(handled, true);
  assert.equal(sent.length, 2);
  assert.match(sent[0][1].text, /Tagging all group members/);
  assert.deepEqual(sent[1][1].delete, mek.key);
  botdb.setGroupSetting(group, 'antitag', 0);
});

test('setsticker stores Platinum-compatible first-token command and sticker hashes', async () => {
  const botdb = require('../lib/botdb');
  const { commands } = require('../command');
  require('../plugins/whatsapp');
  const command = commands.find(item => item.pattern === 'setsticker');
  assert.ok(command);
  const botNumber = '15551234567';
  const replies = [];
  const conn = { sendMessage: async (...args) => replies.push(args) };
  await command.function(conn, { key: { remoteJid: 'owner@s.whatsapp.net' } }, {
    quoted: {
      mtype: 'stickerMessage',
      msg: { fileSha256: Buffer.from('sticker-hash') },
    },
  }, {
    from: 'owner@s.whatsapp.net',
    q: 'alive extra text',
    botNumber,
    isOwner: true,
  });
  const saved = botdb.getStickerTrigger(botNumber);
  assert.equal(saved.command, 'alive');
  assert.equal(saved.fileSha256, Buffer.from('sticker-hash').toString('hex'));
  botdb.clearStickerTrigger(botNumber);
});

test('antigroupstatus detects wrapped status posts and tries phone/LID revoke forms', async () => {
  const { isGroupStatusPost, deleteGroupStatus } = require('../plugins/antiContent');
  assert.equal(isGroupStatusPost({ ephemeralMessage: { message: {
    groupStatusMessageV2: { message: { protocolMessage: { type: 0 } } },
  } } }), true);

  const deletes = [];
  const relays = [];
  const conn = {
    signalRepository: { lidMapping: { getPNForLID: async jid => jid === '998877@lid' ? '15551234567' : null } },
    user: { id: '15551234567@s.whatsapp.net' },
    sendMessage: async (_jid, content) => { if (content.delete) deletes.push(content.delete); },
    relayMessage: async (_jid, message) => { relays.push(message); },
  };
  const mek = {
    key: { remoteJid: 'repairs@g.us', id: 'status-1', participant: '998877@lid' },
    participant: '998877@lid',
    message: { groupStatusMessageV2: {} },
  };
  assert.equal(await deleteGroupStatus(conn, mek, '998877@lid'), true);
  assert.ok(deletes.some(key => key.participant === '998877@lid'));
  assert.ok(deletes.some(key => key.participant === '15551234567@s.whatsapp.net'));
  assert.ok(relays.length >= 1);
});
