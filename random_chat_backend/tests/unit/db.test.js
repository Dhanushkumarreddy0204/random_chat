const mongoose = require('mongoose');
const connectDB = require('../../src/config/db');
const { validateMongoUri, describeMongoError } = connectDB;

describe('MongoDB startup diagnostics', () => {
    afterEach(() => jest.restoreAllMocks());

    test('requires a valid, populated connection string', () => {
        expect(() => validateMongoUri('')).toThrow('MONGODB_URI is missing');
        expect(() => validateMongoUri('https://example.com')).toThrow('MONGODB_URI is invalid');
        expect(() => validateMongoUri('mongodb+srv://user:<password>@example.net/db')).toThrow('MONGODB_URI is invalid');
        expect(validateMongoUri(' mongodb+srv://user:pass@example.net/db ')).toBe('mongodb+srv://user:pass@example.net/db');
    });

    test.each(['localhost:27017', '127.0.0.1:27017', '[::1]:27017'])('rejects local host %s on Render', host => {
        const uri = `mongodb://user:pass@${host}/db`;
        expect(() => validateMongoUri(uri, true)).toThrow('local database');
        expect(validateMongoUri(uri, false)).toBe(uri);
    });

    test('distinguishes authentication, DNS and topology failures', () => {
        expect(describeMongoError({ code: 18 })).toMatchObject({ type: 'authentication', retryable: false });
        expect(describeMongoError({ syscall: 'querySrv', code: 'ECONNREFUSED' })).toMatchObject({ type: 'DNS', retryable: true });
        const topology = { name: 'MongooseServerSelectionError', reason: { servers: new Map([['node', { error: { cause: { code: 'ETIMEDOUT' } } }]]) } };
        expect(describeMongoError(topology)).toMatchObject({ type: 'network/server selection', retryable: true });
    });

    test('retries a transient failure and verifies the ping before succeeding', async () => {
        const ping = jest.fn().mockResolvedValue({ ok: 1 });
        const conn = { connection: { db: { command: ping } } };
        const connect = jest.spyOn(mongoose, 'connect')
            .mockRejectedValueOnce({ name: 'MongooseServerSelectionError' })
            .mockResolvedValueOnce(conn);
        jest.spyOn(mongoose, 'disconnect').mockResolvedValue();
        const delay = jest.fn().mockResolvedValue();
        expect(await connectDB({ env: { NODE_ENV: 'production', MONGODB_URI: 'mongodb+srv://user:pass@example.net/db' }, delay })).toBe(conn);
        expect(connect).toHaveBeenCalledTimes(2);
        expect(delay).toHaveBeenCalledWith(2000);
        expect(ping).toHaveBeenCalledWith({ ping: 1 });
    });

    test('does not retry bad credentials or expose them in errors', async () => {
        const connect = jest.spyOn(mongoose, 'connect').mockRejectedValue({ code: 18, message: 'secret-password' });
        jest.spyOn(mongoose, 'disconnect').mockResolvedValue();
        const log = jest.spyOn(console, 'error').mockImplementation(() => {});
        const delay = jest.fn();
        await expect(connectDB({ env: { RENDER: 'true', MONGODB_URI: 'mongodb+srv://user:secret-password@example.net/db' }, delay })).rejects.toThrow('authentication');
        expect(connect).toHaveBeenCalledTimes(1);
        expect(delay).not.toHaveBeenCalled();
        expect(JSON.stringify(log.mock.calls)).not.toContain('secret-password');
    });
});
