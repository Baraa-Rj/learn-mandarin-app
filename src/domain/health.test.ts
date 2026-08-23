import { describe, expect, it } from "vitest";
import { serviceStatus } from "./health";

describe("serviceStatus", () => {
  it("reports ok", () => {
    expect(serviceStatus()).toEqual({
      status: "ok",
      service: "learn-mandarin-app",
    });
  });
});
