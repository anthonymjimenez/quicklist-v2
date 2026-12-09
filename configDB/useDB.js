const mongoose = require("mongoose");

let connecting = null;

// Safe to call on every request: serverless instances reuse one connection
// between requests, and a failed attempt is retried by the next request.
const connectDB = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!process.env.MONGO_URI) {
    return Promise.reject(new Error("MONGO_URI is not set"));
  }
  if (!connecting) {
    connecting = mongoose
      .connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 5,
      })
      .catch((error) => {
        connecting = null;
        throw error;
      });
  }
  return connecting;
};

module.exports = connectDB;
