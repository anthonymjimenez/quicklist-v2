const express = require("express");
const {
  getMainModeInterest,
  addMainModeInterest,
} = require("../controllers/interestController");

module.exports = ({ ensureDatabase, interestLimit }) => {
  const router = express.Router();

  router.use(ensureDatabase);
  router
    .route("/main-mode")
    .get(getMainModeInterest)
    .post(interestLimit, addMainModeInterest);

  return router;
};
