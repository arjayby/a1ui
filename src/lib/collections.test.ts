import { expect, it } from "vitest";

import registry from "../../registry.json";
import { collections, getCollectionOf } from "./collections";

it("puts every registry item in exactly one collection", () => {
  const placed = collections.flatMap(({ entries }) => entries.map(({ slug }) => slug));
  expect(placed.toSorted()).toEqual(registry.items.map(({ name }) => name).toSorted());
});

it("finds the collection that holds a page", () => {
  expect(getCollectionOf("/blocks/card-vortex")?.id).toBe("showcase");
  expect(getCollectionOf("/blocks/command-palette")?.id).toBe("basics");
  expect(getCollectionOf("/components/tabs")?.id).toBe("basics");
  expect(getCollectionOf("/blocks/ascii-lens")?.id).toBe("extras");
  expect(getCollectionOf("/agents")).toBeUndefined();
});
