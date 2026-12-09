import { describe, expect, it } from "vitest";
import { normalizeFmgSvgForHtml } from "./normalizeSvg.js";

describe("normalizeFmgSvgForHtml", () => {
  it("expands self-closing g tags so HTML parsers do not swallow siblings", () => {
    const input =
      '<svg width="10" height="10"><g id="biomes" style="display: none;"/><g id="states"><path d="M0 0"/></g></svg>';
    const out = normalizeFmgSvgForHtml(input);
    expect(out).toContain('<g id="biomes" style="display: none;"></g>');
    expect(out).toContain('<g id="states"><path d="M0 0"/></g>');
    expect(out).toContain('viewBox="0 0 10 10"');
  });

  it("keeps void geometry self-closing", () => {
    const input = '<svg viewBox="0 0 1 1"><path d="M0 0"/><rect x="0" y="0" width="1" height="1"/></svg>';
    const out = normalizeFmgSvgForHtml(input);
    expect(out).toContain('<path d="M0 0"/>');
    expect(out).toContain('<rect x="0" y="0" width="1" height="1"/>');
  });
});
