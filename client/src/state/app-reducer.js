const NO_ERROR = { scope: null, message: "" };

export const initialState = {
  ready: false, // false until saved data has loaded
  items: [],
  categories: [],
  recentCategoryIds: [], // the lists most recently added to
  publicItem: null, // the home page's preview of a link
  loading: false,
  error: NO_ERROR,
};

// Replaces the record with the same id, or adds it to the front as the newest.
const saveRecord = (records, record) =>
  records.some(({ _id }) => _id === record._id)
    ? records.map((existing) => (existing._id === record._id ? record : existing))
    : [record, ...records];

const removeRecord = (records, id) => records.filter(({ _id }) => _id !== id);

export const appReducer = (state, action) => {
  switch (action.type) {
    case "DATA_LOADED":
      return {
        ...state,
        ready: true,
        items: action.items,
        categories: action.categories,
        recentCategoryIds: [],
      };
    case "ITEM_ADDED":
      return {
        ...state,
        items: saveRecord(state.items, action.item),
        recentCategoryIds: action.item.categories,
      };
    case "ITEM_SAVED":
      return { ...state, items: saveRecord(state.items, action.item) };
    case "ITEM_DELETED":
      return { ...state, items: removeRecord(state.items, action.id) };
    case "CATEGORY_SAVED":
      return { ...state, categories: saveRecord(state.categories, action.category) };
    case "CATEGORY_DELETED":
      return {
        ...state,
        categories: removeRecord(state.categories, action.id),
        items: state.items.map((item) => ({
          ...item,
          categories: item.categories.filter((id) => id !== action.id),
        })),
      };
    case "PUBLIC_ITEM_CHANGED":
      return { ...state, publicItem: action.item };
    case "LOADING_CHANGED":
      return { ...state, loading: action.loading };
    case "ERROR_RAISED":
      return { ...state, error: { scope: action.scope, message: action.message } };
    case "ERRORS_CLEARED":
      return { ...state, error: NO_ERROR };
    default:
      return state;
  }
};

// Each item records which lists it's in, and that's the only place membership
// is kept. A list's items are worked out from it, so they can't fall out of step.
export const withItems = (categories, items) =>
  categories.map((category) => ({
    ...category,
    items: items.filter((item) => item.categories.includes(category._id)),
  }));
