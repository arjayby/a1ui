import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";

import { demos } from "@/components/demos";

import registry from "../../registry.json";
import { collections, getCollection, getCollectionOf } from "./collections";
import menuGuide from "./menu-guide.json";

it("puts every registry item in exactly one collection", () => {
  const placed = collections.flatMap(({ entries }) => entries.map(({ slug }) => slug));
  expect(placed.toSorted()).toEqual(registry.items.map(({ name }) => name).toSorted());
});

it("recommends every showcase menu once in the menu guide", () => {
  const recommended = menuGuide.flatMap(({ slugs }) => slugs);
  expect(recommended.toSorted()).toEqual(
    getCollection("showcase")
      .entries.map(({ slug }) => slug)
      .toSorted(),
  );
});

it("has a live demo for every registry item", () => {
  expect(Object.keys(demos).toSorted()).toEqual(registry.items.map(({ name }) => name).toSorted());
});

it("lists the showcase in the README in the site's order", async () => {
  const readme = await readFile("README.md", "utf8");
  const listed = [...readme.matchAll(/^- \[.+?\]\(\S+\/blocks\/([\w-]+)\)/gm)].map(([, slug]) => slug);
  expect(listed).toEqual(getCollection("showcase").entries.map(({ slug }) => slug));
});

it("finds the collection that holds a page", () => {
  expect(getCollectionOf("/blocks/card-vortex")?.id).toBe("showcase");
  expect(getCollectionOf("/blocks/command-palette")?.id).toBe("basics");
  expect(getCollectionOf("/components/tabs")?.id).toBe("basics");
  expect(getCollectionOf("/blocks/ascii-lens")?.id).toBe("extras");
  expect(getCollectionOf("/agents")).toBeUndefined();
});
