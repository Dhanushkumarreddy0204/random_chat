const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
        });
        await conn.connection.db.command({ ping: 1 });


        console.log(`✅ MongoDB connected successfully: ${conn.connection.host}`);

        // Connection event listeners
        mongoose.connection.on('error', (err) => {
            console.error('❌ MongoDB connection error:', err);
        });

        mongoose.connection.on('disconnected', () => {
            console.log('⚠️  MongoDB disconnected');
        });

    } catch (error) {
        const dns = error.syscall === 'querySrv' || error.syscall === 'queryTxt';
        console.error('MongoDB connection failed:', error.code || error.name,
            dns ? 'Check DNS access to Atlas SRV/TXT records or use the Atlas-provided standard connection string.'
                : 'Check MONGODB_URI, credentials and database network access.');
        process.exit(1);
    }
};

module.exports = connectDB;
