'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  VIEW_ONCE_TRIGGERS,
  isIntentionalNonPrefixPattern,
  canDispatchCommand,
} = require('../lib/dispatch');

test('ordinary textual commands are not eligible for non-prefix dispatch', () => {
  assert.equal(isIntentionalNonPrefixPattern({ pattern: 'menu' }), false);
  assert.equal(isIntentionalNonPrefixPattern({ pattern: 'play' }), false);
  assert.equal(isIntentionalNonPrefixPattern({ pattern: '❤️', dontAddCommandList: true }), true);
  assert.equal(isIntentionalNonPrefixPattern({ pattern: /^reply\s+/i }), true);
});

test('prefixed ordinary command remains dispatchable when mode authorization allows it', () => {
  const cmdData = { pattern: 'menu' };
  assert.equal(canDispatchCommand({
    cmdData,
    trigger: 'menu',
    isOwner: false,
    isSudo: false,
    fromMe: false,
  }), true);
});

test('vv and every registered alias require owner or Sudo in public and private flows', () => {
  for (const trigger of VIEW_ONCE_TRIGGERS) {
    const cmdData = { pattern: trigger };
    assert.equal(canDispatchCommand({
      cmdData,
      trigger,
      isOwner: false,
      isSudo: false,
      fromMe: false,
    }), false, `ordinary user should be blocked for ${trigger}`);
    assert.equal(canDispatchCommand({
      cmdData,
      trigger,
      isOwner: true,
      isSudo: false,
      fromMe: false,
    }), true, `owner should be allowed for ${trigger}`);
    assert.equal(canDispatchCommand({
      cmdData,
      trigger,
      isOwner: false,
      isSudo: true,
      fromMe: false,
    }), true, `Sudo should be allowed for ${trigger}`);
  }
});

test('fromMe-only commands remain protected by the shared gate', () => {
  const cmdData = { pattern: 'ownercommand', fromMe: true };
  assert.equal(canDispatchCommand({ cmdData, trigger: 'ownercommand', isOwner: false, isSudo: false, fromMe: false }), false);
  assert.equal(canDispatchCommand({ cmdData, trigger: 'ownercommand', isOwner: false, isSudo: false, fromMe: true }), true);
});

test('status saver commands require owner or Sudo in both public and private modes', () => {
  const cmdData = { pattern: 'save', ownerOrSudo: true };
  for (const fromMe of [false, true]) {
    assert.equal(canDispatchCommand({ cmdData, trigger: 'save', isOwner: false, isSudo: false, fromMe }), false);
    assert.equal(canDispatchCommand({ cmdData, trigger: 'save', isOwner: true, isSudo: false, fromMe }), true);
    assert.equal(canDispatchCommand({ cmdData, trigger: 'save', isOwner: false, isSudo: true, fromMe }), true);
  }
});
