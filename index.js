// Local development entry point. In production, Vercel uses api/index.js.
require("dotenv").config();
const createApp = require("./app");

const port = process.env.PORT || 7000;

createApp().listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});
