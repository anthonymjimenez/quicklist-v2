import { api } from "../data/api";

// Same functions as data/guest-store.js, saved on the server instead of the browser.
export const createAccountStore = (getToken) => {
  const withToken = async () => ({
    headers: { Authorization: `Bearer ${await getToken()}` },
  });
  const results = (response) => response.data.results;

  return {
    getItems: async () => results(await api.get("/items", await withToken())),
    getCategories: async () =>
      results(await api.get("/categories", await withToken())),
    addItem: async (item) =>
      results(await api.post("/items", item, await withToken())),
    updateItem: async (id, updates) =>
      results(await api.patch("/items", { id, updates }, await withToken())),
    refreshItem: async (id) =>
      results(await api.patch("/items/auto", { id }, await withToken())),
    deleteItem: async (itemId) =>
      results(
        await api.delete("/items", { params: { itemId }, ...(await withToken()) })
      ),
    addItemToCategories: async (updates) =>
      results(await api.patch("/items/addCategories", updates, await withToken())),
    removeItemFromCategories: async (updates) =>
      results(
        await api.patch("/items/removeCategories", updates, await withToken())
      ),
    addCategory: async (category) =>
      results(await api.post("/categories", category, await withToken())),
    updateCategory: async (id, updates) =>
      results(
        await api.patch("/categories", { id, updates }, await withToken())
      ),
    deleteCategory: async (categoryId) =>
      results(
        await api.delete("/categories", {
          params: { categoryId },
          ...(await withToken()),
        })
      ),
  };
};
