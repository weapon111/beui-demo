import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  DEFAULT_SETTINGS,
  PROVIDER_PRESETS,
  isAiConfigured,
  normalizeBaseUrl,
  type AiSettings,
} from "../src/lib/ai.ts";

describe("normalizeBaseUrl", () => {
  test("trims whitespace and trailing slashes", () => {
    assert.equal(normalizeBaseUrl("  https://api.openai.com/v1///  "), "https://api.openai.com/v1");
  });

  test("keeps a clean URL unchanged", () => {
    assert.equal(normalizeBaseUrl("https://example.com/v1"), "https://example.com/v1");
  });

  test("returns empty string for blank input", () => {
    assert.equal(normalizeBaseUrl("   "), "");
  });
});

describe("isAiConfigured", () => {
  const complete: AiSettings = {
    provider: "custom",
    baseUrl: "https://example.com/v1",
    apiKey: "sk-test",
    model: "gpt-4o-mini",
  };

  test("true when baseUrl, apiKey and model are all set", () => {
    assert.equal(isAiConfigured(complete), true);
  });

  test("false when any required field is blank", () => {
    assert.equal(isAiConfigured({ ...complete, apiKey: "  " }), false);
    assert.equal(isAiConfigured({ ...complete, model: "" }), false);
    assert.equal(isAiConfigured({ ...complete, baseUrl: "///" }), false);
  });

  test("default settings are not configured (no API key)", () => {
    assert.equal(isAiConfigured(DEFAULT_SETTINGS), false);
  });
});

describe("provider presets", () => {
  test("openai preset matches the default settings", () => {
    assert.equal(PROVIDER_PRESETS.openai.baseUrl, DEFAULT_SETTINGS.baseUrl);
    assert.equal(PROVIDER_PRESETS.openai.model, DEFAULT_SETTINGS.model);
  });
});
