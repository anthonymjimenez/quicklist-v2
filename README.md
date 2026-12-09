# Quicklist

Paste a product link from any store and Quicklist saves its price, photo and details into your shopping lists.

Stores can refuse automated requests, so some links won't work. When that happens, Quicklist says so and saves nothing.

## Two modes

- **Guest mode (default):** every feature, with no account. Lists are saved in the browser's localStorage until the browser's data is cleared or the visitor erases them.
- **Main mode (not built yet):** accounts and data that follows people across devices. For now it shows a notice and an "I want this" button that counts interest.

## How it fits together

| Piece | Tech | Where it runs |
|---|---|---|
| Client | React, Vite (`client/`) | Vercel static hosting |
| Guest data | `client/src/data/guest-store.js` | The visitor's browser |
| API and scraper | Express, cheerio (`app.js`, `utils/parsers.js`) | Vercel function (`api/index.js`) |
| Interest count | MongoDB (`models/Interest.js`) | MongoDB Atlas, optional |
| Main mode | `client/src/main-mode/`, plus the API's login-protected routes | Not active |

## Run it locally

You need Node 24 (`nvm use`).

```bash
npm install
```

```bash
npm --prefix client install
```

Then run these in two terminals, and open http://localhost:3000:

```bash
npm run dev
```

```bash
npm --prefix client run dev
```

No settings are needed. To show the interest count, copy `.env.example` to `.env` and set `MONGO_URI`.

## Test it

These need no accounts. The first server run downloads a temporary copy of MongoDB.

```bash
npm test
```

```bash
npm --prefix client test
```

Try the scraper on real links:

```bash
node utils/CHECKPARSER.JS "https://example.com/some-product"
```

## Deploy it (free)

1. Put this project in a GitHub repository, and import it into Vercel with no build setting changes. `vercel.json` covers them.
2. Deploy. Guest mode needs no environment variables.
3. Paste a product link on the home page, create a list, save an item and refresh the page.
4. Retry your usual store links. Stores can treat hosting companies differently from home internet, so some may be blocked once deployed.

### Show the interest count

The count is shared between visitors, so it has to live on a server. Without a database, the button shows an error and no number appears.

1. Create a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster and a database user with a long generated password.
2. Under **Network Access**, allow `0.0.0.0/0`. Vercel has no fixed IP addresses, so the password is what protects the database.
3. In Vercel, set `MONGO_URI` to `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/quicklist` and redeploy.

### Turn on Main mode later

Follow [the Main mode notes](client/src/main-mode/README.md). The login-protected API routes are finished and tested. They stay locked until these are set:

| Name | Value |
|---|---|
| `MONGO_URI` | Atlas connection string |
| `AUTH0_DOMAIN` | Auth0 domain |
| `AUTH0_AUDIENCE` | API identifier |
| `VITE_AUTH0_DOMAIN` | Auth0 domain |
| `VITE_AUTH0_CLIENT_ID` | Application client ID |
| `VITE_AUTH0_AUDIENCE` | API identifier |

In Auth0, the API needs **Allow Offline Access**, and the application needs **Refresh Token Rotation** and your site in its allowed callback, logout and web origin URLs.

## Limits worth knowing

- **Guest data** belongs to one browser on one device. It can't be recovered once cleared.
- **The interest count** allows one click per browser, but someone can clear their browser data and click again. It's a rough signal, not an exact count.
- **Vercel Hobby** is for personal, non-commercial use.
- **Rate limits** are counted per server instance, so they limit bursts rather than set an exact cap.
- **Atlas free clusters** can be disabled when idle.
