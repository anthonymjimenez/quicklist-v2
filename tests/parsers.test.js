// The pages here are hand-written samples of each format, not saved store pages.
const test = require("node:test");
const assert = require("node:assert");
const dns = require("node:dns");
const http = require("node:http");
const {
  parsers: { extractProduct, parsePrice, scrapeProduct, ScrapeError },
} = require("../utils/parsers");

const URL_ = "https://shop.example.com/products/shoe";
const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
const page = (head, body = "") => `<html><head><title>Fallback</title>${head}</head><body>${body}</body></html>`;

test("parsePrice handles real-world formats", () => {
  const cases = [
    ["$19.99", 19.99], ["$1,299.00", 1299], ["US $45.00", 45], ["1.299,00 €", 1299],
    ["1,299", 1299], ["12,50 €", 12.5], ["19.990", 19.99], ["£1,234,567.89", 1234567.89],
    ["$10.00 - $20.00", 10], [1299, 1299], ["1299", 1299], ["CDN$ 15", 15],
    ["0.00", undefined], ["Free", undefined], ["", undefined], [undefined, undefined],
  ];
  for (const [input, expected] of cases) assert.strictEqual(parsePrice(input), expected, String(input));
});

test("JSON-LD: simple product", () => {
  const out = extractProduct(page(ld({ "@type": "Product", name: "Shoe", image: "https://cdn.example.com/a.jpg",
    offers: { "@type": "Offer", price: "89.00", availability: "https://schema.org/InStock" } })), URL_);
  assert.strictEqual(out.title, "Shoe");
  assert.strictEqual(out.price, 89);
  assert.strictEqual(out.image, "https://cdn.example.com/a.jpg");
  assert.strictEqual(out.availability, true);
  assert.strictEqual(out.url, URL_);
  assert.strictEqual(out.hostname, "shop.example.com");
});

test("JSON-LD: @graph, array type, image object, full-URL type", () => {
  const out = extractProduct(page(ld({ "@graph": [{ "@type": "WebPage" }, { "@type": ["Thing", "http://schema.org/Product"],
    name: "Graph", image: [{ url: "/img/g.jpg" }], offers: [{ price: 12.5 }] }] })), URL_);
  assert.strictEqual(out.price, 12.5);
  assert.strictEqual(out.image, "https://shop.example.com/img/g.jpg");
});

test("JSON-LD: AggregateOffer and priceSpecification", () => {
  assert.strictEqual(extractProduct(page(ld({ "@type": "Product", name: "A",
    offers: { "@type": "AggregateOffer", lowPrice: "30", highPrice: "50" } })), URL_).price, 30);
  assert.strictEqual(extractProduct(page(ld({ "@type": "Product", name: "B",
    offers: { "@type": "Offer", priceSpecification: [{ price: "41.50" }] } })), URL_).price, 41.5);
});

test("JSON-LD: picks the variant in the link, otherwise the first in stock", () => {
  const offers = [
    { price: "10", availability: "https://schema.org/OutOfStock", url: "/products/shoe?variant=1" },
    { price: "20", availability: "https://schema.org/InStock", url: "/products/shoe?variant=2" },
    { price: "30", availability: "https://schema.org/InStock", url: "/products/shoe?variant=3" },
  ];
  const html = page(ld({ "@type": "Product", name: "V", image: "/v.jpg", offers }));
  assert.strictEqual(extractProduct(html, `${URL_}?variant=3`).price, 30);
  assert.strictEqual(extractProduct(html, URL_).price, 20);
});

test("JSON-LD: ProductGroup variants supply the price", () => {
  const out = extractProduct(page(ld({ "@type": "ProductGroup", name: "Group", image: "/g.jpg",
    hasVariant: [{ "@type": "Product", name: "Group - S", offers: { price: "15" } }] })), URL_);
  assert.strictEqual(out.price, 15);
  assert.strictEqual(out.image, "https://shop.example.com/g.jpg");
});

test("listing pages don't pick up a product from an ItemList", () => {
  const html = page(ld({ "@type": "ItemList", itemListElement: [{ item: { "@type": "Product", name: "X", offers: { price: "1" } } }] }));
  assert.throws(() => extractProduct(html, URL_), ScrapeError);
});

test("malformed JSON-LD falls through to meta tags", () => {
  const out = extractProduct(page(`<script type="application/ld+json">{ broken </script>
    <meta property="og:title" content="Meta"><meta property="og:image" content="//cdn.example.com/m.jpg">
    <meta property="product:price:amount" content="1,050.00"><meta property="og:availability" content="oos">`), URL_);
  assert.strictEqual(out.title, "Meta");
  assert.strictEqual(out.price, 1050);
  assert.strictEqual(out.image, "https://cdn.example.com/m.jpg");
  assert.strictEqual(out.availability, false);
});

test("JSON-LD with raw line breaks inside strings still parses", () => {
  const html = page(`<script type="application/ld+json">{"@type":"Product","name":"Multi
    line","offers":{"price":"5"}}</script>`);
  assert.strictEqual(extractProduct(html, URL_).price, 5);
});

test("microdata", () => {
  const out = extractProduct(page("", `<div itemscope itemtype="https://schema.org/Product">
    <h1 itemprop="name">Micro</h1><img itemprop="image" src="/m.png">
    <div itemprop="offers" itemscope><span itemprop="price" content="77.10">$77.10</span>
    <link itemprop="availability" href="https://schema.org/InStock"></div></div>`), URL_);
  assert.strictEqual(out.title, "Micro");
  assert.strictEqual(out.price, 77.1);
  assert.strictEqual(out.image, "https://shop.example.com/m.png");
  assert.strictEqual(out.availability, true);
});

test("fields can come from different sources", () => {
  const out = extractProduct(page(`${ld({ "@type": "Product", name: "LD", offers: { price: "9" } })}
    <meta property="og:image" content="https://cdn.example.com/og.jpg">`), URL_);
  assert.strictEqual(out.price, 9);
  assert.strictEqual(out.image, "https://cdn.example.com/og.jpg");
});

test("Amazon selectors apply on any Amazon domain", () => {
  const html = page('<meta property="og:title" content="Amazon.com: Wrong">', `<span id="productTitle"> Widget </span>
    <div id="corePriceDisplay_desktop_feature_div"><span class="a-price"><span class="a-offscreen">$1,299.00</span></span></div>
    <img id="landingImage" data-a-dynamic-image='{"https://m.media-amazon.com/x.jpg":[1,1]}'>
    <div id="availability">In Stock</div>`);
  for (const host of ["www.amazon.com", "amazon.co.uk", "smile.amazon.com"]) {
    const out = extractProduct(html, `https://${host}/dp/B000`);
    assert.strictEqual(out.title, "Widget");
    assert.strictEqual(out.price, 1299);
    assert.strictEqual(out.image, "https://m.media-amazon.com/x.jpg");
    assert.strictEqual(out.availability, true);
  }
  assert.throws(() => extractProduct(html, "https://notamazon.com/dp/B000"), ScrapeError);
});

test("block pages and non-product pages fail with a clear message", () => {
  assert.throws(() => extractProduct("<title>Robot Check</title><form action='/errors/validateCaptcha'></form>", "https://www.amazon.com/dp/B0"), /blocked/);
  assert.throws(() => extractProduct('<title>Just a moment...</title><meta property="og:image" content="/logo.png">', URL_), /blocked/);
  assert.throws(() => extractProduct("<title>About us</title><p>Hello</p>", URL_), /No product details/);
});

test("a page with a price and no image still succeeds", () => {
  const out = extractProduct(page(ld({ "@type": "Product", name: "NoImg", offers: { price: "3" } })), URL_);
  assert.strictEqual(out.price, 3);
  assert.strictEqual(out.image, undefined);
});

test("scrapeProduct over HTTP: success, redirects and failures", async () => {
  const good = page(ld({ "@type": "Product", name: "Live", image: "/l.jpg", offers: { price: "25" } }));
  const server = http.createServer((req, res) => {
    if (req.url === "/ok") { res.setHeader("content-type", "text/html"); return res.end(good); }
    if (req.url === "/loop") { res.writeHead(302, { location: "/loop" }); return res.end(); }
    if (req.url === "/slow") return undefined;
    if (req.url === "/moved") { res.writeHead(302, { location: "/ok" }); return res.end(); }
    if (req.url === "/forbidden") { res.statusCode = 403; return res.end("no"); }
    if (req.url === "/missing") { res.statusCode = 404; return res.end("no"); }
    if (req.url === "/pdf") { res.setHeader("content-type", "application/pdf"); return res.end("x"); }
    res.statusCode = 500; res.end("x");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const local = { allowPrivate: true };
  try {
    assert.strictEqual((await scrapeProduct(`${base}/ok`, local)).price, 25);
    const moved = await scrapeProduct(`${base}/moved`, local);
    assert.strictEqual(moved.url, `${base}/ok`);
    assert.strictEqual(moved.image, `${base}/l.jpg`);
    await assert.rejects(scrapeProduct(`${base}/forbidden`, local), /blocked.*403/);
    await assert.rejects(scrapeProduct(`${base}/missing`, local), /doesn't exist/);
    await assert.rejects(scrapeProduct(`${base}/pdf`, local), /file/);
    await assert.rejects(scrapeProduct(`${base}/boom`, local), /status 500/);
    await assert.rejects(scrapeProduct(`${base}/loop`, local), /redirected too many/);
    await assert.rejects(scrapeProduct(`${base}/slow`, { ...local, timeoutMs: 100 }), /too long/);
    await assert.rejects(scrapeProduct("http://127.0.0.1:1/", local), /Couldn't connect/);
    await assert.rejects(scrapeProduct("ftp://example.com/x"), /http and https/);
    await assert.rejects(scrapeProduct("nonsense"), /valid link/);
    await assert.rejects(scrapeProduct(undefined), /valid link/);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

test("internal addresses are refused, however they're written", async () => {
  const blocked = [
    "http://127.0.0.1/", "http://127.1/", "http://2130706433/", "http://0x7f.0.0.1/", "http://0.0.0.0/",
    "http://localhost/", "http://10.0.0.5/", "http://172.16.0.1/", "http://192.168.1.1/",
    "http://169.254.169.254/latest/meta-data", "http://[::1]/", "http://[::ffff:127.0.0.1]/",
    "http://[fd00::1]/", "http://[fe80::1]/", "https://user:pass@example.com/", "http://example.com:27017/",
  ];
  for (const url of blocked) {
    await assert.rejects(scrapeProduct(url, { allowPrivate: false }), /can't be read/, url);
  }
});

test("a public-looking domain that resolves to an internal address is refused", async (t) => {
  t.mock.method(dns, "lookup", (hostname, options, callback) =>
    callback(null, [{ address: "10.0.0.5", family: 4 }])
  );
  await assert.rejects(scrapeProduct("http://shop.example.com/", { allowPrivate: false }), /can't be read/);
});

test("page data can't inject script URLs", () => {
  const out = extractProduct(page(ld({ "@type": "Product", name: "X", image: "javascript:alert(1)", offers: { price: "5" } })), URL_);
  assert.strictEqual(out.image, undefined);
});

test("oversized titles and descriptions are trimmed", () => {
  const out = extractProduct(page(ld({ "@type": "Product", name: "T".repeat(1000), description: "D".repeat(9000), offers: { price: "5" } })), URL_);
  assert.ok(out.title.length <= 300);
  assert.ok(out.description.length <= 2000);
});

test("error messages reach the user without an 'Error:' prefix", () => {
  assert.strictEqual(new ScrapeError("Nope").toString(), "Nope");
});
