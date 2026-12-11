const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']); // same DNS workaround as server.js
require('dotenv').config({ quiet: true });

if (!process.env.MONGO_URI_TEST) {
  throw new Error('MONGO_URI_TEST is not set. Refusing to run tests.');
}
if (process.env.MONGO_URI_TEST === process.env.MONGO_URI) {
  throw new Error('MONGO_URI_TEST must point to a different database than MONGO_URI.');
}

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.MONGO_URI_TEST;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';