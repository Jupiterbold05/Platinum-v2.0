// READ-ONLY diagnostic — makes no changes. Checks for duplicate RPGStock
// documents sharing the same ticker (the schema declares ticker unique,
// but that only holds if the index actually got built on this database).
// Run with: node check_stock_duplicates.js

try {
    require('dotenv').config({ path: require('path').join(__dirname, '..', 'config.env') });
} catch (e) {}

const { MongoClient } = require('mongodb');

const MONGO_URI = process.env.MONGOURI || process.env.MONGO_URI || process.env.MONGODB_URI || process.env.DB_URI;
const DB_NAME = process.env.DB_NAME || process.env.MONGO_DB_NAME || undefined;
const COLLECTION = 'rpgstocks'; // Mongoose pluralizes model name 'RPGStock' -> 'rpgstocks' by default

if (!MONGO_URI) {
    console.error('Mongo URI not found. Check the path/variable name at the top of this script.');
    process.exit(1);
}

async function main() {
    const client = new MongoClient(MONGO_URI);
    await client.connect();
    const db = DB_NAME ? client.db(DB_NAME) : client.db();

    // Confirm the actual collection name in case Mongoose used something else.
    const collections = await db.listCollections().toArray();
    const names = collections.map(c => c.name);
    console.log('Collections found:', names.filter(n => /stock/i.test(n)));

    const col = db.collection(COLLECTION);
    const all = await col.find({}).toArray();
    console.log(`Total documents in '${COLLECTION}': ${all.length}`);

    const byTicker = {};
    for (const doc of all) {
        const t = doc.ticker;
        (byTicker[t] = byTicker[t] || []).push(doc);
    }

    const dupes = Object.entries(byTicker).filter(([, docs]) => docs.length > 1);
    if (!dupes.length) {
        console.log('No duplicate tickers found in this collection.');
    } else {
        console.log(`Found ${dupes.length} ticker(s) with duplicate documents:`);
        for (const [ticker, docs] of dupes) {
            console.log(`\n--- ${ticker} (${docs.length} documents) ---`);
            for (const d of docs) {
                console.log(`  _id=${d._id} isListed=${d.isListed} isBankrupt=${d.isBankrupt} price=${d.price} companyId=${d.companyId}`);
            }
        }
    }

    // Also specifically print every ELEVENLI document regardless of the above.
    const elevenli = all.filter(d => String(d.ticker).toUpperCase() === 'ELEVENLI');
    console.log(`\nELEVENLI documents (${elevenli.length}):`);
    console.log(JSON.stringify(elevenli, null, 2));

    await client.close();
}

main().catch(e => { console.error(e); process.exit(1); });
