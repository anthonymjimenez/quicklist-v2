export const formatPrice = (price) =>
  typeof price === "number" ? `$${price.toFixed(2)}` : "Price unavailable";

export const formatAvailability = (availability) => {
  if (availability === true) return "in stock";
  if (availability === false) return "out of stock";
  return "of unknown availability";
};

// Not every site has an icon, and a broken-image box looks worse than none.
export const hideBrokenImage = (event) => {
  event.target.style.display = "none";
};
