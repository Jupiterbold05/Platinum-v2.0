'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { commands } = require('../command');
const botdb = require('../lib/botdb');

require('../plugins/moderation');
require('../plugins/antiContent');
require('../plugins/group-mod');
require('../plugins/antibot');
require('../plugins/antibadword');
require('../plugins/missing-commands');

function findCommand(pattern) {
  const command = [...commands].reverse().find(item => item.pattern === pattern);
  assert.ok(command, `expected ${pattern} command to be registered`);
  return command;
}

async function invoke(pattern, args, extra = {}) {
  const responses = [];
  const group = `toggle-idempotency-${pattern.replace(/[^a-z]/gi, '')}@g.us`;
  const conn = { sendMessage: async (_jid, content) => responses.push(content?.text || '') };
  await findCommand(pattern).function(conn, { key: { remoteJid: group } }, {}, {
    from: group, isGroup: true, isAdmins: true, isOwner: false, isSudo: false,
    isBotAdmins: true, args, reply: async text => responses.push(String(text)),
    ...extra,
  });
  return responses.join('\n');
}

test('moderation anti-toggle commands say already active for identical enable requests', async () => {
  const featureCases = [
    ['antigroupstatus', 'antigroupstatus', 'delete', ['on'], /already ON in \*DELETE\* mode/i],
    ['antigroupmention', 'antigroupmention', '', ['on'], /already enabled/i],
    ['antinewsletter', 'antinewsletter', 'delete', ['delete'], /already active in \*delete\* mode/i],
    ['antipromote', 'antipromote', '', ['on'], /already enabled/i],
    ['antidemote', 'antidemote', '', ['on'], /already enabled/i],
    ['antibot', 'antibot', 'warn', ['warn'], /already ON in \*warn\* mode/i],
  ];

  for (const [pattern, feature, mode, args, expected] of featureCases) {
    const group = `toggle-idempotency-${pattern}@g.us`;
    if (pattern === 'antigroupmention' || pattern === 'antipromote' || pattern === 'antidemote') {
      botdb.setFeature(group, feature, true, mode);
    } else {
      botdb.setFeatureMode(group, feature, mode);
    }
    const text = await invoke(pattern, args, { from: group });
    assert.match(text, expected, `${pattern} should report the existing state`);
  }
});

test('antilink on and antitag on report that they are already active', async () => {
  const linkGroup = 'toggle-idempotency-link@g.us';
  botdb.setFeatureMode(linkGroup, 'antilink', 'delete');
  assert.match(await invoke('antilink', ['on'], { from: linkGroup }), /already active in \*delete\* mode/i);

  const tagGroup = 'toggle-idempotency-tag@g.us';
  botdb.setGroupSetting(tagGroup, 'antitag', 1);
  botdb.setGroupSetting(tagGroup, 'antitag_action', 'delete');
  assert.match(await invoke('antitag', ['on'], { from: tagGroup }), /already \*ON\*/i);
});

test('antibadword reports an identical action and an already-off state', async () => {
  const group = 'toggle-idempotency-badword@g.us';
  botdb.setGroupSetting(group, 'badword_action', 'kick');
  assert.match(await invoke('antibadword', ['kick', 'on'], { from: group }), /already ON in \*kick\* mode/i);
  botdb.setGroupSetting(group, 'badword_action', 'none');
  assert.match(await invoke('antibadword', ['off'], { from: group }), /already OFF/i);
});
