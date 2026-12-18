'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const botdb = require('../lib/botdb');
const { enforceAntiContent, FEATURES } = require('../plugins/antiContent');
const { setupLinkDetection } = require('../lib/events/antilinkDetection');
const { enableLinkDetection, disableLinkDetection } = require('../lib/linkDetection');
const { handleAntiBot } = require('../plugins/antibot');
const { handleAntiNewsletter, handleAntiGroupMention, handleAntiTag, registerGroupMessages } = require('../plugins/group-mod');
const { enforceBadwords } = require('../plugins/moderation');
const { registerAntiCall, registerAntiViewOnce } = require('../plugins/owner');

let seq = 0;
const runTag = `${process.pid}${Date.now()}`;
function group() { return `1203630${runTag}${String(++seq).padStart(4, '0')}@g.us`; }
function socket(extra = {}) {
  const calls = [];
  return {
    calls,
    user: { id: '99999999999@s.whatsapp.net' },
    ev: new EventEmitter(),
    async sendMessage(jid, content, options) { calls.push({ type: 'send', jid, content, options }); return {}; },
    async groupParticipantsUpdate(jid, participants, action) { calls.push({ type: 'participant', jid, participants, action }); return {}; },
    async groupMetadata() { return { participants: [] }; },
    async relayMessage(jid, message, options) { calls.push({ type: 'relay', jid, message, options }); },
    ...extra,
  };
}
const sender = '11111111111@s.whatsapp.net';
const antiContentFixtures = {
  antimessage: { conversation: 'ordinary text' },
  antiaudio: { audioMessage: {} },
  antivoice: { audioMessage: { ptt: true } },
  antiimage: { imageMessage: {} },
  antigif: { videoMessage: { gifPlayback: true } },
  antivideo: { videoMessage: {} },
  antidocument: { documentMessage: {} },
  antipoll: { pollCreationMessage: {} },
  antireaction: { reactionMessage: { text: '👍' } },
  antilocation: { locationMessage: {} },
  anticontact: { contactMessage: {} },
  antiforward: { extendedTextMessage: { text: 'forwarded', contextInfo: { isForwarded: true } } },
  antichannelpost: { extendedTextMessage: { text: 'post', contextInfo: { forwardedNewsletterMessageInfo: {} } } },
  antigroupstatus: { groupStatusMentionMessage: {} },
  antitagadmin: { extendedTextMessage: { text: '@admin', contextInfo: { mentionedJid: ['22222222222@s.whatsapp.net'] } } },
};

test('every generic anti-content feature reaches its configured delete enforcement', async () => {
  assert.deepEqual(Object.keys(antiContentFixtures).sort(), Object.keys(FEATURES).sort(), 'fixtures cover the complete feature registry');
  for (const [feature, message] of Object.entries(antiContentFixtures)) {
    const jid = group();
    botdb.setFeatureMode(jid, feature, 'delete');
    const conn = socket();
    const mek = { key: { remoteJid: jid, participant: sender, id: `anti-${feature}`, fromMe: false }, message };
    const result = await enforceAntiContent(conn, mek, {
      from: jid, isGroup: true, isAdmins: false, isOwner: false, isSudo: false,
      isBotAdmins: true,
      participants: [{ id: '22222222222@s.whatsapp.net', admin: 'admin' }],
      ownerNumber: '33333333333',
    });
    assert.equal(result.handled, true, `${feature} should trigger`);
    assert.equal(result.reason, feature, `${feature} should be the enforcing rule`);
    assert.ok(conn.calls.some(call => call.content?.delete), `${feature} should attempt to revoke the offending message`);
  }
});

test('generic anti-content ignores a nonmatching message and exempt admins', async () => {
  const jid = group();
  botdb.setFeatureMode(jid, 'antiimage', 'delete');
  const conn = socket();
  const plain = { key: { remoteJid: jid, participant: sender, id: 'plain' }, message: { conversation: 'hello' } };
  assert.deepEqual(await enforceAntiContent(conn, plain, { from: jid, isGroup: true, isBotAdmins: true }), { handled: false });
  const image = { key: { remoteJid: jid, participant: sender, id: 'admin-image' }, message: { imageMessage: {} } };
  assert.deepEqual(await enforceAntiContent(conn, image, { from: jid, isGroup: true, isAdmins: true, isBotAdmins: true }), { handled: false });
  assert.equal(conn.calls.length, 0);
});

test('generic anti-content does not claim deletion succeeded when bot lacks admin rights', async () => {
  const jid = group();
  botdb.setFeatureMode(jid, 'antiimage', 'delete');
  const conn = socket();
  const mek = { key: { remoteJid: jid, participant: sender, id: 'image-no-admin' }, message: { imageMessage: {} } };
  const result = await enforceAntiContent(conn, mek, { from: jid, isGroup: true, isBotAdmins: false });
  assert.equal(result.reason, 'bot-not-admin');
  assert.equal(conn.calls.some(c => c.content?.delete), false);
  assert.ok(conn.calls.some(c => /need group-admin permission/i.test(c.content?.text || '')));
});

test('generic anti-content warn mode deletes and warns; kick mode removes sender', async () => {
  const warnGroup = group();
  botdb.setFeatureMode(warnGroup, 'antiaudio', 'warn');
  const warnConn = socket();
  const mek = { key: { remoteJid: warnGroup, participant: sender, id: 'audio-warn' }, message: { audioMessage: {} } };
  await enforceAntiContent(warnConn, mek, { from: warnGroup, isGroup: true, isBotAdmins: false });
  assert.ok(warnConn.calls.some(c => c.content?.delete));
  assert.ok(warnConn.calls.some(c => /Warning/i.test(c.content?.text || '')), JSON.stringify(warnConn.calls));

  const kickGroup = group();
  botdb.setFeatureMode(kickGroup, 'antiimage', 'kick');
  const kickConn = socket();
  await enforceAntiContent(kickConn, { ...mek, key: { ...mek.key, remoteJid: kickGroup, id: 'image-kick' }, message: { imageMessage: {} } }, { from: kickGroup, isGroup: true, isBotAdmins: true });
  assert.ok(kickConn.calls.some(c => c.type === 'participant' && c.action === 'remove' && c.participants.includes(sender)));
});

test('antilink messages.upsert listener deletes and warns in warn mode, while exempting admins', async () => {
  const jid = group();
  enableLinkDetection(jid, 'warn');
  const conn = socket();
  const cleanup = setupLinkDetection(conn, []);
  try {
    conn.ev.emit('messages.upsert', { messages: [{
      key: { remoteJid: jid, participant: sender, id: 'link-1' },
      message: { conversation: 'see https://example.com/path' },
    }] });
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.ok(conn.calls.some(c => c.content?.delete), 'link should be deleted');
    assert.ok(conn.calls.some(c => /links are not allowed/.test(c.content?.text || '')), 'warning should be sent');

    conn.calls.length = 0;
    conn.groupMetadata = async () => ({ participants: [{ id: sender, admin: 'admin' }] });
    conn.ev.emit('messages.upsert', { messages: [{
      key: { remoteJid: jid, participant: sender, id: 'link-admin' },
      message: { conversation: 'www.example.org' },
    }] });
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(conn.calls.length, 0, 'admin link should be exempt');
  } finally { cleanup(); disableLinkDetection(jid); }
});

test('antibot handler detects a bot-like message ID and performs configured kick', async () => {
  const jid = group();
  botdb.setFeatureMode(jid, 'antibot', 'kick');
  const conn = socket();
  const mek = { key: { remoteJid: jid, participant: sender, id: '3EB0BOTMESSAGE' }, message: { conversation: 'automated message' } };
  await handleAntiBot(conn, mek, { from: jid, sender, groupAdmins: [], botNumber: '99999999999', ownerNumbers: [] });
  assert.ok(conn.calls.some(c => c.content?.delete), 'bot message should be deleted');
  assert.ok(conn.calls.some(c => c.type === 'participant' && c.action === 'remove'), 'bot sender should be removed');

  conn.calls.length = 0;
  await handleAntiBot(conn, { ...mek, key: { ...mek.key, id: '3EB0ADMIN' } }, { from: jid, sender, groupAdmins: [sender], botNumber: '99999999999', ownerNumbers: [] });
  assert.equal(conn.calls.length, 0, 'group admin should be exempt');
  await handleAntiBot(conn, { ...mek, key: { ...mek.key, id: '3EB0OWNER' } }, { from: jid, sender, groupAdmins: [], botNumber: '99999999999', ownerNumbers: ['11111111111'] });
  assert.equal(conn.calls.length, 0, 'owner should be exempt when passed by the runtime dispatcher');
});

test('anti-newsletter handler detects forwarded newsletter metadata and deletes/warns', async () => {
  const jid = group();
  botdb.setFeatureMode(jid, 'antinewsletter', 'warn');
  const conn = socket();
  const mek = {
    key: { remoteJid: jid, participant: sender, id: 'newsletter-1' },
    message: { extendedTextMessage: { text: 'forwarded post', contextInfo: { forwardedNewsletterMessageInfo: { newsletterJid: 'abc@newsletter' } } } },
  };
  await handleAntiNewsletter(conn, mek, { from: jid, sender, groupAdmins: [] });
  assert.ok(conn.calls.some(c => c.content?.delete), 'newsletter forward should be deleted');
  assert.ok(conn.calls.some(c => /newsletter forwards/i.test(c.content?.text || '')), 'warn mode should warn');

  conn.calls.length = 0;
  await handleAntiNewsletter(conn, mek, { from: jid, sender, groupAdmins: [sender] });
  assert.equal(conn.calls.length, 0, 'group admin should be exempt');
});

test('badword enforcement matches configured group word and performs kick; admins are exempt', async () => {
  const jid = group();
  botdb.addBadword(jid, 'blockedphrase');
  botdb.setGroupSetting(jid, 'badword_action', 'kick');
  const conn = socket();
  const mek = { key: { remoteJid: jid, participant: sender, id: 'badword-1' }, message: { conversation: 'this has blockedphrase in it' } };
  const result = await enforceBadwords(conn, mek, { text: mek.message.conversation }, { isOwner: false, isAdmins: false });
  assert.equal(result.handled, true);
  assert.equal(result.reason, 'kicked');
  assert.ok(conn.calls.some(c => c.type === 'participant' && c.action === 'remove'));
  conn.calls.length = 0;
  const exempt = await enforceBadwords(conn, mek, { text: mek.message.conversation }, { isAdmins: true });
  assert.deepEqual(exempt, { handled: false });
  assert.equal(conn.calls.length, 0);
});

test('antitag recognizes mentions of every participant, deletes and applies configured kick', async () => {
  const jid = group();
  botdb.setGroupSetting(jid, 'antitag', 1);
  botdb.setGroupSetting(jid, 'antitag_action', 'kick');
  const conn = socket();
  const participants = [{ id: sender }, { id: '22222222222@s.whatsapp.net' }];
  const mek = {
    key: { remoteJid: jid, participant: sender, id: 'tag-all' },
    message: { extendedTextMessage: { text: '@everyone', contextInfo: { mentionedJid: participants.map(p => p.id) } } },
  };
  assert.equal(await handleAntiTag(conn, mek, { from: jid, sender, isGroup: true, isAdmins: false, isOwner: false, isBotAdmins: true, participants }), true);
  assert.ok(conn.calls.some(c => c.content?.delete));
  assert.ok(conn.calls.some(c => c.type === 'participant' && c.action === 'remove'));
});

test('antigroupmention status payload triggers revoke attempt and warning', async () => {
  const jid = group();
  botdb.setFeature(jid, 'antigroupmention', true, '');
  const conn = socket();
  const mek = { key: { remoteJid: jid, participant: sender, id: 'status-mention' }, message: { groupStatusMentionMessage: { message: { conversation: 'status' } } } };
  await handleAntiGroupMention(conn, mek, { from: jid, sender, isGroup: true, isAdmins: false, isOwner: false });
  assert.ok(conn.calls.some(c => c.content?.delete) || conn.calls.some(c => c.type === 'relay'), 'status revoke transport should be attempted');
  assert.ok(conn.calls.some(c => /warned for group status mention/.test(c.content?.text || '')));
});

test('antipromote event reverses a non-protected promotion and penalizes actor', async () => {
  const jid = group();
  botdb.setFeatureMode(jid, 'antipromote', 'on');
  const conn = socket();
  const cleanup = registerGroupMessages(conn);
  try {
    conn.ev.emit('group-participants.update', { id: jid, action: 'promote', participants: ['44444444444@s.whatsapp.net'], author: '55555555555@s.whatsapp.net' });
    await new Promise(resolve => setTimeout(resolve, 10));
    const demotions = conn.calls.filter(c => c.type === 'participant' && c.action === 'demote');
    assert.ok(demotions.some(c => c.participants.includes('44444444444@s.whatsapp.net')), 'the promoted target should be reversed');
    assert.ok(demotions.some(c => c.participants.includes('55555555555@s.whatsapp.net')), 'the actor should be demoted as punishment');
  } finally { cleanup(); }
});

test('antidemote event restores a non-protected target and demotes the actor', async () => {
  const jid = group();
  botdb.setFeatureMode(jid, 'antidemote', 'on');
  const conn = socket();
  const cleanup = registerGroupMessages(conn);
  try {
    conn.ev.emit('group-participants.update', { id: jid, action: 'demote', participants: ['44444444444@s.whatsapp.net'], author: '55555555555@s.whatsapp.net' });
    await new Promise(resolve => setTimeout(resolve, 10));
    const promotions = conn.calls.filter(c => c.type === 'participant' && c.action === 'promote');
    const demotions = conn.calls.filter(c => c.type === 'participant' && c.action === 'demote');
    assert.ok(promotions.some(c => c.participants.includes('44444444444@s.whatsapp.net')), 'the demoted target should be restored');
    assert.ok(demotions.some(c => c.participants.includes('55555555555@s.whatsapp.net')), 'the actor should be demoted as punishment');
  } finally { cleanup(); }
});

test('anti-promote and anti-demote report permission failures instead of claiming success', async () => {
  for (const [feature, action, misleadingClaim] of [
    ['antipromote', 'promote', 'has been *demoted back*'],
    ['antidemote', 'demote', 'has been *re-promoted*'],
  ]) {
    const jid = group();
    botdb.setFeatureMode(jid, feature, 'on');
    const conn = socket({ async groupParticipantsUpdate() { throw new Error('not-admin'); } });
    const cleanup = registerGroupMessages(conn);
    try {
      conn.ev.emit('group-participants.update', { id: jid, action, participants: ['44444444444@s.whatsapp.net'], author: '55555555555@s.whatsapp.net' });
      await new Promise(resolve => setTimeout(resolve, 10));
      const announcement = conn.calls.find(c => /Anti-(Promote|Demote) Active/.test(c.content?.text || ''));
      assert.ok(announcement, `${feature} should report its attempted enforcement`);
      assert.doesNotMatch(announcement.content.text, new RegExp(misleadingClaim));
      assert.match(announcement.content.text, /could not complete all anti-/i);
    } finally { cleanup(); }
  }
});

test('anticall rejects only matching call offers and ignores non-offer/nonmatching calls', async () => {
  const conn = socket({
    user: { id: '99999999999:1@s.whatsapp.net' },
    rejected: [],
    async rejectCall(id, from) { this.rejected.push({ id, from }); },
  });
  botdb.setAntiCall('99999999999', '44');
  const cleanup = registerAntiCall(conn);
  try {
    conn.ev.emit('call', [
      { id: 'offer-match', from: '447700900000@s.whatsapp.net', status: 'offer' },
      { id: 'offer-other', from: '15550000000@s.whatsapp.net', status: 'offer' },
      { id: 'non-offer', from: '447700900001@s.whatsapp.net', status: 'terminate' },
    ]);
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.deepEqual(conn.rejected, [{ id: 'offer-match', from: '447700900000@s.whatsapp.net' }]);
    assert.ok(conn.calls.some(c => c.jid === '447700900000@s.whatsapp.net' && /cannot receive calls/.test(c.content?.text || '')));
  } finally { cleanup(); botdb.setAntiCall('99999999999', 'false'); }
});

test('antiviewonce upsert listener obeys per-scope switches and forwards media to owner', async () => {
  const jid = group();
  const botNumber = '88888888888';
  botdb.kvSetJson(`antiviewonce_scope:${botNumber}`, { group: true, private: false });
  botdb.kvSet(`antiviewonce:${botNumber}`, 'true');
  const conn = socket({
    user: { id: `${botNumber}:3@s.whatsapp.net` },
    async downloadMediaMessage() { return Buffer.from('mock-media'); },
  });
  const cleanup = registerAntiViewOnce(conn);
  const mediaMsg = remoteJid => ({
    key: { remoteJid, participant: sender, id: `vo-${remoteJid}`, fromMe: false },
    message: { imageMessage: { viewOnce: true, mimetype: 'image/jpeg', caption: 'secret image', url: 'mock' } },
  });
  try {
    conn.ev.emit('messages.upsert', { messages: [mediaMsg(jid), mediaMsg(sender)] });
    await new Promise(resolve => setTimeout(resolve, 15));
    const deliveries = conn.calls.filter(c => c.jid === `${botNumber}@s.whatsapp.net` && c.content?.image);
    assert.equal(deliveries.length, 1, 'only the enabled group scope should deliver the view-once image');
    assert.equal(deliveries[0].content.caption, 'secret image');
  } finally {
    cleanup();
    botdb.kvSetJson(`antiviewonce_scope:${botNumber}`, { group: false, private: false });
    botdb.kvSet(`antiviewonce:${botNumber}`, 'false');
  }
});
