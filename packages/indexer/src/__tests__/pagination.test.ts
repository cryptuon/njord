import { describe, it, expect } from "vitest";
import { clampPagination, MAX_PAGE_SIZE, DEFAULT_PAGE_SIZE } from "../api/resolvers";

describe("clampPagination", () => {
  it("exposes the page size constants", () => {
    expect(MAX_PAGE_SIZE).toBe(100);
    expect(DEFAULT_PAGE_SIZE).toBe(20);
  });

  it("defaults limit and offset when they are missing", () => {
    expect(clampPagination({})).toEqual({ limit: 20, offset: 0 });
    expect(clampPagination()).toEqual({ limit: 20, offset: 0 });
    expect(clampPagination({ limit: undefined, offset: undefined })).toEqual({
      limit: 20,
      offset: 0,
    });
  });

  it("keeps in-range values unchanged", () => {
    expect(clampPagination({ limit: 50, offset: 10 })).toEqual({ limit: 50, offset: 10 });
    expect(clampPagination({ limit: 100, offset: 0 })).toEqual({ limit: 100, offset: 0 });
    expect(clampPagination({ limit: 1, offset: 999 })).toEqual({ limit: 1, offset: 999 });
  });

  it("clamps a too-large limit to the maximum page size", () => {
    expect(clampPagination({ limit: 101 })).toEqual({ limit: 100, offset: 0 });
    expect(clampPagination({ limit: 100000000 })).toEqual({ limit: 100, offset: 0 });
  });

  it("clamps a zero or negative limit to 1", () => {
    expect(clampPagination({ limit: 0 })).toEqual({ limit: 1, offset: 0 });
    expect(clampPagination({ limit: -5 })).toEqual({ limit: 1, offset: 0 });
  });

  it("clamps a negative offset to 0", () => {
    expect(clampPagination({ offset: -1 })).toEqual({ limit: 20, offset: 0 });
    expect(clampPagination({ limit: 10, offset: -100 })).toEqual({ limit: 10, offset: 0 });
  });

  it("floors non-integer values", () => {
    expect(clampPagination({ limit: 10.9, offset: 3.7 })).toEqual({ limit: 10, offset: 3 });
    expect(clampPagination({ limit: 0.5, offset: -0.5 })).toEqual({ limit: 1, offset: 0 });
  });

  it("falls back to the defaults for non-finite values", () => {
    expect(clampPagination({ limit: NaN, offset: NaN })).toEqual({ limit: 20, offset: 0 });
    expect(clampPagination({ limit: Infinity, offset: Infinity })).toEqual({
      limit: 20,
      offset: 0,
    });
    expect(clampPagination({ limit: -Infinity, offset: -Infinity })).toEqual({
      limit: 20,
      offset: 0,
    });
  });
});
