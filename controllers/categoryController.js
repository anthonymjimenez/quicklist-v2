const Category = require("../models/Category");
const Item = require("../models/Item");
const { HttpError } = require("../utils/errors");
const { requireId, pickFields } = require("../utils/validate");

const findOwnedCategory = async (id, owner) => {
  const category = await Category.findOne({
    _id: requireId(id, "list id"),
    createdBy: owner,
  });
  if (!category) throw new HttpError(404, "List not found.");
  return category;
};

exports.getCategoryItems = async ({ auth: { sub } }, res) => {
  const results = await Category.find({ createdBy: sub })
    .sort({ createdAt: -1 })
    .populate("items");
  return res.status(200).json({ success: true, results, count: results.length });
};

exports.postCategory = async ({ auth: { sub }, body: { title } }, res) => {
  const results = await Category.create({ title, createdBy: sub });
  return res.status(200).json({ success: true, results });
};

exports.updateCategory = async ({ auth: { sub }, body: { id, updates } }, res) => {
  const category = await findOwnedCategory(id, sub);
  category.set(pickFields(updates, ["title"]));
  await category.save();
  return res
    .status(200)
    .json({ success: true, message: "Update successful!", results: category });
};

exports.deleteCategory = async ({ auth: { sub }, query: { categoryId } }, res) => {
  const category = await findOwnedCategory(categoryId, sub);
  await Item.updateMany(
    { createdBy: sub, categories: category._id },
    { $pull: { categories: category._id } }
  );
  await category.deleteOne();
  return res.status(200).json({ success: true, results: category });
};
