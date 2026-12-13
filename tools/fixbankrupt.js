// Fixes the single-field desync: ELEVENLI's RPGStock document is still
// flagged isBankrupt: true even though its RPGCompany document shows the
// company recovered, re-listed, and is healthy. Every other field on the
// stock doc (price, shares, etc.) already looked correct/current, so this
// only touches isBankrupt (and isListed, just to be safe/consistent).
// Run with: node fixbankrupt.js

try {
    require('dotenv').config({ path: require('path').join(__dirname, '..', 'config.env') });
} catch (e) {}

const { MongoClient } = require('mongodb');

const MONGO_URI = process.env.MONGOURI || process.env.MONGO_URI || process.env.MONGODB_URI || process.env.DB_URI;
const DB_NAME = process.env.DB_NAME || process.env.MONGO_DB_NAME || undefined;
const STOCK_COLLECTION = 'rpgstocks';
const TICKER = 'ELEVENLI';

if (!MONGO_URI) {
    console.error('Mongo URI not found. Check the path/variable name at the top of this script.');
    process.exit(1);
}

async function main() {
    const client = new MongoClient(MONGO_URI);
    await client.connect();
    const db = DB_NAME ? client.db(DB_NAME) : client.db();
    const col = db.collection(STOCK_COLLECTION);

    const before = await col.findOne({ ticker: TICKER });
    if (!before) {
        console.error(`No stock document found for ticker ${TICKER}.`);
        await client.close();
        return;
    }
    console.log('Before:', JSON.stringify({ isBankrupt: before.isBankrupt, isListed: before.isListed, price: before.price }, null, 2));

    const result = await col.updateOne(
        { ticker: TICKER },
        { $set: { isBankrupt: false, isListed: true } }
    );
    console.log(`Matched: ${result.matchedCount}, Modified: ${result.modifiedCount}`);

    const after = await col.findOne({ ticker: TICKER });
    console.log('After:', JSON.stringify({ isBankrupt: after.isBankrupt, isListed: after.isListed, price: after.price }, null, 2));

    await client.close();
}

main().catch(e => { console.error(e); process.exit(1); });
