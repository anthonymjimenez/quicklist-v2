// Try the scraper on real links, with no database or server needed:
//   node utils/CHECKPARSER.JS <url> [<url> ...]
const {
  parsers: { scrapeProduct },
} = require("./parsers");

const urls = process.argv.slice(2);
if (!urls.length) {
  console.log("Usage: node utils/CHECKPARSER.JS <url> [<url> ...]");
  process.exit(1);
}

(async () => {
  let succeeded = 0;
  for (const url of urls) {
    console.log(`\n${url}`);
    try {
      const { title, price, image, availability } = await scrapeProduct(url);
      succeeded += 1;
      console.log(`  title: ${title || "MISSING"}`);
      console.log(`  price: ${price || "MISSING"}`);
      console.log(`  image: ${image || "MISSING"}`);
      console.log(`  stock: ${availability === undefined ? "unknown" : availability}`);
    } catch (error) {
      console.log(`  FAILED: ${error.toString()}`);
    }
  }
  console.log(`\n${succeeded} of ${urls.length} links returned product data.`);
})();
