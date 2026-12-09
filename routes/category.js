const express = require("express");
const {
  getCategoryItems,
  postCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");

module.exports = ({ requireUser }) => {
  const router = express.Router();

  router.use(requireUser);
  router
    .route("/")
    .get(getCategoryItems)
    .post(postCategory)
    .patch(updateCategory)
    .delete(deleteCategory);

  return router;
};
