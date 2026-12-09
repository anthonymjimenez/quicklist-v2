import { beforeEach, describe, expect, it, vi } from "vitest";
import * as store from "./guest-store";
import { scrapeProduct } from "./api";
import { UserFacingError } from "../utils/errors";

vi.mock("./api", () => ({ scrapeProduct: vi.fn() }));

const SCRAPED = { title: "Shoe", price: 50, url: "https://shop.test/shoe", availability: true };

const fakeStorage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
};

const newList = (title = "Wishlist") => store.addCategory({ title });

beforeEach(() => {
  vi.stubGlobal("localStorage", fakeStorage());
  scrapeProduct.mockReset();
  scrapeProduct.mockResolvedValue(SCRAPED);
});

describe("saving", () => {
  it("starts empty and keeps data between reads", async () => {
    expect(await store.getItems()).toEqual([]);
    const list = await newList();
    await store.addItem({ url: SCRAPED.url, categories: [list._id] });
    const [saved] = await store.getCategories();
    expect(saved.items.map((item) => item.title)).toEqual(["Shoe"]);
    expect(saved.items[0].categories).toEqual([list._id]);
  });

  it("treats damaged or wrongly shaped storage as empty", async () => {
    for (const value of ["{not json", "null", '{"items":"nope"}']) {
      localStorage.setItem("quicklist:guest-data", value);
      expect(await store.getItems()).toEqual([]);
      expect(await store.getCategories()).toEqual([]);
    }
  });

  it("explains when the browser refuses to save", async () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    });
    await expect(newList()).rejects.toThrow(/storage is full/);
  });

  it("clears everything", async () => {
    const list = await newList();
    await store.addItem({ url: SCRAPED.url, categories: [list._id] });
    await store.clearAllData();
    expect(await store.getItems()).toEqual([]);
    expect(await store.getCategories()).toEqual([]);
  });
});

describe("adding items", () => {
  it("needs an existing list before spending a scrape", async () => {
    await expect(store.addItem({ url: SCRAPED.url, categories: [] })).rejects.toThrow(UserFacingError);
    await expect(store.addItem({ url: SCRAPED.url, categories: ["missing"] })).rejects.toThrow("List not found.");
    expect(scrapeProduct).not.toHaveBeenCalled();
  });

  it("saves nothing when the scrape fails", async () => {
    const list = await newList();
    scrapeProduct.mockRejectedValue(new Error("blocked"));
    await expect(store.addItem({ url: SCRAPED.url, categories: [list._id] })).rejects.toThrow("blocked");
    expect(await store.getItems()).toEqual([]);
  });

  it("links an item once, even if a list is repeated", async () => {
    const list = await newList();
    const item = await store.addItem({ url: SCRAPED.url, categories: [list._id, list._id] });
    expect(item.categories).toEqual([list._id]);
    expect((await store.getCategories())[0].items).toHaveLength(1);
  });

  it("keeps work saved by another tab during a scrape", async () => {
    const list = await newList();
    scrapeProduct.mockImplementation(async () => {
      await store.addCategory({ title: "From other tab" });
      return SCRAPED;
    });
    await store.addItem({ url: SCRAPED.url, categories: [list._id] });
    expect((await store.getCategories()).map(({ title }) => title)).toContain("From other tab");
  });
});

describe("editing items", () => {
  const savedItem = async () => {
    const list = await newList();
    return store.addItem({ url: SCRAPED.url, categories: [list._id] });
  };

  it("changes only editable fields", async () => {
    const item = await savedItem();
    const updated = await store.updateItem(item._id, { title: "New", url: "https://evil.test", categories: [] });
    expect(updated.title).toBe("New");
    expect(updated.url).toBe(SCRAPED.url);
    expect(updated.categories).toEqual(item.categories);
  });

  it("validates prices, and clearing removes the price", async () => {
    const item = await savedItem();
    await expect(store.updateItem(item._id, { price: "abc" })).rejects.toThrow(/price/);
    await expect(store.updateItem(item._id, { price: -5 })).rejects.toThrow(/price/);
    expect((await store.updateItem(item._id, { price: "19.99" })).price).toBe(19.99);
    expect((await store.updateItem(item._id, { price: 0 })).price).toBe(0);
    expect((await store.updateItem(item._id, { price: "" })).price).toBeUndefined();
  });

  it("refreshes from the page and keeps values the page lacks", async () => {
    const item = await savedItem();
    scrapeProduct.mockResolvedValue({ ...SCRAPED, price: 42 });
    expect((await store.refreshItem(item._id)).price).toBe(42);
    scrapeProduct.mockResolvedValue({ title: "Shoe", url: SCRAPED.url });
    const kept = await store.refreshItem(item._id);
    expect(kept.price).toBe(42);
    expect(kept.availability).toBe(true);
  });

  it("leaves the item alone when a refresh fails", async () => {
    const item = await savedItem();
    scrapeProduct.mockRejectedValue(new Error("blocked"));
    await expect(store.refreshItem(item._id)).rejects.toThrow("blocked");
    expect((await store.getItems())[0].price).toBe(50);
  });
});

describe("lists", () => {
  it("validates names", async () => {
    await expect(store.addCategory({ title: " x " })).rejects.toThrow(/at least 2/);
    await expect(store.addCategory({})).rejects.toThrow(/required/);
    await expect(store.addCategory({ title: "x".repeat(101) })).rejects.toThrow(/at most 100/);
    expect((await store.addCategory({ title: "  Gifts " })).title).toBe("Gifts");
  });

  it("adding and removing lists updates both sides", async () => {
    const one = await newList("One");
    const two = await newList("Two");
    const item = await store.addItem({ url: SCRAPED.url, categories: [one._id] });
    const added = await store.addItemToCategories({ id: item._id, categories: [two._id, one._id] });
    expect(added.categories.sort()).toEqual([one._id, two._id].sort());
    const removed = await store.removeItemFromCategories({ id: item._id, categories: [one._id] });
    expect(removed.categories).toEqual([two._id]);
    const lists = await store.getCategories();
    expect(lists.find(({ _id }) => _id === one._id).items).toEqual([]);
    expect(lists.find(({ _id }) => _id === two._id).items).toHaveLength(1);
  });

  it("deleting an item removes it from its lists", async () => {
    const list = await newList();
    const item = await store.addItem({ url: SCRAPED.url, categories: [list._id] });
    expect((await store.deleteItem(item._id))._id).toBe(item._id);
    expect(await store.getItems()).toEqual([]);
    expect((await store.getCategories())[0].items).toEqual([]);
  });

  it("deleting a list keeps its items", async () => {
    const list = await newList();
    const item = await store.addItem({ url: SCRAPED.url, categories: [list._id] });
    await store.deleteCategory(list._id);
    expect(await store.getCategories()).toEqual([]);
    expect((await store.getItems())[0]._id).toBe(item._id);
    expect((await store.getItems())[0].categories).toEqual([]);
  });

  it("reports missing records clearly", async () => {
    await expect(store.updateItem("missing", {})).rejects.toThrow("Item not found.");
    await expect(store.deleteCategory("missing")).rejects.toThrow("List not found.");
  });
});
