require("dotenv").config();
const mongoose = require("mongoose");

const DEFAULT_LOCAL_URI = "mongodb://127.0.0.1:27017/automart";

async function connect(uri, label) {
  const connection = await mongoose.createConnection(uri).asPromise();
  const { host, port, name } = connection;
  console.log(`${label} connected: ${host}:${port}/${name}`);
  return connection;
}

async function migrate() {
  const sourceUri = process.env.SOURCE_MONGODB_URI || DEFAULT_LOCAL_URI;
  const targetUri = process.env.TARGET_MONGODB_URI || process.env.MONGODB_URI;

  if (!targetUri) {
    throw new Error("Missing TARGET_MONGODB_URI (or MONGODB_URI) for Atlas migration.");
  }

  if (sourceUri === targetUri) {
    throw new Error("Source and target URIs are the same. Aborting to avoid accidental overwrite.");
  }

  const source = await connect(sourceUri, "Source");
  const target = await connect(targetUri, "Target");

  try {
    const collections = await source.db.listCollections().toArray();
    const userCollections = collections
      .map((item) => item.name)
      .filter((name) => !name.startsWith("system."));

    console.log(`Found ${userCollections.length} collections to migrate.`);

    for (const collectionName of userCollections) {
      const sourceCollection = source.db.collection(collectionName);
      const targetCollection = target.db.collection(collectionName);

      const documents = await sourceCollection.find({}).toArray();
      await targetCollection.deleteMany({});
      if (documents.length) {
        await targetCollection.insertMany(documents, { ordered: false });
      }
      console.log(`Migrated ${collectionName}: ${documents.length} docs`);
    }

    console.log("Migration complete. Local Compass data copied to Atlas.");
  } finally {
    await source.close();
    await target.close();
  }
}

migrate().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exit(1);
});
