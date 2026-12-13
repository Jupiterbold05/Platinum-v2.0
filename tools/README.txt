One-off MongoDB maintenance scripts. They connect to MongoDB as soon as they are loaded and call
process.exit(1) when it is unreachable, so they must NOT live in plugins/ (that folder is loaded on every
bot start). Run one by hand when needed:   node tools/fixbankrupt.js
