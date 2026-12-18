'use strict';

const assert = require('node:assert/strict');
const Module = require('node:module');
const test = require('node:test');
const pluginPath = require.resolve('../plugins/antidelete');

function loadCommand() {
  const originalLoad = Module._load;
  const registrations = [];
  const state = { gc: false, dm: false, status: false, all: false, recipient: null };
  const data = {
    getAnti: async type => Boolean(state[type]),
    setAnti: async (type, enabled) => { state[type] = enabled; return true; },
    getAntiRecipient: async () => state.recipient,
    setAntiRecipient: async jid => { state.recipient = jid; return true; },
    initializeAntiDeleteSettings: async () => {},
  };
  Module._load = function (request, parent, isMain) {
    if (parent?.filename === pluginPath && request === '../cast') {
      return { cast: (options, handler) => registrations.push({ options, handler }) };
    }
    if (parent?.filename === pluginPath && request === '../data') return data;
    return originalLoad.call(this, request, parent, isMain);
  };
  try {
    delete require.cache[pluginPath];
    const helpers = require(pluginPath);
    return {
      helpers,
      state,
      command: registrations.find(item => item.options.pattern === 'antidelete').handler,
      statusCommand: registrations.find(item => item.options.pattern === 'antideletestatus').handler,
    };
  } finally {
    Module._load = originalLoad;
    delete require.cache[pluginPath];
  }
}

async function invoke(command, args) {
  let response = '';
  await command({}, {}, {}, { isOwner: true, args, reply: async value => { response = value; } });
  return response;
}

test('Nexus anti-delete command toggles each scope independently and supports the legacy universal switch', async () => {
  const { command, state } = loadCommand();
  await invoke(command, ['group']);
  await invoke(command, ['private', 'on']);
  await invoke(command, ['status']);
  await invoke(command, ['all', 'on']);
  assert.deepEqual(state, { gc: true, dm: true, status: true, all: true, recipient: null });
  await invoke(command, ['off']);
  assert.deepEqual(state, { gc: true, dm: true, status: true, all: false, recipient: null });
});

test('Nexus anti-delete command accepts phone numbers/JIDs/LIDs and can clear its destination', async () => {
  const { command, helpers, state } = loadCommand();
  assert.equal(helpers.normalizeRecipientJid('1234567890'), '1234567890@s.whatsapp.net');
  assert.equal(helpers.normalizeRecipientJid('123@lid'), '123@lid');
  assert.equal(helpers.normalizeRecipientJid('group-1@g.us'), 'group-1@g.us');
  assert.equal(helpers.normalizeRecipientJid('bad@invalid'), null);
  await invoke(command, ['+1234567890']);
  assert.equal(state.recipient, '1234567890@s.whatsapp.net');
  await invoke(command, ['target', '123@lid']);
  assert.equal(state.recipient, '123@lid');
  await invoke(command, ['target', 'off']);
  assert.equal(state.recipient, null);
});

test('Nexus anti-delete reports already-on/off states without changing them', async () => {
  const { command, statusCommand, state } = loadCommand();
  state.gc = true;
  const alreadyOn = await invoke(command, ['group', 'on']);
  assert.match(alreadyOn, /already ON for \*groups\*/i);
  assert.equal(state.gc, true);

  let response = '';
  await statusCommand({}, {}, {}, { isOwner: true, args: ['on'], reply: async text => { response = text; } });
  // The dedicated status command shares the same persisted scope state.
  assert.equal(state.status, true);
  await statusCommand({}, {}, {}, { isOwner: true, args: ['on'], reply: async text => { response = text; } });
  assert.match(response, /already ON/i);
});
