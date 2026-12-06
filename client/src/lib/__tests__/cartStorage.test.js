import { describe, it, expect, beforeEach } from "vitest";
import { addToCart, clearCart, getCartCount, readCart } from "../cartStorage";

describe("cartStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts empty and increments item counts", () => {
    expect(getCartCount()).toBe(0);
    addToCart("masala-chai", 1);
    addToCart("masala-chai", 2);
    addToCart("espresso", 1);

    expect(readCart()).toEqual({ "masala-chai": 3, espresso: 1 });
    expect(getCartCount()).toBe(4);
  });

  it("removes items when quantity drops to zero and clears cleanly", () => {
    addToCart("espresso", 1);
    addToCart("espresso", -1);
    expect(readCart()).toEqual({});

    addToCart("doodh-patti", 2);
    clearCart();
    expect(getCartCount()).toBe(0);
  });
});
