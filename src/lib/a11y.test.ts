// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import {
  A11Y_STORAGE_KEY,
  applyA11y,
  normalizeA11y,
  readA11y,
  saveA11y,
} from "@/lib/a11y";

describe("acessibilidade", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
  });

  it("normaliza valores fora da escala", () => {
    expect(normalizeA11y(null)).toEqual({ font: 0, contrast: 0 });
    expect(normalizeA11y("texto")).toEqual({ font: 0, contrast: 0 });
    expect(normalizeA11y({ font: 9, contrast: -3 })).toEqual({ font: 3, contrast: 0 });
    expect(normalizeA11y({ font: 1.6, contrast: Number.NaN })).toEqual({
      font: 2,
      contrast: 0,
    });
  });

  it("lê, grava e aplica as classes no documento", () => {
    expect(readA11y()).toEqual({ font: 0, contrast: 0 });
    localStorage.setItem(A11Y_STORAGE_KEY, "{");
    expect(readA11y()).toEqual({ font: 0, contrast: 0 });

    saveA11y({ font: 2, contrast: 1 });
    expect(readA11y()).toEqual({ font: 2, contrast: 1 });

    applyA11y({ font: 2, contrast: 1 });
    const classes = document.documentElement.className;
    expect(classes).toContain("a11y-font-2");
    expect(classes).toContain("a11y-contrast-1");
    expect(classes).not.toContain("a11y-font-1");
    expect(classes).not.toContain("a11y-contrast-2");

    applyA11y({ font: 0, contrast: 0 });
    expect(document.documentElement.className).toBe("");
  });
});
