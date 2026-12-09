import { describe, expect, it } from "vitest";
import { appReducer, initialState, withItems } from "./app-reducer";

const item = (_id, categories = []) => ({ _id, categories });
const list = (_id) => ({ _id, title: _id });
const stateWith = (items, categories) => ({ ...initialState, items, categories });

describe("appReducer", () => {
  it("puts new items first and replaces existing ones in place", () => {
    let state = stateWith([item("1"), item("2")], []);
    state = appReducer(state, { type: "ITEM_SAVED", item: item("9") });
    state = appReducer(state, { type: "ITEM_SAVED", item: { ...item("1"), title: "new" } });
    expect(state.items.map(({ _id }) => _id)).toEqual(["9", "1", "2"]);
    expect(state.items[1].title).toBe("new");
  });

  it("remembers which lists a new item went into", () => {
    const state = appReducer(initialState, { type: "ITEM_ADDED", item: item("1", ["a"]) });
    expect(state.recentCategoryIds).toEqual(["a"]);
  });

  it("removes a deleted list from every item", () => {
    const before = stateWith([item("1", ["a", "b"]), item("2", ["b"])], [list("a"), list("b")]);
    const after = appReducer(before, { type: "CATEGORY_DELETED", id: "b" });
    expect(after.items.map(({ categories }) => categories)).toEqual([["a"], []]);
    expect(after.categories.map(({ _id }) => _id)).toEqual(["a"]);
  });

  it("never changes the previous state", () => {
    const before = Object.freeze({
      ...stateWith([Object.freeze(item("1", ["a"]))], [Object.freeze(list("a"))]),
    });
    expect(() => {
      appReducer(before, { type: "ITEM_SAVED", item: { ...item("1"), title: "new" } });
      appReducer(before, { type: "CATEGORY_SAVED", category: { ...list("a"), title: "new" } });
      appReducer(before, { type: "ITEM_DELETED", id: "1" });
      appReducer(before, { type: "CATEGORY_DELETED", id: "a" });
    }).not.toThrow();
  });
});

describe("withItems", () => {
  it("gives each list the items that belong to it, in the items' order", () => {
    const items = [item("new", ["a"]), item("both", ["a", "b"]), item("none")];
    const [a, b] = withItems([list("a"), list("b")], items);
    expect(a.items.map(({ _id }) => _id)).toEqual(["new", "both"]);
    expect(b.items.map(({ _id }) => _id)).toEqual(["both"]);
  });

  it("shows an edited item everywhere it appears", () => {
    const edited = { ...item("1", ["a", "b"]), title: "edited" };
    const lists = withItems([list("a"), list("b")], [edited]);
    expect(lists.map((category) => category.items[0].title)).toEqual(["edited", "edited"]);
  });
});
