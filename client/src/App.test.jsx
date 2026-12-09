// @vitest-environment jsdom
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { addCategory, addItem, clearAllData } from "./data/guest-store";
import { AppStateProvider } from "./state/app-state";

vi.mock("./data/api", () => ({
  scrapeProduct: vi.fn(async () => ({ title: "Trail Runner", price: 50, url: "https://shop.test/a" })),
  getMainModeInterest: vi.fn(async () => 0),
  addMainModeInterest: vi.fn(async () => 1),
}));

const renderAt = (path) =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </MemoryRouter>
    </StrictMode>
  );

const seed = async () => {
  const list = await addCategory({ title: "Shoes" });
  const item = await addItem({ url: "https://shop.test/a", categories: [list._id] });
  return { list, item };
};

beforeEach(() => clearAllData());
afterEach(cleanup);

describe("pages", () => {
  it.each([
    ["/", /nothing but\s+URLS/],
    ["/create", "Add new Item"],
    ["/categories", /don't have any lists yet/],
    ["/category/missing", "This list isn't available."],
    ["/item/missing", "This item isn't available."],
    ["/no/such/page", /page doesn't exist/],
  ])("%s renders", async (path, text) => {
    renderAt(path);
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.getByText(/Guest mode/)).toBeTruthy();
  });

  it("shows saved lists and items after loading", async () => {
    const { list, item } = await seed();
    renderAt(`/category/${list._id}`);
    expect(await screen.findByText(/Trail Runner/)).toBeTruthy();
    cleanup();
    renderAt(`/item/${item._id}`);
    expect(await screen.findByText(/Trail Runner \(\$50\.00\)/)).toBeTruthy();
    expect(screen.getByText("Shoes")).toBeTruthy();
  });

  it("switches to the Main mode notice", async () => {
    renderAt("/");
    fireEvent.click(screen.getByRole("button", { name: "Main" }));
    expect(await screen.findByText(/still being built/)).toBeTruthy();
  });
});

describe("working with lists", () => {
  it("adds an item from the form, then clears the form", async () => {
    await addCategory({ title: "Shoes" });
    renderAt("/create");

    const url = screen.getByPlaceholderText(/enter a url/);
    fireEvent.change(url, { target: { value: "https://shop.test/a" } });
    fireEvent.click(await screen.findByLabelText("Shoes"));
    fireEvent.submit(url.closest("form"));

    expect(await screen.findByText("Newly Updated")).toBeTruthy();
    expect(screen.getByText(/Trail Runner/)).toBeTruthy();
    expect(url.value).toBe("");
    expect(screen.getByLabelText("Shoes").checked).toBe(false);
  });

  it("removes an item from a list and closes the dialog", async () => {
    const { item } = await seed();
    renderAt(`/item/${item._id}`);
    expect(await screen.findByText("Shoes")).toBeTruthy();

    const manage = screen.getAllByRole("button").find((button) =>
      button.closest("#TooltipAddItems")
    );
    fireEvent.click(manage);
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByText("Remove Item From Categories"));
    fireEvent.click(within(dialog).getByLabelText("Shoes"));
    fireEvent.click(within(dialog).getAllByRole("button", { name: "Submit" })[1]);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByText("Shoes")).toBeNull();
  });

  it("keeps the edit form open when a list name is rejected", async () => {
    const { list } = await seed();
    renderAt(`/category/${list._id}`);
    await screen.findByText(/Category:/);

    const [pencil] = screen.getAllByRole("button").filter((b) => b.closest("h1 + div"));
    fireEvent.click(pencil);
    const input = screen.getByDisplayValue("Shoes");
    fireEvent.change(input, { target: { value: "x" } });
    fireEvent.submit(input.closest("form"));

    expect(await screen.findByText(/at least 2 characters/)).toBeTruthy();
    expect(screen.getByDisplayValue("x")).toBeTruthy();
  });
});
