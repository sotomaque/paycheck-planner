import { expect, test } from "bun:test";
import { fmt } from "../lib/format";

test("fmt formats thousands with k suffix", () => {
  expect(fmt(1000)).toBe("$1k");
  expect(fmt(5000)).toBe("$5k");
  expect(fmt(11000)).toBe("$11k");
});

test("fmt formats sub-thousands with dollar sign", () => {
  expect(fmt(500)).toBe("$500");
  expect(fmt(0)).toBe("$0");
});

test("fmt handles non-round thousands", () => {
  expect(fmt(1500)).toBe("$1.5k");
  expect(fmt(2500)).toBe("$2.5k");
});
