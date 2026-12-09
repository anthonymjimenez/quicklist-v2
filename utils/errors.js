const {
  parsers: { ScrapeError },
} = require("./parsers");

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const respond = (res, status, message) =>
  res.status(status).json({ success: false, error: message, status });

// The one place errors become responses. Anything unexpected is logged and
// replaced with a generic message, so internals never reach the browser.
// eslint-disable-next-line no-unused-vars
const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) return respond(res, error.status, error.message);
  if (error instanceof ScrapeError) return respond(res, 422, error.message);
  if (error.name === "UnauthorizedError") {
    return respond(res, 401, "Please log in to do that.");
  }
  if (error.name === "ValidationError") {
    const messages = Object.values(error.errors).map(({ message }) => message);
    return respond(res, 400, messages.join(" "));
  }
  if (error.name === "CastError") return respond(res, 400, "That value isn't valid.");
  if (error.type === "entity.parse.failed" || error.type === "entity.too.large") {
    return respond(res, 400, "That request couldn't be read.");
  }

  console.error(error);
  return respond(res, 500, "Something went wrong. Please try again.");
};

exports.HttpError = HttpError;
exports.errorHandler = errorHandler;
