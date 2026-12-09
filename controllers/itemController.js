const Item = require("../models/Item");
const Category = require("../models/Category");
const {
  parsers: { scrapeProduct },
} = require("../utils/parsers");
const { HttpError } = require("../utils/errors");
const { requireId, requireIds, pickFields } = require("../utils/validate");

const EDITABLE_FIELDS = ["title", "description", "price"];

const findOwnedItem = async (id, owner) => {
  const item = await Item.findOne({
    _id: requireId(id, "item id"),
    createdBy: owner,
  });
  if (!item) throw new HttpError(404, "Item not found.");
  return item;
};

const assertOwnedCategories = async (ids, owner) => {
  const owned = await Category.countDocuments({
    _id: { $in: ids },
    createdBy: owner,
  });
  if (owned !== ids.length) throw new HttpError(404, "List not found.");
};

exports.previewItem = async ({ body }, res) => {
  const results = await scrapeProduct(body && body.url);
  return res.status(200).json({ success: true, results });
};

exports.getItems = async ({ auth: { sub } }, res) => {
  const results = await Item.find({ createdBy: sub }).sort({ createdAt: -1 });
  return res.status(200).json({ success: true, results, count: results.length });
};

exports.getItemCategories = async ({ auth: { sub }, params: { id } }, res) => {
  const item = await findOwnedItem(id, sub);
  const results = await item.populate("categories");
  return res.status(200).json({ success: true, results });
};

exports.postItem = async ({ auth: { sub }, body: { url, categories } }, res) => {
  const categoryIds = requireIds(categories, "Choose at least one list.");
  // Checked before scraping so a bad request costs no outbound traffic.
  await assertOwnedCategories(categoryIds, sub);

  const scraped = await scrapeProduct(url);
  const item = await Item.create({
    ...scraped,
    categories: categoryIds,
    createdBy: sub,
  });

  try {
    await Category.updateMany(
      { _id: { $in: categoryIds }, createdBy: sub },
      { $addToSet: { items: item._id } }
    );
  } catch (error) {
    await Item.deleteOne({ _id: item._id });
    throw error;
  }

  return res.status(200).json({ success: true, results: item });
};

exports.update = async ({ auth: { sub }, body: { id, updates } }, res) => {
  const item = await findOwnedItem(id, sub);
  const changes = pickFields(updates, EDITABLE_FIELDS);
  // A cleared price field arrives as "", which means "no price" rather than 0.
  if (changes.price === "" || changes.price === null) changes.price = undefined;
  item.set(changes);
  await item.save();
  return res
    .status(200)
    .json({ success: true, message: "Update successful!", results: item });
};

exports.autoUpdate = async ({ auth: { sub }, body: { id } }, res) => {
  const item = await findOwnedItem(id, sub);
  const { price, availability } = await scrapeProduct(item.url);

  // Fields the page didn't provide keep their saved values.
  if (price !== undefined) item.price = price;
  if (availability !== undefined) item.availability = availability;
  await item.save();

  return res.status(200).json({
    success: true,
    update: true,
    message: "Update successful!",
    results: item,
  });
};

exports.addCategoriesToExistingItem = async (
  { auth: { sub }, body: { id, categories } },
  res
) => {
  const item = await findOwnedItem(id, sub);
  const categoryIds = requireIds(categories, "Choose at least one list.");
  await assertOwnedCategories(categoryIds, sub);

  item.categories.addToSet(...categoryIds);
  await item.save();
  await Category.updateMany(
    { _id: { $in: categoryIds }, createdBy: sub },
    { $addToSet: { items: item._id } }
  );

  return res.status(200).json({ success: true, results: item });
};

exports.removeCategoriesFromExistingItem = async (
  { auth: { sub }, body: { id, categories } },
  res
) => {
  const item = await findOwnedItem(id, sub);
  const categoryIds = requireIds(categories, "Choose at least one list.");

  item.categories.pull(...categoryIds);
  await item.save();
  await Category.updateMany(
    { _id: { $in: categoryIds }, createdBy: sub },
    { $pull: { items: item._id } }
  );

  return res.status(200).json({ success: true, results: item });
};

exports.deleteItem = async ({ auth: { sub }, query: { itemId } }, res) => {
  const item = await findOwnedItem(itemId, sub);
  await Category.updateMany(
    { createdBy: sub, items: item._id },
    { $pull: { items: item._id } }
  );
  await item.deleteOne();
  return res
    .status(200)
    .json({ success: true, message: "Item deleted", results: item });
};
