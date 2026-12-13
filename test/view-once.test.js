'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { extractMediaNode, createSocketMediaDownloader } = require('../lib/view-once');
const { createStore } = require('../lib/store');
const { sms } = require('../lib/msg');

function makeNestedViewOnceMessage() {
  return {
    ephemeralMessage: {
      message: {
        deviceSentMessage: {
          message: {
            viewOnceMessageV2Extension: {
              message: {
                imageMessage: {
                  url: 'https://example.test/media',
                  directPath: '/v/t62/example',
                  mediaKey: Buffer.from('media-key'),
                  mimetype: 'image/jpeg',
                  caption: 'test image',
                },
              },
            },
          },
        },
      },
    },
  };
}

test('extracts view-once media through nested Baileys wrappers', () => {
  const media = extractMediaNode(makeNestedViewOnceMessage());
  assert.equal(media?.key, 'imageMessage');
  assert.equal(media?.type, 'image');
  assert.equal(media?.isViewOnce, true);
  assert.equal(media?.node.caption, 'test image');
});

test('socket downloader unwraps nested media and preserves the original key', async () => {
  const key = { remoteJid: '12345@s.whatsapp.net', id: 'vv-1', fromMe: false };
  let captured;
  const conn = { logger: { level: 'silent' }, updateMediaMessage: async () => {} };
  const download = createSocketMediaDownloader(async (...args) => {
    captured = args;
    return Buffer.from('downloaded');
  }, conn);

  const result = await download({ key, message: makeNestedViewOnceMessage() });
  assert.equal(result.toString(), 'downloaded');
  assert.equal(captured[0].key, key);
  assert.deepEqual(Object.keys(captured[0].message), ['imageMessage']);
  assert.equal(captured[0].message.imageMessage.caption, 'test image');
  assert.equal(captured[1], 'buffer');
  assert.equal(captured[3].reuploadRequest, conn.updateMediaMessage);
});

test('store recovers the complete original after a stripped update and persists it', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-vv-test-'));
  const cacheFile = path.join(directory, 'vv-cache.json');
  try {
    const store = createStore({ viewOnceFile: cacheFile });
    const ev = new EventEmitter();
    store.bind(ev);
    const key = { remoteJid: 'group@g.us', id: 'quoted-1', fromMe: false, participant: '123@s.whatsapp.net' };
    const original = { key, message: makeNestedViewOnceMessage() };

    ev.emit('messages.upsert', { type: 'notify', messages: [original] });
    // Simulate Nexus/socket code mutating the live message and a later stripped copy.
    original.message = {};
    ev.emit('messages.upsert', { type: 'notify', messages: [{ key, message: {} }] });

    const cached = await store.loadMessage(key.remoteJid, key.id);
    assert.equal(extractMediaNode(cached.message)?.isViewOnce, true);

    // Wait for the store's debounced persistence, then recover from a fresh store.
    await new Promise(resolve => setTimeout(resolve, 1300));
    const restoredStore = createStore({ viewOnceFile: cacheFile });
    const restored = await restoredStore.loadMessage(key.remoteJid, key.id);
    const restoredMedia = extractMediaNode(restored?.message);
    assert.equal(restoredMedia?.node.caption, 'test image');
    assert.equal(Buffer.from(restoredMedia.node.mediaKey).toString(), 'media-key');
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('general message cache stays within its global and per-chat bounds', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-store-limit-test-'));
  try {
    const store = createStore({ viewOnceFile: path.join(directory, 'vv-cache.json') });
    const ev = new EventEmitter();
    store.bind(ev);
    for (let chat = 0; chat < 16; chat++) {
      const jid = `cache-${chat}@g.us`;
      for (let item = 0; item < 100; item++) {
        ev.emit('messages.upsert', {
          type: 'notify',
          messages: [{ key: { remoteJid: jid, id: `item-${item}`, fromMe: true }, message: { conversation: 'ok' } }],
        });
      }
    }
    const total = Object.values(store.messages).reduce((sum, chat) => sum + Object.keys(chat).length, 0);
    assert.equal(total, 1500);
    assert.equal(store.messages['cache-0@g.us'], undefined);
    assert.equal(Object.keys(store.messages['cache-15@g.us']).length, 100);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('serialized quoted messages can recover the cached full message', async () => {
  const quotedRaw = {
    viewOnceMessageV2: {
      message: {
        videoMessage: {
          url: 'https://example.test/video',
          directPath: '/v/t62/video',
          mediaKey: Buffer.from('video-key'),
          mimetype: 'video/mp4',
        },
      },
    },
  };
  const fullOriginal = {
    key: { remoteJid: 'chat@s.whatsapp.net', id: 'quoted-2', fromMe: false },
    message: quotedRaw,
  };
  const conn = {
    user: { id: '999@s.whatsapp.net' },
    loadMessage: async (jid, id) => jid === 'chat@s.whatsapp.net' && id === 'quoted-2' ? fullOriginal : null,
    sendMessage: async () => {},
  };
  const command = {
    key: { remoteJid: 'chat@s.whatsapp.net', id: 'cmd-1', fromMe: false },
    message: {
      extendedTextMessage: {
        text: '!vv',
        contextInfo: {
          stanzaId: 'quoted-2',
          participant: '123@s.whatsapp.net',
          quotedMessage: { viewOnceMessageV2: { message: {} } },
        },
      },
    },
  };

  const message = sms(conn, command);
  assert.equal(message.quoted.isViewOnce, true);
  assert.equal((await message.quoted.getQuotedMessage()), fullOriginal);
});
