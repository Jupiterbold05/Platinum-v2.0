// One-time migration: strip non-string entries from RPGPlayer.financialHistory.
// Run once with: node fix_financialHistory.js
// Uses the raw MongoDB driver (no schema validation involved) so it can clean
// documents that Mongoose itself currently refuses to save.

// Load the same config.env your bot uses, so MONGO_URI is available here too.
// It lives in the parent folder relative to this script.
try {
    require('dotenv').config({ path: require('path').join(__dirname, '..', 'config.env') });
} catch (e) {
    console.warn('Could not load dotenv/config.env automatically — falling back to process.env. ' +
        'If the URI is missing below, double check the path/variable name.');
}

const { MongoClient } = require('mongodb');

const MONGO_URI = process.env.MONGOURI || process.env.MONGO_URI || process.env.MONGODB_URI || process.env.DB_URI;
const DB_NAME = process.env.DB_NAME || process.env.MONGO_DB_NAME || undefined; // leave undefined if the URI already includes the db name
const COLLECTION = 'weirdo_rpg'; // same collection name used elsewhere in torn.js

if (!MONGO_URI) {
    console.error('Mongo URI not found. Open your config.env (parent folder) and confirm the exact variable name ' +
        '(e.g. MONGOURI, MONGO_URI), then either rename it to match or edit this script to use that name.');
    process.exit(1);
}


function toStringEntry(e) {
    if (typeof e === 'string') return e;
    if (e && typeof e === 'object') {
        const d = new Date(Number(e.at) || Date.now());
        const ts = `${d.getDate()} ${d.toLocaleString('en-US', { month: 'short' })} ` +
                   `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        const amt = Number(e.amount) || 0;
        const label = e.label || 'Unlabeled transaction';
        return `[${ts}] ${amt >= 0 ? '+' : ''}$${amt.toLocaleString()} — ${label}`;
    }
    return String(e);
}

async function main() {
    const client = new MongoClient(MONGO_URI);
    await client.connect();
    const db = DB_NAME ? client.db(DB_NAME) : client.db();
    const col = db.collection(COLLECTION);

    const cursor = col.find({ financialHistory: { $elemMatch: { $type: 'object' } } });
    let fixed = 0;
    while (await cursor.hasNext()) {
        const doc = await cursor.next();
        const cleaned = (doc.financialHistory || []).map(toStringEntry);
        await col.updateOne({ _id: doc._id }, { $set: { financialHistory: cleaned } });
        fixed++;
        console.log(`Fixed ${doc._id} (${cleaned.length} entries)`);
    }
    console.log(`Done. Fixed ${fixed} player document(s).`);
    await client.close();
}

main().catch(e => { console.error(e); process.exit(1); });
