const { HttpError } = require("./errors");

const OBJECT_ID = /^[a-f\d]{24}$/i;

// Requiring strings here also stops query objects like {"$ne": null} reaching MongoDB.
const requireId = (value, label = "id") => {
  if (typeof value !== "string" || !OBJECT_ID.test(value)) {
    throw new HttpError(400, `Invalid ${label}.`);
  }
  return value;
};

const requireIds = (values, emptyMessage) => {
  if (!Array.isArray(values) || values.length === 0) {
    throw new HttpError(400, emptyMessage);
  }
  return [...new Set(values.map((value) => requireId(value, "list id")))];
};

// Copies only the fields a user may edit, ignoring anything else in the request.
const pickFields = (updates, allowed) => {
  if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
    throw new HttpError(400, "No changes were provided.");
  }
  const picked = {};
  allowed.forEach((field) => {
    if (updates[field] !== undefined) picked[field] = updates[field];
  });
  return picked;
};

module.exports = { requireId, requireIds, pickFields };
