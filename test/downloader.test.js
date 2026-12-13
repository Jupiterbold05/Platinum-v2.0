'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const downloader = require('../plugins/downloader');
const { commands } = require('../command');

test('YouTube ID extraction accepts exact supported URLs and rejects lookalike hosts', () => {
  assert.equal(downloader.extractYtId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(downloader.extractYtId('https://youtu.be/dQw4w9WgXcQ?t=4'), 'dQw4w9WgXcQ');
  assert.equal(downloader.extractYtId('https://evil-youtube.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(downloader.extractYtId('text https://www.youtube.com/watch?v=dQw4w9WgXcQ'), null);
});

test('YouTube duration formatting handles seconds and timestamp strings', () => {
  assert.equal(downloader.fmtDuration(225), '3:45');
  assert.equal(downloader.fmtDuration('3:45'), '3:45');
  assert.equal(downloader.fmtDuration('1:02:03'), '62:03');
});

test('Facebook response extraction keeps usable result wrappers', () => {
  const links = downloader.extractFbLinks({
    data: { message: 'empty' },
    result: { links: [{ download: 'https://cdn.example/video.mp4', quality: 'HD' }] },
  });
  assert.deepEqual(links, [{ quality: 'HD', url: 'https://cdn.example/video.mp4' }]);
});

test('play no longer claims the colliding mp3 alias', () => {
  const play = commands.find(command => command.pattern === 'play');
  assert.ok(play);
  assert.equal(play.alias.includes('mp3'), false);
});

test('play accepts both numeric and displayed emoji format replies', () => {
  assert.equal(downloader.normalizePlayChoice('1'), '1');
  assert.equal(downloader.normalizePlayChoice('1️⃣'), '1');
  assert.equal(downloader.normalizePlayChoice('2'), '2');
  assert.equal(downloader.normalizePlayChoice('2️⃣'), '2');
  assert.equal(downloader.normalizePlayChoice('3'), null);
});

test('play sender normalization handles linked-device replies', () => {
  assert.equal(downloader.comparableSender('12345:7@s.whatsapp.net'), '12345');
  assert.equal(downloader.comparableSender('12345@s.whatsapp.net'), '12345');
});
