import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { scrapeProduct } from "../data/api";
import * as store from "../data/guest-store";
import { describeError } from "../utils/errors";
import { appReducer, initialState, withItems } from "./app-reducer";

// Where an error belongs, so each screen shows only its own.
export const ERROR_SCOPE = {
  LOAD: "load",
  PREVIEW: "preview",
  ADD: "add",
  ITEM: "item",
  CATEGORY: "category",
};

const AppStateContext = createContext(null);

export const useAppState = () => useContext(AppStateContext);

export const AppStateProvider = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const clearErrors = useCallback(() => dispatch({ type: "ERRORS_CLEARED" }), []);

  // Runs one user action. Resolves to true when it worked, so forms know to
  // reset or close themselves.
  const run = async (scope, work) => {
    clearErrors();
    try {
      await work();
      return true;
    } catch (error) {
      console.error(error);
      dispatch({ type: "ERROR_RAISED", scope, message: describeError(error) });
      return false;
    }
  };

  const runWithSpinner = async (scope, work) => {
    dispatch({ type: "LOADING_CHANGED", loading: true });
    const succeeded = await run(scope, work);
    dispatch({ type: "LOADING_CHANGED", loading: false });
    return succeeded;
  };

  useEffect(() => {
    const load = async () => {
      const [items, categories] = await Promise.all([store.getItems(), store.getCategories()]);
      dispatch({ type: "DATA_LOADED", items, categories });
    };

    run(ERROR_SCOPE.LOAD, load).then((loaded) => {
      if (!loaded) dispatch({ type: "DATA_LOADED", items: [], categories: [] });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once, on start
  }, []);

  const saveItem = (item) => dispatch({ type: "ITEM_SAVED", item });

  const actions = {
    clearErrors,

    getPublicItem: ({ url }) => {
      dispatch({ type: "PUBLIC_ITEM_CHANGED", item: null });
      return runWithSpinner(ERROR_SCOPE.PREVIEW, async () => {
        dispatch({ type: "PUBLIC_ITEM_CHANGED", item: await scrapeProduct(url) });
      });
    },

    postItem: (item) =>
      runWithSpinner(ERROR_SCOPE.ADD, async () => {
        dispatch({ type: "ITEM_ADDED", item: await store.addItem(item) });
      }),

    updateItem: (id, updates) =>
      run(ERROR_SCOPE.ITEM, async () => saveItem(await store.updateItem(id, updates))),

    autoUpdateItem: (id) =>
      runWithSpinner(ERROR_SCOPE.ITEM, async () => saveItem(await store.refreshItem(id))),

    deleteItem: (id) =>
      run(ERROR_SCOPE.ITEM, async () => {
        await store.deleteItem(id);
        dispatch({ type: "ITEM_DELETED", id });
      }),

    addItemCategories: (updates) =>
      run(ERROR_SCOPE.ITEM, async () => saveItem(await store.addItemToCategories(updates))),

    removeItemCategories: (updates) =>
      run(ERROR_SCOPE.ITEM, async () => saveItem(await store.removeItemFromCategories(updates))),

    postNewCategory: (category) =>
      run(ERROR_SCOPE.ADD, async () => {
        dispatch({ type: "CATEGORY_SAVED", category: await store.addCategory(category) });
      }),

    updateCategory: (id, updates) =>
      run(ERROR_SCOPE.CATEGORY, async () => {
        dispatch({ type: "CATEGORY_SAVED", category: await store.updateCategory(id, updates) });
      }),

    deleteCategory: (id) =>
      run(ERROR_SCOPE.CATEGORY, async () => {
        await store.deleteCategory(id);
        dispatch({ type: "CATEGORY_DELETED", id });
      }),

    clearGuestData: () =>
      run(ERROR_SCOPE.LOAD, async () => {
        await store.clearAllData();
        dispatch({ type: "DATA_LOADED", items: [], categories: [] });
      }),
  };

  const categories = useMemo(
    () => withItems(state.categories, state.items),
    [state.categories, state.items]
  );

  const value = {
    ready: state.ready,
    items: state.items,
    categories,
    newlyUpdatedCategories: categories.filter(({ _id }) =>
      state.recentCategoryIds.includes(_id)
    ),
    publicItem: state.publicItem,
    loading: state.loading,
    errorFor: (...scopes) => (scopes.includes(state.error.scope) ? state.error.message : null),
    ...actions,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};
