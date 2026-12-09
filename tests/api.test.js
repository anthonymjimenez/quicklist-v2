// Exercises the real routes, controllers, login checks and a real MongoDB.
// Only the source of the login signing key is replaced.
const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");
const http = require("node:http");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const DOMAIN = "test.example.com";
const AUDIENCE = "https://quicklist.test/api";
process.env.AUTH0_DOMAIN = DOMAIN;
process.env.AUTH0_AUDIENCE = AUDIENCE;
process.env.SCRAPER_ALLOW_PRIVATE = "true";
delete process.env.MONGO_URI;

const createApp = require("../app");
const { createCheckJwt } = require("../utils/checkJwt");
const Item = require("../models/Item");
const Category = require("../models/Category");
const Interest = require("../models/Interest");

const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

const sign = (sub, overrides = {}) =>
  jwt.sign({ sub }, privateKey, {
    algorithm: "RS256",
    audience: AUDIENCE,
    issuer: `https://${DOMAIN}/`,
    expiresIn: "1h",
    ...overrides,
  });

const ALICE = "auth0|alice";
const BOB = "auth0|bob";
const ITEMS = "/api/v1/items";
const CATEGORIES = "/api/v1/categories";
const INTEREST = "/api/v1/interest/main-mode";

const buildApp = (scrapesPerMinute = { public: 10000, user: 10000 }, interestVotesPerMinute = 10000) =>
  createApp({ checkJwt: createCheckJwt({ secret: publicKey }), scrapesPerMinute, interestVotesPerMinute });

let app;
let mongo;
let store;
let storeUrl;
let storePrice;

const as = (sub) => ({
  get: (path) => request(app).get(path).set("Authorization", `Bearer ${sign(sub)}`),
  post: (path) => request(app).post(path).set("Authorization", `Bearer ${sign(sub)}`),
  patch: (path) => request(app).patch(path).set("Authorization", `Bearer ${sign(sub)}`),
  delete: (path) => request(app).delete(path).set("Authorization", `Bearer ${sign(sub)}`),
});

const newList = async (sub, title = "Wishlist") =>
  (await as(sub).post(CATEGORIES).send({ title }).expect(200)).body.results;

const newItem = async (sub, listId) =>
  (await as(sub).post(ITEMS).send({ url: `${storeUrl}/product`, categories: [listId] }).expect(200)).body.results;

before(async () => {
  app = buildApp();
  store = http.createServer((req, res) => {
    if (req.url === "/blocked") { res.statusCode = 403; return res.end("no"); }
    if (req.url === "/no-product") { res.setHeader("content-type", "text/html"); return res.end("<title>About</title>"); }
    res.setHeader("content-type", "text/html");
    const offers = storePrice === null ? {} : { offers: { price: String(storePrice), availability: "https://schema.org/InStock" } };
    return res.end(`<title>x</title><script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: "Shoe", image: "/shoe.jpg", ...offers })}</script>`);
  });
  await new Promise((resolve) => store.listen(0, "127.0.0.1", resolve));
  storeUrl = `http://127.0.0.1:${store.address().port}`;
});

beforeEach(async () => {
  storePrice = 50;
  if (mongoose.connection.readyState === 1) {
    await Item.deleteMany({});
    await Category.deleteMany({});
    await Interest.deleteMany({});
  }
});

after(async () => {
  store.closeAllConnections();
  store.close();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

/* These run first, before any database exists. */

test("the public preview works with no database at all", async () => {
  const res = await request(app).post(`${ITEMS}/preview`).send({ url: `${storeUrl}/product` }).expect(200);
  assert.strictEqual(res.body.results.price, 50);
  assert.strictEqual(res.body.results.createdBy, undefined);
  assert.strictEqual(mongoose.connection.readyState, 0);
});

test("logged-in routes return 503, not a crash, when the database is unavailable", async () => {
  const res = await as(ALICE).get(ITEMS).expect(503);
  assert.match(res.body.error, /database/);
});

test("the interest count reports 503 when the database is unavailable", async () => {
  await request(app).get(INTEREST).expect(503);
  await request(app).post(INTEREST).expect(503);
});

test("connect the test database", async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri("quicklist");
  await as(ALICE).get(ITEMS).expect(200);
  assert.strictEqual(mongoose.connection.readyState, 1);
});

/* Login */

const PROTECTED = [
  ["get", ITEMS], ["post", ITEMS], ["patch", ITEMS], ["delete", ITEMS],
  ["get", `${ITEMS}/getItemCategories/${"a".repeat(24)}`],
  ["patch", `${ITEMS}/auto`], ["patch", `${ITEMS}/addCategories`], ["patch", `${ITEMS}/removeCategories`],
  ["get", CATEGORIES], ["post", CATEGORIES], ["patch", CATEGORIES], ["delete", CATEGORIES],
];

test("every protected route refuses a request with no token", async () => {
  for (const [method, path] of PROTECTED) {
    const res = await request(app)[method](path).send({});
    assert.strictEqual(res.status, 401, `${method} ${path}`);
    assert.strictEqual(res.body.error, "Please log in to do that.");
  }
});

test("invalid tokens are refused", async () => {
  const other = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const bad = {
    expired: sign(ALICE, { expiresIn: -10 }),
    "wrong audience": sign(ALICE, { audience: "https://other" }),
    "wrong issuer": sign(ALICE, { issuer: "https://evil.example.com/" }),
    "wrong signing key": jwt.sign({ sub: ALICE }, other.privateKey, { algorithm: "RS256", audience: AUDIENCE, issuer: `https://${DOMAIN}/` }),
    "HS256 signed with the public key": jwt.sign({ sub: ALICE }, crypto.createHash("sha256").update(publicKey).digest(), { algorithm: "HS256", audience: AUDIENCE, issuer: `https://${DOMAIN}/` }),
    "unsigned": `${Buffer.from('{"alg":"none","typ":"JWT"}').toString("base64url")}.${Buffer.from(JSON.stringify({ sub: ALICE, aud: AUDIENCE, iss: `https://${DOMAIN}/` })).toString("base64url")}.`,
    garbage: "not-a-token",
  };
  for (const [name, token] of Object.entries(bad)) {
    const res = await request(app).get(ITEMS).set("Authorization", `Bearer ${token}`);
    assert.strictEqual(res.status, 401, name);
  }
});

test("missing Auth0 settings lock protected routes but leave the public one working", async () => {
  delete process.env.AUTH0_DOMAIN;
  try {
    const locked = createApp({ checkJwt: createCheckJwt({ secret: publicKey }) });
    const res = await request(locked).get(ITEMS).set("Authorization", `Bearer ${sign(ALICE)}`);
    assert.strictEqual(res.status, 500);
    assert.doesNotMatch(res.body.error, /AUTH0/);
    await request(locked).post(`${ITEMS}/preview`).send({ url: `${storeUrl}/product` }).expect(200);
  } finally {
    process.env.AUTH0_DOMAIN = DOMAIN;
  }
});

/* One user can never reach another user's data */

test("another user can't see, change or delete anything", async () => {
  const list = await newList(ALICE);
  const item = await newItem(ALICE, list._id);
  const bob = as(BOB);
  const bobList = await newList(BOB, "Bob's list");

  assert.deepStrictEqual((await bob.get(ITEMS).expect(200)).body.results, []);
  assert.deepStrictEqual((await bob.get(CATEGORIES).expect(200)).body.results.map((c) => c.title), ["Bob's list"]);
  await bob.get(`${ITEMS}/getItemCategories/${item._id}`).expect(404);
  await bob.patch(ITEMS).send({ id: item._id, updates: { title: "Hacked" } }).expect(404);
  await bob.patch(`${ITEMS}/auto`).send({ id: item._id }).expect(404);
  await bob.delete(`${ITEMS}?itemId=${item._id}`).expect(404);
  await bob.patch(CATEGORIES).send({ id: list._id, updates: { title: "Hacked" } }).expect(404);
  await bob.delete(`${CATEGORIES}?categoryId=${list._id}`).expect(404);
  await bob.patch(`${ITEMS}/addCategories`).send({ id: item._id, categories: [bobList._id] }).expect(404);
  await bob.patch(`${ITEMS}/removeCategories`).send({ id: item._id, categories: [list._id] }).expect(404);
  await bob.post(ITEMS).send({ url: `${storeUrl}/product`, categories: [list._id] }).expect(404);

  const savedItem = await Item.findById(item._id);
  const savedList = await Category.findById(list._id);
  assert.strictEqual(savedItem.title, "Shoe");
  assert.strictEqual(savedItem.createdBy, ALICE);
  assert.strictEqual(savedList.title, "Wishlist");
  assert.strictEqual(savedList.items.length, 1);
  assert.strictEqual(await Item.countDocuments(), 1);
});

test("a user can't add their item to someone else's list", async () => {
  const aliceList = await newList(ALICE);
  const bobList = await newList(BOB);
  const bobItem = await newItem(BOB, bobList._id);
  await as(BOB).patch(`${ITEMS}/addCategories`).send({ id: bobItem._id, categories: [aliceList._id] }).expect(404);
  assert.strictEqual((await Category.findById(aliceList._id)).items.length, 0);
});

test("the user always comes from the token, never the request", async () => {
  const list = await as(ALICE).post(CATEGORIES).send({ title: "Mine", user_id: BOB, createdBy: BOB }).expect(200);
  assert.strictEqual(list.body.results.createdBy, ALICE);
  const item = await as(ALICE).post(ITEMS).send({ url: `${storeUrl}/product`, categories: [list.body.results._id], user_id: BOB, createdBy: BOB }).expect(200);
  assert.strictEqual(item.body.results.createdBy, ALICE);
  assert.deepStrictEqual((await as(BOB).get(`${ITEMS}?user=${encodeURIComponent(ALICE)}`).expect(200)).body.results, []);
  assert.deepStrictEqual((await as(BOB).get(`${CATEGORIES}?user=${encodeURIComponent(ALICE)}`).expect(200)).body.results, []);
});

test("edits can't change protected fields", async () => {
  const list = await newList(ALICE);
  const item = await newItem(ALICE, list._id);
  await as(ALICE).patch(ITEMS).send({ id: item._id, updates: { title: "New", createdBy: BOB, url: "http://evil.example.com", categories: [] } }).expect(200);
  const saved = await Item.findById(item._id);
  assert.strictEqual(saved.title, "New");
  assert.strictEqual(saved.createdBy, ALICE);
  assert.strictEqual(saved.url, item.url);
  assert.strictEqual(saved.categories.length, 1);
  await as(ALICE).patch(CATEGORIES).send({ id: list._id, updates: { title: "Renamed", createdBy: BOB, items: [] } }).expect(200);
  const savedList = await Category.findById(list._id);
  assert.strictEqual(savedList.createdBy, ALICE);
  assert.strictEqual(savedList.items.length, 1);
});

test("query-injection attempts are rejected", async () => {
  await newItem(ALICE, (await newList(ALICE))._id);
  await as(BOB).patch(ITEMS).send({ id: { $ne: null }, updates: { title: "x" } }).expect(400);
  await as(BOB).delete(`${ITEMS}?itemId[$ne]=x`).expect(400);
  await as(BOB).post(ITEMS).send({ url: `${storeUrl}/product`, categories: [{ $ne: null }] }).expect(400);
  await as(ALICE).patch(CATEGORIES).send({ id: "a".repeat(24), updates: "nope" }).expect(404);
  assert.strictEqual((await Item.findOne()).title, "Shoe");
});

/* Saving items */

test("adding an item saves it and links it to its lists", async () => {
  const one = await newList(ALICE, "One");
  const two = await newList(ALICE, "Two");
  const res = await as(ALICE).post(ITEMS).send({ url: `${storeUrl}/product`, categories: [one._id, two._id, one._id] }).expect(200);
  assert.strictEqual(res.body.results.price, 50);
  assert.strictEqual(res.body.results.image, `${storeUrl}/shoe.jpg`);
  assert.strictEqual(res.body.results.categories.length, 2);
  const lists = (await as(ALICE).get(CATEGORIES).expect(200)).body.results;
  assert.ok(lists.every((list) => list.items.length === 1 && list.items[0].title === "Shoe"));
});

test("failed scrapes save nothing and explain why", async () => {
  const list = await newList(ALICE);
  const blocked = await as(ALICE).post(ITEMS).send({ url: `${storeUrl}/blocked`, categories: [list._id] }).expect(422);
  assert.match(blocked.body.error, /blocked/);
  const missing = await as(ALICE).post(ITEMS).send({ url: `${storeUrl}/no-product`, categories: [list._id] }).expect(422);
  assert.match(missing.body.error, /No product details/);
  await as(ALICE).post(ITEMS).send({ url: "nonsense", categories: [list._id] }).expect(422);
  assert.strictEqual(await Item.countDocuments(), 0);
  assert.strictEqual((await Category.findById(list._id)).items.length, 0);
});

test("an item needs at least one list", async () => {
  for (const categories of [undefined, [], "abc", ["bad-id"]]) {
    await as(ALICE).post(ITEMS).send({ url: `${storeUrl}/product`, categories }).expect(400);
  }
  assert.strictEqual(await Item.countDocuments(), 0);
});

test("items without a price can be saved and given one later", async () => {
  storePrice = null;
  const item = await newItem(ALICE, (await newList(ALICE))._id);
  assert.strictEqual(item.price, undefined);
  const res = await as(ALICE).patch(ITEMS).send({ id: item._id, updates: { price: "19.99" } }).expect(200);
  assert.strictEqual(res.body.results.price, 19.99);
});

test("price edits are validated, and clearing removes the price", async () => {
  const item = await newItem(ALICE, (await newList(ALICE))._id);
  await as(ALICE).patch(ITEMS).send({ id: item._id, updates: { price: "abc" } }).expect(400);
  await as(ALICE).patch(ITEMS).send({ id: item._id, updates: { price: -5 } }).expect(400);
  await as(ALICE).patch(ITEMS).send({ id: item._id, updates: { title: { $gt: "" } } }).expect(400);
  assert.strictEqual((await Item.findById(item._id)).price, 50);
  await as(ALICE).patch(ITEMS).send({ id: item._id, updates: { price: "" } }).expect(200);
  assert.strictEqual((await Item.findById(item._id)).price, undefined);
});

test("auto-update refreshes the price and keeps old values when a page lacks them", async () => {
  const item = await newItem(ALICE, (await newList(ALICE))._id);
  storePrice = 42;
  const res = await as(ALICE).patch(`${ITEMS}/auto`).send({ id: item._id }).expect(200);
  assert.strictEqual(res.body.results.price, 42);
  storePrice = null;
  const kept = await as(ALICE).patch(`${ITEMS}/auto`).send({ id: item._id }).expect(200);
  assert.strictEqual(kept.body.results.price, 42);
  assert.strictEqual(kept.body.results.availability, true);
});

test("a failed auto-update leaves the item untouched", async () => {
  const item = await newItem(ALICE, (await newList(ALICE))._id);
  await Item.updateOne({ _id: item._id }, { url: `${storeUrl}/blocked` });
  await as(ALICE).patch(`${ITEMS}/auto`).send({ id: item._id }).expect(422);
  assert.strictEqual((await Item.findById(item._id)).price, 50);
});

/* Lists stay in step with items */

test("adding and removing lists updates both sides", async () => {
  const one = await newList(ALICE, "One");
  const two = await newList(ALICE, "Two");
  const item = await newItem(ALICE, one._id);
  const added = await as(ALICE).patch(`${ITEMS}/addCategories`).send({ id: item._id, categories: [two._id, one._id] }).expect(200);
  assert.strictEqual(added.body.results.categories.length, 2);
  assert.strictEqual((await Category.findById(two._id)).items.length, 1);
  assert.strictEqual((await Category.findById(one._id)).items.length, 1);
  const removed = await as(ALICE).patch(`${ITEMS}/removeCategories`).send({ id: item._id, categories: [one._id] }).expect(200);
  assert.deepStrictEqual(removed.body.results.categories, [two._id]);
  assert.strictEqual((await Category.findById(one._id)).items.length, 0);
});

test("deleting an item removes it from its lists", async () => {
  const list = await newList(ALICE);
  const item = await newItem(ALICE, list._id);
  const res = await as(ALICE).delete(`${ITEMS}?itemId=${item._id}`).expect(200);
  assert.strictEqual(res.body.results._id, item._id);
  assert.strictEqual(await Item.countDocuments(), 0);
  assert.strictEqual((await Category.findById(list._id)).items.length, 0);
});

test("deleting a list removes it from items but keeps the items", async () => {
  const list = await newList(ALICE);
  const item = await newItem(ALICE, list._id);
  const res = await as(ALICE).delete(`${CATEGORIES}?categoryId=${list._id}`).expect(200);
  assert.deepStrictEqual(res.body.results.items, [item._id]);
  assert.strictEqual(await Category.countDocuments(), 0);
  assert.strictEqual((await Item.findById(item._id)).categories.length, 0);
});

test("list names are validated with readable messages", async () => {
  const res = await as(ALICE).post(CATEGORIES).send({ title: "x" }).expect(400);
  assert.match(res.body.error, /at least 2 characters/);
  await as(ALICE).post(CATEGORIES).send({}).expect(400);
  await as(ALICE).post(CATEGORIES).send({ title: "x".repeat(101) }).expect(400);
});

/* Main mode interest */

test("anyone can add to the interest count, with no login", async () => {
  assert.strictEqual((await request(app).get(INTEREST).expect(200)).body.count, 0);
  assert.strictEqual((await request(app).post(INTEREST).expect(200)).body.count, 1);
  assert.strictEqual((await request(app).post(INTEREST).expect(200)).body.count, 2);
  assert.strictEqual((await request(app).get(INTEREST).expect(200)).body.count, 2);
});

test("simultaneous clicks are all counted, in one record", async () => {
  await Promise.all(Array.from({ length: 25 }, () => request(app).post(INTEREST).expect(200)));
  assert.strictEqual((await request(app).get(INTEREST).expect(200)).body.count, 25);
  assert.strictEqual(await Interest.countDocuments(), 1);
});

test("repeat clicks are rate limited, but reading the count isn't", async () => {
  const limited = buildApp(undefined, 2);
  await request(limited).post(INTEREST).expect(200);
  await request(limited).post(INTEREST).expect(200);
  await request(limited).post(INTEREST).expect(429);
  assert.strictEqual((await request(limited).get(INTEREST).expect(200)).body.count, 2);
});

/* Limits and error shape */

test("the public scraper is rate limited by address", async () => {
  const limited = buildApp({ public: 2, user: 100 });
  const send = () => request(limited).post(`${ITEMS}/preview`).send({ url: `${storeUrl}/product` });
  await send().expect(200);
  await send().expect(200);
  const res = await send().expect(429);
  assert.match(res.body.error, /Too many/);
});

test("the logged-in scrape limit is per user", async () => {
  const limited = buildApp({ public: 100, user: 1 });
  const list = await newList(ALICE);
  const bobList = await newList(BOB);
  const post = (sub, id) => request(limited).post(ITEMS).set("Authorization", `Bearer ${sign(sub)}`).send({ url: `${storeUrl}/product`, categories: [id] });
  await post(ALICE, list._id).expect(200);
  await post(ALICE, list._id).expect(429);
  await post(BOB, bobList._id).expect(200);
});

test("bad requests get JSON errors, not crashes or stack traces", async () => {
  const badJson = await request(app).post(`${ITEMS}/preview`).set("content-type", "application/json").send("{oops").expect(400);
  assert.strictEqual(badJson.body.success, false);
  assert.strictEqual((await request(app).get("/api/v1/nope").expect(404)).body.success, false);
  await request(app).post(`${ITEMS}/preview`).send({}).expect(422);
  const big = await request(app).post(`${ITEMS}/preview`).send({ url: `http://x/${"a".repeat(30000)}` }).expect(400);
  assert.doesNotMatch(JSON.stringify(big.body), /node_modules|\.js:\d+/);
});
