import React, { createContext, useReducer } from "react";
import ItemReducer from "./ItemReducer";
import { errorState } from "../Errors/ErrorContext";
import ErrorReducer from "../Errors/ErrorReducer";
import { categoryState as catState } from "../Categories/CategoryContext";
import CategoryReducer from "../Categories/CategoryReducer";
import { scrapeProduct } from "../../data/api";
import * as store from "../../data/guest-store";
import { describeError } from "../../utils/errors";

const initialState = {
  publicItem: false,
  items: [],
  loading: false,
};

export const ItemContext = createContext(initialState);

export const ItemProvider = ({ children }) => {
  const [state, dispatch] = useReducer(ItemReducer, initialState);
  const [errState, errDispatch] = useReducer(ErrorReducer, errorState);
  const [categoryState, categoryDispatch] = useReducer(
    CategoryReducer,
    catState
  );

  function returnErrors(error, id) {
    console.error(error);
    errDispatch({
      type: "GET_ERRORS",
      payload: {
        message: describeError(error),
        status: error?.response?.status ?? null,
        id,
      },
    });
  }

  function clearErrors() {
    errDispatch({ type: "CLEAR_ERRORS" });
  }

  function showUpdatedItem(item) {
    dispatch({ type: "UPDATE_ITEMS", payload: item });
    categoryDispatch({ type: "UPDATE_CATEGORY_ITEMS", payload: item });
  }

  //items
  async function getItems() {
    try {
      dispatch({ type: "GET_ITEMS", payload: await store.getItems() });
    } catch (error) {
      returnErrors(error, "LOAD_ERROR");
    }
  }

  async function getPublicItem({ url }) {
    try {
      dispatch({ type: "GET_PUBLIC_ITEM", payload: false });
      dispatch({ type: "IS_LOADING" });
      dispatch({ type: "GET_PUBLIC_ITEM", payload: await scrapeProduct(url) });
    } catch (error) {
      returnErrors(error, "PUBLIC_ERROR");
    } finally {
      dispatch({ type: "DONE_LOADING" });
    }
  }

  // Resolves to true when the item saved, so forms know to clear themselves.
  async function postItem(item) {
    try {
      dispatch({ type: "IS_LOADING" });
      const saved = await store.addItem(item);
      dispatch({ type: "POST_ITEM", payload: saved });
      categoryDispatch({ type: "POST_ITEM", payload: saved });
      categoryDispatch({
        type: "FIND_UPDATED_CATEGORIES",
        payload: item.categories,
      });
      return true;
    } catch (error) {
      returnErrors(error, "POST_ITEM_ERROR");
      return false;
    } finally {
      dispatch({ type: "DONE_LOADING" });
    }
  }

  async function updateItem(id, updates) {
    try {
      showUpdatedItem(await store.updateItem(id, updates));
    } catch (error) {
      returnErrors(error, "ITEM_ERROR");
    }
  }

  async function autoUpdateItem(id) {
    try {
      clearErrors();
      dispatch({ type: "IS_LOADING" });
      showUpdatedItem(await store.refreshItem(id));
    } catch (error) {
      returnErrors(error, "ITEM_ERROR");
    } finally {
      dispatch({ type: "DONE_LOADING" });
    }
  }

  async function deleteItem(id) {
    try {
      const deleted = await store.deleteItem(id);
      dispatch({ type: "DELETE_ITEM", payload: deleted });
      categoryDispatch({ type: "DELETE_CATEGORY_ITEMS", payload: deleted });
      return true;
    } catch (error) {
      returnErrors(error, "ITEM_ERROR");
      return false;
    }
  }

  async function addItemCategories(updates) {
    try {
      const item = await store.addItemToCategories(updates);
      dispatch({ type: "UPDATE_ITEMS", payload: item });
      categoryDispatch({
        type: "ADD_ITEM_TO_CATEGORIES",
        payload: { results: item, categories: updates.categories },
      });
    } catch (error) {
      returnErrors(error, "ITEM_ERROR");
    }
  }

  async function removeItemCategories(updates) {
    try {
      const item = await store.removeItemFromCategories(updates);
      dispatch({ type: "UPDATE_ITEMS", payload: item });
      categoryDispatch({
        type: "REMOVE_ITEM_FROM_CATEGORIES",
        payload: { results: item, categories: updates.categories },
      });
    } catch (error) {
      returnErrors(error, "ITEM_ERROR");
    }
  }

  // categories
  async function getCategories() {
    try {
      categoryDispatch({
        type: "GET_CATEGORIES",
        payload: await store.getCategories(),
      });
    } catch (error) {
      returnErrors(error, "LOAD_ERROR");
    }
  }

  async function postNewCategory(category) {
    try {
      categoryDispatch({
        type: "POST_CATEGORY",
        payload: await store.addCategory(category),
      });
      return true;
    } catch (error) {
      returnErrors(error, "POST_CATEGORY_ERROR");
      return false;
    }
  }

  async function updateCategory(id, updates) {
    try {
      categoryDispatch({
        type: "UPDATE_CATEGORY",
        payload: await store.updateCategory(id, updates),
      });
    } catch (error) {
      returnErrors(error, "POST_ITEM_ERROR");
    }
  }

  async function deleteCategory(id) {
    try {
      const deleted = await store.deleteCategory(id);
      categoryDispatch({ type: "DELETE_CATEGORY", payload: deleted });
      dispatch({
        type: "REMOVE_CATEGORY_FROM_ITEMS",
        payload: { results: deleted },
      });
      return true;
    } catch (error) {
      returnErrors(error, "POST_ITEM_ERROR");
      return false;
    }
  }

  async function clearGuestData() {
    try {
      await store.clearAllData();
      dispatch({ type: "GET_ITEMS", payload: [] });
      categoryDispatch({ type: "GET_CATEGORIES", payload: [] });
      categoryDispatch({ type: "FIND_UPDATED_CATEGORIES", payload: [] });
    } catch (error) {
      returnErrors(error, "LOAD_ERROR");
    }
  }

  return (
    <ItemContext.Provider
      value={{
        items: state.items,
        categories: categoryState.categories,
        itemError: errState,
        publicItem: state.publicItem,
        newlyUpdatedCategories: categoryState.newlyUpdatedCategories,
        loading: state.loading,
        getItems,
        getPublicItem,
        updateItem,
        deleteItem,
        addItemCategories,
        autoUpdateItem,
        removeItemCategories,
        postItem,
        clearErrors,
        getCategories,
        postNewCategory,
        updateCategory,
        deleteCategory,
        clearGuestData,
      }}
    >
      {children}
    </ItemContext.Provider>
  );
};
