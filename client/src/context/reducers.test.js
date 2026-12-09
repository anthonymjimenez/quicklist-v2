import { describe, expect, it } from "vitest";
import CategoryReducer from "./Categories/CategoryReducer";
import ItemReducer from "./Items/ItemReducer";
import { formatAvailability, formatPrice } from "../utils/format";
import { describeError, UserFacingError } from "../utils/errors";

const list = (id, itemIds) => ({ _id: id, items: itemIds.map((_id) => ({ _id })) });
const ids = (category) => category.items.map(({ _id }) => _id);

describe("CategoryReducer", () => {
  it("adds a new item to the front of its list and leaves other lists alone", () => {
    const state = { categories: [list("a", ["1", "2"]), list("b", ["3", "4"])] };
    const next = CategoryReducer(state, {
      type: "POST_ITEM",
      payload: { _id: "9", categories: ["a"] },
    });
    expect(ids(next.categories[0])).toEqual(["9", "1", "2"]);
    expect(ids(next.categories[1])).toEqual(["3", "4"]);
  });

  it("keeps order stable across several new items", () => {
    let state = { categories: [list("a", ["1"]), list("b", ["3", "4"])] };
    for (const _id of ["5", "6", "7"]) {
      state = CategoryReducer(state, { type: "POST_ITEM", payload: { _id, categories: ["a"] } });
    }
    expect(ids(state.categories[0])).toEqual(["7", "6", "5", "1"]);
    expect(ids(state.categories[1])).toEqual(["3", "4"]);
  });

  it("shows loaded lists newest first without changing the response", () => {
    const payload = [list("a", ["old", "new"])];
    const next = CategoryReducer({ categories: [] }, { type: "GET_CATEGORIES", payload });
    expect(ids(next.categories[0])).toEqual(["new", "old"]);
    expect(ids(payload[0])).toEqual(["old", "new"]);
  });

  it("adds an existing item to the chosen lists only", () => {
    const state = { categories: [list("a", ["1"]), list("b", [])] };
    const next = CategoryReducer(state, {
      type: "ADD_ITEM_TO_CATEGORIES",
      payload: { results: { _id: "2" }, categories: ["b"] },
    });
    expect(ids(next.categories[0])).toEqual(["1"]);
    expect(ids(next.categories[1])).toEqual(["2"]);
  });
});

describe("ItemReducer", () => {
  it("removes a deleted list's id from every item", () => {
    const state = { items: [{ _id: "1", categories: ["a", "b"] }, { _id: "2", categories: ["b"] }] };
    const next = ItemReducer(state, {
      type: "REMOVE_CATEGORY_FROM_ITEMS",
      payload: { results: { _id: "b" } },
    });
    expect(next.items.map((item) => item.categories)).toEqual([["a"], []]);
  });
});

describe("display helpers", () => {
  it("formats missing and present prices", () => {
    expect(formatPrice(1299)).toBe("$1299.00");
    expect(formatPrice(0)).toBe("$0.00");
    expect(formatPrice(undefined)).toBe("Price unavailable");
    expect(formatPrice(null)).toBe("Price unavailable");
  });

  it("doesn't claim an unknown item is out of stock", () => {
    expect(formatAvailability(true)).toBe("in stock");
    expect(formatAvailability(false)).toBe("out of stock");
    expect(formatAvailability(undefined)).toBe("of unknown availability");
  });

  it("prefers the server's message and copes with no response", () => {
    expect(describeError({ response: { data: { error: "Blocked" } } })).toBe("Blocked");
    expect(describeError({ response: { status: 500 } })).toMatch(/went wrong/);
    expect(describeError(new Error("Network Error"))).toMatch(/Couldn't reach/);
    expect(describeError(new UserFacingError("List not found."))).toBe("List not found.");
  });
});
