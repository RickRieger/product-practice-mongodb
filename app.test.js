// Tests for the product and user API, using Node's built-in test runner
// (node --test). The app is started once on a free port. The tests that
// save documents need MongoDB: they use MONGODB_URI, or a local "-test"
// database, and empty it before and after. GitHub Actions starts a
// MongoDB for them.
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const app = require('./app');
const Product = require('./routes/product/model/Products');
const User = require('./routes/users/model/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/product-practice-mongodb-test';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  server.close();
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

// Returns { status, body }. Pass rawBody to send text that isn't JSON.
async function call(method, route, { json, rawBody } = {}) {
  const options = { method, headers: {}, signal: AbortSignal.timeout(5000) };
  if (json !== undefined || rawBody !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = rawBody ?? JSON.stringify(json);
  }
  const response = await fetch(baseUrl + route, options);
  assert.match(response.headers.get('content-type'), /application\/json/, `${method} ${route} answers JSON`);
  return { status: response.status, body: await response.json() };
}

const P = '/api/products';
const MISSING_ID = '0123456789abcdef01234567'; // a valid ObjectId that no document has

describe('without the database', () => {
  it('GET /, /api/products and /users list the routes', async () => {
    assert.equal((await call('GET', '/')).body.message, 'Product and user API');
    assert.equal((await call('GET', P)).body.routes.length, 5);
    assert.equal((await call('GET', '/users')).body.routes.length, 4);
  });

  it('answers 404 in JSON for an unknown path', async () => {
    assert.deepEqual(await call('GET', '/nope'), { status: 404, body: { message: 'Nothing at GET /nope' } });
  });

  it('answers 400 in JSON, without the error object, when the body is not valid JSON', async () => {
    assert.deepEqual(await call('POST', `${P}/create-product`, { rawBody: '{"productName": ' }), {
      status: 400,
      body: { message: "The request body isn't valid JSON" },
    });
  });

  it('a database error answers 500 with a short message, not the error details', async (t) => {
    t.mock.method(console, 'error', () => {});
    t.mock.method(Product, 'find', () => Promise.reject(new Error('connection to db-host:27017 failed')));
    assert.deepEqual(await call('GET', `${P}/get-all-products`), { status: 500, body: { message: 'Error' } });
  });

  it('refuses requests with nothing to save before reaching the database', async () => {
    assert.equal((await call('PUT', `${P}/update-product-by-id/${MISSING_ID}`, { json: {} })).status, 400);
    assert.deepEqual(await call('POST', '/users/create-user', { json: { firstName: 'Ada' } }), {
      status: 400,
      body: { message: 'Please send a password' },
    });
    assert.equal((await call('PUT', `/users/update-user-by-id/${MISSING_ID}`, { json: { nickname: 'x' } })).status, 400);
  });
});

describe('with the database', () => {
  before(async () => {
    try {
      await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
    } catch (error) {
      throw new Error(`These tests need MongoDB at ${MONGODB_URI} (start it, or set MONGODB_URI): ${error.message}`);
    }
    // wait for the unique indexes on email and username
    await User.init();
  });

  beforeEach(async () => {
    await Product.deleteMany({});
    await User.deleteMany({});
  });

  describe('products', () => {
    it('creates, finds, updates and deletes a product', async () => {
      const created = await call('POST', `${P}/create-product`, { json: { productName: '  pants ' } });
      assert.equal(created.status, 200);
      assert.equal(created.body.data.productName, 'pants');
      const id = created.body.data._id;
      assert.match(id, /^[0-9a-f]{24}$/);

      assert.deepEqual((await call('GET', `${P}/get-all-products`)).body.data.map((p) => p.productName), ['pants']);
      assert.equal((await call('GET', `${P}/get-product-by-id/${id}`)).body.data.productName, 'pants');

      const updated = await call('PUT', `${P}/update-product-by-id/${id}`, { json: { productName: 'shorts' } });
      assert.equal(updated.body.data.productName, 'shorts');

      const deleted = await call('DELETE', `${P}/delete-product-by-id/${id}`);
      assert.equal(deleted.body.data.productName, 'shorts');
      assert.equal(await Product.countDocuments(), 0);
    });

    it('answers 400 for a missing or blank productName, on create and update', async () => {
      for (const json of [{}, { productName: '' }, { productName: '   ' }]) {
        const { status, body } = await call('POST', `${P}/create-product`, { json });
        assert.equal(status, 400, JSON.stringify(json));
        assert.equal(body.message, 'Please send a productName');
      }
      const { body } = await call('POST', `${P}/create-product`, { json: { productName: 'hats' } });
      const update = await call('PUT', `${P}/update-product-by-id/${body.data._id}`, { json: { productName: ' ' } });
      assert.equal(update.status, 400);
      assert.equal((await Product.findById(body.data._id)).productName, 'hats');
    });

    it('answers 404 for an id with no product, and 400 for an id that is not an ObjectId', async () => {
      for (const [method, route, json] of [
        ['GET', `${P}/get-product-by-id/${MISSING_ID}`],
        ['PUT', `${P}/update-product-by-id/${MISSING_ID}`, { productName: 'x' }],
        ['DELETE', `${P}/delete-product-by-id/${MISSING_ID}`],
      ]) {
        assert.deepEqual(await call(method, route, { json }), { status: 404, body: { message: 'No product with that id' } });
      }
      assert.deepEqual(await call('GET', `${P}/get-product-by-id/123`), { status: 400, body: { message: "That isn't a valid id" } });
    });
  });

  describe('users', () => {
    const ada = { firstName: 'Ada', lastName: 'Lovelace', email: 'Ada@Example.com', username: 'ada', password: 'first-secret' };

    it('creates a user with a hashed password, and never sends the hash', async () => {
      const created = await call('POST', '/users/create-user', { json: ada });
      assert.equal(created.status, 200);
      assert.equal(created.body.data.email, 'ada@example.com');
      assert.equal('password' in created.body.data, false);

      const saved = await User.findById(created.body.data._id);
      assert.notEqual(saved.password, ada.password);
      assert.equal(await bcrypt.compare(ada.password, saved.password), true);

      const all = await call('GET', '/users/get-all-users');
      assert.equal(all.body.data.length, 1);
      assert.equal('password' in all.body.data[0], false);
    });

    it('hashes a new password on update (it used to be saved as plain text)', async () => {
      const { body } = await call('POST', '/users/create-user', { json: ada });
      const updated = await call('PUT', `/users/update-user-by-id/${body.data._id}`, { json: { password: 'second-secret', lastName: 'King' } });
      assert.equal(updated.status, 200);
      assert.equal(updated.body.data.lastName, 'King');
      assert.equal('password' in updated.body.data, false);

      const saved = await User.findById(body.data._id);
      assert.notEqual(saved.password, 'second-secret');
      assert.equal(await bcrypt.compare('second-secret', saved.password), true);
    });

    it('answers 400 for missing fields or a bad email, and 409 for a taken email or username', async () => {
      const missing = await call('POST', '/users/create-user', { json: { ...ada, firstName: '' } });
      assert.deepEqual(missing, { status: 400, body: { message: 'Please send a firstName' } });
      const badEmail = await call('POST', '/users/create-user', { json: { ...ada, email: 'not-an-email' } });
      assert.deepEqual(badEmail, { status: 400, body: { message: 'Please send a valid email' } });

      await call('POST', '/users/create-user', { json: ada });
      assert.deepEqual(await call('POST', '/users/create-user', { json: { ...ada, username: 'ada2' } }), {
        status: 409,
        body: { message: 'That email is already taken' },
      });
      assert.deepEqual(await call('POST', '/users/create-user', { json: { ...ada, email: 'other@example.com' } }), {
        status: 409,
        body: { message: 'That username is already taken' },
      });
      assert.equal(await User.countDocuments(), 1);
    });

    it('deletes a user, and answers 404 for an id with no user', async () => {
      const { body } = await call('POST', '/users/create-user', { json: ada });
      const deleted = await call('DELETE', `/users/delete-user-by-id/${body.data._id}`);
      assert.equal(deleted.status, 200);
      assert.equal('password' in deleted.body.data, false);
      assert.deepEqual(await call('DELETE', `/users/delete-user-by-id/${body.data._id}`), {
        status: 404,
        body: { message: 'No user with that id' },
      });
    });
  });
});
