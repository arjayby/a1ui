import { readFile } from "node:fs/promises";

import registry from "../registry.json" with { type: "json" };
import { expect, test } from "./fixtures";

for (const { name, type, files } of registry.items) {
  test(`registry serves ${name} source`, async ({ request }) => {
    const response = await request.get(`/r/${name}.json`);
    expect(response.ok()).toBeTruthy();

    const item = await response.json();
    expect(item).toMatchObject({ name, type });
    // Every file the item installs, as it is in the repository.
    expect(item.files).toEqual(
      await Promise.all(
        files.map(async (file) =>
          expect.objectContaining({ ...file, content: await readFile(file.path, "utf8") }),
        ),
      ),
    );
  });
}
