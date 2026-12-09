const express = require("express");
const {
  previewItem,
  getItems,
  postItem,
  getItemCategories,
  deleteItem,
  autoUpdate,
  update,
  addCategoriesToExistingItem,
  removeCategoriesFromExistingItem,
} = require("../controllers/itemController");

module.exports = ({ requireUser, publicScrapeLimit, userScrapeLimit }) => {
  const router = express.Router();

  // Guest mode's only server call. It needs no login and never touches the database.
  router.post("/preview", publicScrapeLimit, previewItem);

  router.use(requireUser);
  router
    .route("/")
    .get(getItems)
    .post(userScrapeLimit, postItem)
    .patch(update)
    .delete(deleteItem);
  router.get("/getItemCategories/:id", getItemCategories);
  router.patch("/auto", userScrapeLimit, autoUpdate);
  router.patch("/addCategories", addCategoriesToExistingItem);
  router.patch("/removeCategories", removeCategoriesFromExistingItem);

  return router;
};
