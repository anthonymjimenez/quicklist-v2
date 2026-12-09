import { scrapeProduct } from "./api";
import { UserFacingError } from "../utils/errors";
import { loadJson, saveJson } from "../utils/browser-storage";

// Keeps lists and items in this browser's localStorage, returning the same
// shapes as the server so the rest of the app doesn't need to know the difference.
const STORAGE_KEY = "quicklist:guest-data";

const EDITABLE_ITEM_FIELDS = ["title", "description", "price"];

const emptyData = () => ({ items: [], categories: [] });

const readData = () => {
  const data = loadJson(STORAGE_KEY);
  return Array.isArray(data?.items) && Array.isArray(data?.categories)
    ? data
    : emptyData();
};

const newRecord = (fields) => ({
  ...fields,
  _id: crypto.randomUUID(),
  createdAt: new Date().toISOString(),
});

const findItem = (data, id) => {
  const item = data.items.find(({ _id }) => _id === id);
  if (!item) throw new UserFacingError("Item not found.");
  return item;
};

const findCategory = (data, id) => {
  const category = data.categories.find(({ _id }) => _id === id);
  if (!category) throw new UserFacingError("List not found.");
  return category;
};

const requireCategories = (data, ids) => {
  if (!ids?.length) throw new UserFacingError("Choose at least one list.");
  ids.forEach((id) => findCategory(data, id));
  return [...new Set(ids)];
};

const cleanTitle = (title) => {
  const trimmed = (title ?? "").trim();
  if (!trimmed) throw new UserFacingError("List names are required");
  if (trimmed.length < 2) {
    throw new UserFacingError("List names need at least 2 characters");
  }
  if (trimmed.length > 100) {
    throw new UserFacingError("List names can have at most 100 characters");
  }
  return trimmed;
};

// A cleared price field means "no price", which is different from a price of 0.
const cleanPrice = (price) => {
  if (price === "" || price === null) return undefined;
  const number = Number(price);
  if (!Number.isFinite(number) || number < 0) {
    throw new UserFacingError("Enter a price of 0 or more.");
  }
  return number;
};

const pickEditableFields = (updates) => {
  const changes = {};
  EDITABLE_ITEM_FIELDS.forEach((field) => {
    if (updates[field] !== undefined) changes[field] = updates[field];
  });
  if ("price" in changes) changes.price = cleanPrice(changes.price);
  return changes;
};

const linkItem = (data, itemId, categoryIds) => {
  data.categories
    .filter(({ _id, items }) => categoryIds.includes(_id) && !items.includes(itemId))
    .forEach(({ items }) => items.push(itemId));
};

const unlinkItem = (data, itemId, categoryIds) => {
  data.categories
    .filter(({ _id }) => categoryIds.includes(_id))
    .forEach((category) => {
      category.items = category.items.filter((id) => id !== itemId);
    });
};

const newestFirst = (records) =>
  [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const getItems = async () => newestFirst(readData().items);

// Each list's items are in the order they were added, as the server returns them.
export const getCategories = async () => {
  const data = readData();
  return newestFirst(data.categories).map((category) => ({
    ...category,
    items: category.items.map((id) => findItem(data, id)),
  }));
};

export const addItem = async ({ url, categories }) => {
  requireCategories(readData(), categories);
  const scraped = await scrapeProduct(url);

  // Read again: another tab may have saved something during the scrape.
  const data = readData();
  const categoryIds = requireCategories(data, categories);
  const item = newRecord({ ...scraped, categories: categoryIds });
  data.items.push(item);
  linkItem(data, item._id, categoryIds);
  saveJson(STORAGE_KEY, data);
  return item;
};

export const updateItem = async (id, updates) => {
  const data = readData();
  const item = findItem(data, id);
  Object.assign(item, pickEditableFields(updates));
  saveJson(STORAGE_KEY, data);
  return item;
};

// Fields the page doesn't provide keep their saved values.
export const refreshItem = async (id) => {
  const { url } = findItem(readData(), id);
  const { price, availability } = await scrapeProduct(url);

  const data = readData();
  const item = findItem(data, id);
  if (price !== undefined) item.price = price;
  if (availability !== undefined) item.availability = availability;
  saveJson(STORAGE_KEY, data);
  return item;
};

export const deleteItem = async (id) => {
  const data = readData();
  const item = findItem(data, id);
  data.items = data.items.filter(({ _id }) => _id !== id);
  unlinkItem(data, id, item.categories);
  saveJson(STORAGE_KEY, data);
  return item;
};

export const addItemToCategories = async ({ id, categories }) => {
  const data = readData();
  const item = findItem(data, id);
  const categoryIds = requireCategories(data, categories);
  item.categories = [...new Set([...item.categories, ...categoryIds])];
  linkItem(data, id, categoryIds);
  saveJson(STORAGE_KEY, data);
  return item;
};

export const removeItemFromCategories = async ({ id, categories }) => {
  const data = readData();
  const item = findItem(data, id);
  if (!categories?.length) throw new UserFacingError("Choose at least one list.");
  item.categories = item.categories.filter((categoryId) => !categories.includes(categoryId));
  unlinkItem(data, id, categories);
  saveJson(STORAGE_KEY, data);
  return item;
};

export const addCategory = async ({ title }) => {
  const data = readData();
  const category = newRecord({ title: cleanTitle(title), items: [] });
  data.categories.push(category);
  saveJson(STORAGE_KEY, data);
  return category;
};

export const updateCategory = async (id, { title }) => {
  const data = readData();
  const category = findCategory(data, id);
  category.title = cleanTitle(title);
  saveJson(STORAGE_KEY, data);
  return category;
};

// The list's items stay saved, matching the server. They remain reachable by link only.
export const deleteCategory = async (id) => {
  const data = readData();
  const category = findCategory(data, id);
  data.categories = data.categories.filter(({ _id }) => _id !== id);
  data.items.forEach((item) => {
    item.categories = item.categories.filter((categoryId) => categoryId !== id);
  });
  saveJson(STORAGE_KEY, data);
  return category;
};

export const clearAllData = async () => {
  saveJson(STORAGE_KEY, emptyData());
};
