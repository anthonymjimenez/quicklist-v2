import { UserFacingError } from "./errors";

// Unreadable or damaged data counts as nothing saved, so it can't crash the app.
export const loadJson = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return null;
  }
};

export const saveJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    throw new UserFacingError(
      "Your browser's storage is full or turned off, so this couldn't be saved."
    );
  }
};
