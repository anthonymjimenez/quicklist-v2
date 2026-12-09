const express = require("express");
const { rateLimit } = require("express-rate-limit");
const connectDB = require("./configDB/useDB");
const { createCheckJwt } = require("./utils/checkJwt");
const { errorHandler, HttpError } = require("./utils/errors");

const tooManyRequests = (error) => ({ success: false, error, status: 429 });
const tooManyLinks = tooManyRequests(
  "Too many links in a short time. Please wait a minute and try again."
);

const createApp = ({
  checkJwt = createCheckJwt(),
  scrapesPerMinute = {},
  interestVotesPerMinute = 5,
} = {}) => {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1); // one proxy in front: Vercel, or Vite in development
  app.use(express.json({ limit: "20kb" }));

  // Serverless instances each count separately, so these limit bursts rather
  // than set an exact global cap.
  const limiterDefaults = {
    windowMs: 60 * 1000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  };
  const publicScrapeLimit = rateLimit({
    ...limiterDefaults,
    limit: scrapesPerMinute.public || 20,
    message: tooManyLinks,
  });
  const userScrapeLimit = rateLimit({
    ...limiterDefaults,
    limit: scrapesPerMinute.user || 30,
    message: tooManyLinks,
    keyGenerator: (req) => req.auth.sub,
  });

  const interestLimit = rateLimit({
    ...limiterDefaults,
    limit: interestVotesPerMinute,
    message: tooManyRequests("Please wait a minute and try again."),
  });

  const ensureDatabase = async (req, res, next) => {
    try {
      await connectDB();
    } catch (error) {
      console.error(error);
      return next(new HttpError(503, "The database is unavailable. Please try again."));
    }
    return next();
  };
  const requireUser = [checkJwt, ensureDatabase];

  app.use(
    "/api/v1/items",
    require("./routes/item")({ requireUser, publicScrapeLimit, userScrapeLimit })
  );
  app.use("/api/v1/categories", require("./routes/category")({ requireUser }));
  app.use(
    "/api/v1/interest",
    require("./routes/interest")({ ensureDatabase, interestLimit })
  );

  app.use("/api", (req, res, next) => next(new HttpError(404, "Not found.")));
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
