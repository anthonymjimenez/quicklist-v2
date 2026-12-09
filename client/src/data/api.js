import axios from "axios";

export const api = axios.create({ baseURL: "/api/v1" });

// Browsers can't read other sites' pages, so scraping always goes through the server.
export const scrapeProduct = async (url) => {
  const response = await api.post("/items/preview", { url });
  return response.data.results;
};

export const getMainModeInterest = async () => {
  const response = await api.get("/interest/main-mode");
  return response.data.count;
};

export const addMainModeInterest = async () => {
  const response = await api.post("/interest/main-mode");
  return response.data.count;
};
