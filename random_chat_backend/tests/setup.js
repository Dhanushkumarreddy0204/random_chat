const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');

let mongod;

beforeAll(async () => {
    // This will create an new instance of "MongoMemoryServer" and automatically start it
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();

    // Mongoose connection options
    const mongooseOpts = {
        // useNewUrlParser: true, // No longer needed in Mongoose 6+
        // useUnifiedTopology: true,
    };

    await mongoose.connect(uri, mongooseOpts);
});

afterAll(async () => {
    const server = require.cache[require.resolve('../src/server')]?.exports;
    await server?.shutdownChats();
    await mongoose.disconnect();
    await mongod?.stop();
});

afterEach(async () => {
    // Cleanup the database between tests
    const collections = mongoose.connection.collections;
    for (const key in collections) {
        const collection = collections[key];
        await collection.deleteMany();
    }
});
