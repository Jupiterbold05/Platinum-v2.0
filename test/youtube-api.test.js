'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createYoutubeApi, youtubeUrl, chooseFormats } = require('../lib/youtubeApi');

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return value; },
  };
}

const info = {
  id: 'dQw4w9WgXcQ', title: 'Example', uploader: 'Channel', duration: 225,
  thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/default.jpg',
  formats: [
    { url: 'https://cdn.example/video.mp4', ext: 'mp4', height: 720, vcodec: 'avc1', acodec: 'mp4a', tbr: 1000 },
    { url: 'https://cdn.example/audio.m4a', ext: 'm4a', abr: 128, vcodec: 'none', acodec: 'mp4a' },
  ],
};

test('YouTube API accepts only canonical YouTube watch and short URLs', () => {
  assert.ok(youtubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'));
  assert.ok(youtubeUrl('https://youtu.be/dQw4w9WgXcQ?t=4'));
  assert.equal(youtubeUrl('https://evil-youtube.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(youtubeUrl('https://youtube.com/watch?v=short'), null);
  assert.equal(youtubeUrl('text https://youtu.be/dQw4w9WgXcQ'), null);
});

test('format selection maps separate audio and video URLs', () => {
  assert.deepEqual(chooseFormats(info), {
    audio_url: 'https://cdn.example/audio.m4a', video_url: 'https://cdn.example/video.mp4',
    audio_format: 'm4a', video_format: 'mp4', audio_bitrate: 128, video_height: 720,
  });
});

test('route rejects missing or invalid URLs before invoking yt-dlp', async () => {
  let invoked = false;
  const handler = createYoutubeApi({ run: async () => { invoked = true; return { stdout: '{}' }; } });
  const missing = response();
  await handler({ query: {}, body: {}, headers: {} }, missing);
  assert.equal(missing.statusCode, 400);
  assert.equal(invoked, false);
});

test('route returns normalized metadata and honors optional bearer token', async () => {
  const handler = createYoutubeApi({ token: 'secret', run: async (url) => {
    assert.equal(url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    return { stdout: JSON.stringify(info) };
  }});
  const unauthorized = response();
  await handler({ query: { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }, headers: {} }, unauthorized);
  assert.equal(unauthorized.statusCode, 401);
  const ok = response();
  await handler({ query: { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }, headers: { authorization: 'Bearer secret' } }, ok);
  assert.equal(ok.statusCode, 200);
  assert.equal(ok.body.audio_url, 'https://cdn.example/audio.m4a');
  assert.equal(ok.body.video_url, 'https://cdn.example/video.mp4');
  assert.equal(ok.body.duration_text, '3:45');
});

test('route converts extractor failures to a safe 502 response', async () => {
  const handler = createYoutubeApi({ run: async () => { throw new Error('private video'); } });
  const res = response();
  await handler({ query: { url: 'https://youtu.be/dQw4w9WgXcQ' }, headers: {} }, res);
  assert.equal(res.statusCode, 502);
  assert.equal(res.body.ok, false);
});
