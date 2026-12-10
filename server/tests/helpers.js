// Shared setup for the API tests.
import mongoose from 'mongoose';
import app from '../app.js';

export const TEST_URI =
  process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/stravlite_test';

let server;
let baseUrl;

export async function connectTestDatabase() {
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 15000 });

  // Safety check: the tests delete data, so never run them on a real database.
  if (!mongoose.connection.name.endsWith('_test')) {
    await mongoose.disconnect();
    throw new Error('MONGODB_URI_TEST must point to a database ending in "_test"');
  }
}

export async function clearDatabase() {
  const models = Object.values(mongoose.models);
  // Let Mongoose finish building indexes, or the drop would interrupt it.
  await Promise.all(models.map((model) => model.init()));
  await mongoose.connection.db.dropDatabase();
  await Promise.all(models.map((model) => model.createIndexes()));
}

export async function startServer() {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
}

export async function stopServer() {
  await new Promise((resolve) => server.close(resolve));
}

// Sends a request and returns the status code and parsed JSON body.
export async function request(method, path, { body, userId, rawBody, headers } = {}) {
  const options = { method, headers: { ...headers } };

  if (userId) options.headers['X-Demo-User-Id'] = String(userId);
  if (body !== undefined || rawBody !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = rawBody ?? JSON.stringify(body);
  }

  const response = await fetch(baseUrl + path, options);
  const text = await response.text();
  return {
    status: response.status,
    headers: response.headers,
    body: text ? JSON.parse(text) : null,
  };
}
