const dns = require("dns");
const http = require("http");
const https = require("https");
const net = require("net");
const cheerio = require("cheerio");
const ipaddr = require("ipaddr.js");
const fetch = require("node-fetch");

const TIMEOUT_MS = 10000; // covers the whole scrape, including redirects
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const MAX_TITLE_LENGTH = 300;
const MAX_DESCRIPTION_LENGTH = 2000;

const REQUEST_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

const BLOCK_TITLE =
  /^\s*(robot check|access denied|just a moment|attention required|pardon our interruption|security check|are you (a )?(human|robot)|verify you are (a )?human)/i;
const BLOCK_MARKERS = /validateCaptcha|cf-browser-verification|px-captcha/i;

// toString returns only the message because errorStatus sends error.toString() to the user.
class ScrapeError extends Error {
  toString() {
    return this.message;
  }
}

/* ---------- value clean-up ---------- */

const toArray = (value) =>
  value === undefined || value === null
    ? []
    : Array.isArray(value)
    ? value
    : [value];

const cleanText = (value) => {
  if (typeof value !== "string") return undefined;
  const text = cheerio
    .load(`<div>${value}</div>`)("div")
    .text()
    .replace(/\s+/g, " ")
    .trim();
  return text || undefined;
};

const absoluteUrl = (value, baseUrl) => {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const url = new URL(value.trim(), baseUrl);
    // Page data ends up in links and images, so javascript: and data: URLs stay out.
    return ["http:", "https:"].includes(url.protocol) ? url.href : undefined;
  } catch (error) {
    return undefined;
  }
};

const truncate = (text, length) =>
  text && text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text;

// Handles "$1,299.00", "US $45.00", "1.299,00 €", "1,299", 1299 and "19.990".
const parsePrice = (value) => {
  if (typeof value === "number") return value > 0 ? value : undefined;
  if (typeof value !== "string") return undefined;

  const compact = value.replace(/[\s ]/g, "");
  // A bare dotted number is machine-formatted, so the dot is always a decimal.
  if (/^\d+(\.\d+)?$/.test(compact)) {
    return Number(compact) > 0 ? Number(compact) : undefined;
  }

  const match = compact.match(/\d[\d.,]*/);
  if (!match) return undefined;
  let number = match[0].replace(/[.,]+$/, "");

  const lastDot = number.lastIndexOf(".");
  const lastComma = number.lastIndexOf(",");
  if (lastDot !== -1 && lastComma !== -1) {
    // Whichever separator comes last is the decimal point.
    number =
      lastDot > lastComma
        ? number.replace(/,/g, "")
        : number.replace(/\./g, "").replace(",", ".");
  } else if (lastDot !== -1 || lastComma !== -1) {
    const separator = lastDot !== -1 ? "." : ",";
    const parts = number.split(separator);
    const isDecimal = parts.length === 2 && parts[1].length !== 3;
    number = isDecimal ? parts.join(".") : parts.join("");
  }

  const price = parseFloat(number);
  return price > 0 ? price : undefined;
};

const parseAvailability = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value !== "string") return undefined;
  const text = value.toLowerCase();
  if (/out.?of.?stock|outofstock|\boos\b|sold.?out|discontinued|unavailable/.test(text)) {
    return false;
  }
  if (/in.?stock|instock|limitedavailability|onlineonly|instoreonly|preorder|presale/.test(text)) {
    return true;
  }
  return undefined;
};

/* ---------- JSON-LD ---------- */

const parseJsonLd = ($) => {
  const blocks = [];
  $('script[type="application/ld+json"]').each((_, element) => {
    const raw = ($(element).html() || "")
      .replace(/^\s*(<!--|\/\/\s*<!\[CDATA\[)/, "")
      .replace(/(-->|\/\/\s*\]\]>)\s*$/, "")
      // Stores often leave literal line breaks inside strings, which JSON forbids.
      .replace(/[\u0000-\u001f]+/g, " ");
    try {
      blocks.push(JSON.parse(raw));
    } catch (error) {
      // One malformed block shouldn't stop the other sources being tried.
    }
  });
  return blocks;
};

const isProductNode = (node) =>
  toArray(node["@type"]).some(
    (type) =>
      typeof type === "string" &&
      /(^|[/:#])(Product|ProductGroup|IndividualProduct|ProductModel)$/.test(type)
  );

// Follows only the keys that describe this page, so related products and
// listing pages (itemListElement) are never mistaken for the product itself.
const findProducts = (node, found = []) => {
  if (Array.isArray(node)) {
    node.forEach((child) => findProducts(child, found));
  } else if (node && typeof node === "object") {
    if (isProductNode(node)) found.push(node);
    findProducts(node["@graph"], found);
    findProducts(node.mainEntity, found);
    findProducts(node.hasVariant, found);
  }
  return found;
};

const offerPrice = (offer) => {
  const candidates = [
    offer.price,
    offer.lowPrice,
    offer.highPrice,
    ...toArray(offer.priceSpecification).map((spec) => spec && spec.price),
  ];
  for (const candidate of candidates) {
    const price = parsePrice(candidate);
    if (price) return price;
  }
  return undefined;
};

const flattenOffers = (offers) =>
  toArray(offers).reduce((all, offer) => {
    if (!offer || typeof offer !== "object") return all;
    return all.concat(offer, flattenOffers(offer.offers));
  }, []);

// Picks the offer for the variant in the link, then the first in stock, then any.
const pickOffer = (offers, pageUrl) => {
  const priced = flattenOffers(offers).filter(offerPrice);
  const { search } = new URL(pageUrl);
  const sameVariant =
    search &&
    priced.find((offer) => {
      const offerUrl = absoluteUrl(offer.url, pageUrl);
      return offerUrl && new URL(offerUrl).search === search;
    });
  return (
    sameVariant ||
    priced.find((offer) => parseAvailability(offer.availability) === true) ||
    priced[0]
  );
};

const jsonLdImage = (image, pageUrl) => {
  for (const candidate of toArray(image)) {
    const value =
      typeof candidate === "string"
        ? candidate
        : candidate && (candidate.url || candidate.contentUrl);
    const url = absoluteUrl(value, pageUrl);
    if (url) return url;
  }
  return undefined;
};

const fromJsonLd = ($, pageUrl) => {
  const products = findProducts(parseJsonLd($));
  if (!products.length) return {};

  const withOffer = products
    .map((product) => ({ product, offer: pickOffer(product.offers, pageUrl) }))
    .filter(({ offer }) => offer);
  const { product, offer } = withOffer[0] || { product: products[0] };

  return {
    title: cleanText(product.name),
    price: offer && offerPrice(offer),
    image:
      jsonLdImage(product.image, pageUrl) ||
      products.map((p) => jsonLdImage(p.image, pageUrl)).find(Boolean),
    description: cleanText(product.description),
    availability: offer ? parseAvailability(offer.availability) : undefined,
  };
};

/* ---------- meta tags and microdata ---------- */

const meta = ($, ...names) => {
  for (const name of names) {
    const content = $(`meta[property="${name}"], meta[name="${name}"]`)
      .first()
      .attr("content");
    if (content && content.trim()) return content.trim();
  }
  return undefined;
};

const fromMetaTags = ($, pageUrl) => ({
  title: cleanText(meta($, "og:title", "twitter:title")),
  price: parsePrice(
    meta(
      $,
      "product:sale_price:amount",
      "og:price:amount",
      "product:price:amount",
      "og:price:standard_amount"
    )
  ),
  image: absoluteUrl(
    meta($, "og:image:secure_url", "og:image", "twitter:image", "twitter:image:src") ||
      $('link[rel="image_src"]').attr("href"),
    pageUrl
  ),
  description: cleanText(meta($, "og:description", "description", "twitter:description")),
  availability: parseAvailability(meta($, "og:availability", "product:availability")),
});

const fromMicrodata = ($, pageUrl) => {
  const scope = $('[itemtype*="schema.org/Product"]').first();
  if (!scope.length) return {};
  const prop = (name) => scope.find(`[itemprop="${name}"]`).first();
  const valueOf = (element) =>
    element.attr("content") || element.attr("href") || element.text();
  const image = prop("image");

  return {
    title: cleanText(prop("name").attr("content") || prop("name").text()),
    price: parsePrice(prop("price").attr("content") || prop("price").text()),
    image: absoluteUrl(
      image.attr("content") || image.attr("src") || image.attr("href"),
      pageUrl
    ),
    description: cleanText(prop("description").attr("content") || prop("description").text()),
    availability: parseAvailability(valueOf(prop("availability"))),
  };
};

/* ---------- site-specific rules, for sites that publish no structured price ---------- */

const AMAZON_PRICE_SELECTORS = [
  "#corePriceDisplay_desktop_feature_div .a-price .a-offscreen",
  "#corePrice_feature_div .a-price .a-offscreen",
  "#corePrice_desktop .a-price .a-offscreen",
  "#apex_desktop .a-price .a-offscreen",
  "#tp_price_block_total_price_ww .a-offscreen",
  "#priceblock_dealprice",
  "#priceblock_ourprice",
  "#kindle-price",
  "#price",
];

const fromAmazon = ($, pageUrl) => {
  if (!/(^|\.)amazon\.[a-z.]+$/i.test(new URL(pageUrl).hostname)) return {};

  const priceText = AMAZON_PRICE_SELECTORS.map((selector) =>
    $(selector).first().text()
  ).find((text) => parsePrice(text));

  const landingImage = $("#landingImage");
  let dynamicImage;
  try {
    dynamicImage = Object.keys(JSON.parse(landingImage.attr("data-a-dynamic-image")))[0];
  } catch (error) {
    dynamicImage = undefined;
  }

  const bullets = $("#feature-bullets li")
    .map((_, element) => $(element).text().trim())
    .get()
    .filter(Boolean)
    .slice(0, 2)
    .join(" ");

  return {
    title: cleanText($("#productTitle").text()),
    price: parsePrice(priceText),
    image: absoluteUrl(
      landingImage.attr("data-old-hires") || dynamicImage || landingImage.attr("src"),
      pageUrl
    ),
    description: cleanText(bullets),
    availability: parseAvailability($("#availability").text()),
  };
};

/* ---------- combining sources ---------- */

const SOURCES = [fromAmazon, fromJsonLd, fromMetaTags, fromMicrodata];
const FIELDS = ["title", "price", "image", "description", "availability"];

const isBlockPage = ($, html) =>
  BLOCK_TITLE.test($("title").first().text()) || BLOCK_MARKERS.test(html);

const findLogo = ($, pageUrl) =>
  absoluteUrl(
    $('link[rel="apple-touch-icon"]').attr("href") ||
      $('link[rel="icon"], link[rel="shortcut icon"]').attr("href") ||
      "/favicon.ico",
    pageUrl
  );

// Each field comes from the most reliable source that has it. Pure function
// (no network), so it can be tested against saved pages.
const extractProduct = (html, pageUrl) => {
  const $ = cheerio.load(html);
  const results = SOURCES.map((source) => source($, pageUrl));
  const product = {};
  FIELDS.forEach((field) => {
    const hit = results.find(
      (result) => result[field] !== undefined && result[field] !== null
    );
    if (hit) product[field] = hit[field];
  });

  const { hostname } = new URL(pageUrl);
  if (!product.price && !product.image) {
    throw new ScrapeError(
      isBlockPage($, html)
        ? `${hostname} blocked the request, so the item couldn't be read.`
        : `No product details were found at this link. Make sure it goes to a single product page on ${hostname}.`
    );
  }
  if (!product.price && isBlockPage($, html)) {
    throw new ScrapeError(`${hostname} blocked the request, so the item couldn't be read.`);
  }

  return {
    ...product,
    title: truncate(
      product.title || cleanText($("title").first().text()),
      MAX_TITLE_LENGTH
    ),
    description: truncate(product.description, MAX_DESCRIPTION_LENGTH),
    url: pageUrl,
    hostname: hostname.replace(/^www\./, ""),
    logo: findLogo($, pageUrl),
  };
};

/* ---------- fetching ---------- */

// Local development only; never active on Vercel or with NODE_ENV=production.
const privateTargetsAllowedByEnv = () =>
  process.env.SCRAPER_ALLOW_PRIVATE === "true" &&
  process.env.NODE_ENV !== "production" &&
  !process.env.VERCEL;

const BLOCKED_ADDRESS = "That address can't be read.";

const isPublicAddress = (address) => {
  let parsed = ipaddr.parse(address);
  if (parsed.kind() === "ipv6" && parsed.isIPv4MappedAddress()) {
    parsed = parsed.toIPv4Address();
  }
  return parsed.range() === "unicast";
};

// Runs at connection time, so the address that gets checked is the address that
// gets used. A domain can't pass a check and then re-point at an internal server.
const publicOnlyLookup = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error);
    if (!addresses.length || !addresses.every(({ address }) => isPublicAddress(address))) {
      const blocked = new Error(BLOCKED_ADDRESS);
      blocked.code = "EBLOCKEDADDRESS";
      return callback(blocked);
    }
    return options.all
      ? callback(null, addresses)
      : callback(null, addresses[0].address, addresses[0].family);
  });
};

const publicHttpAgent = new http.Agent({ lookup: publicOnlyLookup });
const publicHttpsAgent = new https.Agent({ lookup: publicOnlyLookup });

const parseTarget = (value, allowPrivate) => {
  let target;
  try {
    target = new URL(value);
  } catch (error) {
    throw new ScrapeError("That isn't a valid link.");
  }
  if (!["http:", "https:"].includes(target.protocol)) {
    throw new ScrapeError("Only http and https links are supported.");
  }
  if (target.username || target.password) throw new ScrapeError(BLOCKED_ADDRESS);

  if (!allowPrivate) {
    if (target.port && !["80", "443"].includes(target.port)) {
      throw new ScrapeError(BLOCKED_ADDRESS);
    }
    // IP addresses in a URL skip the DNS lookup, so they're checked here.
    const host = target.hostname.replace(/^\[|\]$/g, "");
    if (net.isIP(host) && !isPublicAddress(host)) {
      throw new ScrapeError(BLOCKED_ADDRESS);
    }
  }
  return target;
};

const statusError = (status, hostname) => {
  if ([401, 403, 429, 503].includes(status)) {
    return new ScrapeError(
      `${hostname} blocked the request (status ${status}), so the item couldn't be read.`
    );
  }
  if (status === 404 || status === 410) {
    return new ScrapeError("That product page doesn't exist. Check the link and try again.");
  }
  return new ScrapeError(`${hostname} returned an error (status ${status}).`);
};

const fetchPage = async (url, { allowPrivate, signal }) => {
  let target = parseTarget(url, allowPrivate);

  // Redirects are followed by hand so every hop gets the same address checks.
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const response = await fetch(target.href, {
      headers: REQUEST_HEADERS,
      redirect: "manual",
      size: MAX_BYTES,
      signal,
      agent: allowPrivate
        ? undefined
        : ({ protocol }) => (protocol === "http:" ? publicHttpAgent : publicHttpsAgent),
    });

    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      target = parseTarget(new URL(location, target).href, allowPrivate);
      continue;
    }

    if (!response.ok) throw statusError(response.status, target.hostname);
    const type = response.headers.get("content-type") || "";
    if (type && !/html|xml/i.test(type)) {
      throw new ScrapeError("That link goes to a file, not a product page.");
    }
    return { html: await response.text(), finalUrl: target.href };
  }
  throw new ScrapeError("That link redirected too many times.");
};

// Rejects with a ScrapeError rather than returning nothing, so a failed scrape
// can never be saved as an empty item.
const scrapeProduct = async (
  url,
  { allowPrivate = privateTargetsAllowedByEnv(), timeoutMs = TIMEOUT_MS } = {}
) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const { html, finalUrl } = await fetchPage(url, {
      allowPrivate,
      signal: controller.signal,
    });
    return extractProduct(html, finalUrl);
  } catch (error) {
    if (error instanceof ScrapeError) throw error;
    if (error.name === "AbortError") {
      throw new ScrapeError("The site took too long to respond.");
    }
    if (error.code === "EBLOCKEDADDRESS") throw new ScrapeError(BLOCKED_ADDRESS);
    if (error.type === "max-size") throw new ScrapeError("That page is too large to read.");
    throw new ScrapeError("Couldn't connect to that site. Check the link and try again.");
  } finally {
    clearTimeout(timer);
  }
};

exports.parsers = { scrapeProduct, extractProduct, parsePrice, ScrapeError };
