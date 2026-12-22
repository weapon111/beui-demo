import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  DEFAULT_PLUGINS,
  enabledTools,
  executeTool,
  findTool,
  toolSchemas,
  validateWebhookPlugin,
  type Plugin,
} from "../src/lib/plugins.ts";

const validWebhook = JSON.stringify({
  id: "my-webhook",
  name: "我的 Webhook 插件",
  description: "把工具调用转发到自己的服务",
  baseUrl: "https://example.com/api",
  tools: [
    {
      name: "my_custom_action",
      description: "执行我的自定义动作",
      path: "/action",
      parameters: {
        type: "object",
        properties: { input: { type: "string" } },
        required: ["input"],
      },
    },
  ],
});

describe("validateWebhookPlugin", () => {
  test("accepts a valid plugin and fills in defaults", () => {
    const plugin = validateWebhookPlugin(validWebhook);
    assert.equal(plugin.kind, "webhook");
    assert.equal(plugin.enabled, true);
    assert.equal(plugin.tools.length, 1);
    assert.equal(plugin.tools[0].method, "POST");
    assert.equal(plugin.tools[0].risk, "action");
  });

  test("defaults tool parameters to an empty object schema", () => {
    const plugin = validateWebhookPlugin(
      JSON.stringify({
        id: "p",
        name: "P",
        baseUrl: "https://example.com",
        tools: [{ name: "t", description: "d", path: "/t" }],
      }),
    );
    assert.deepEqual(plugin.tools[0].parameters, { type: "object", properties: {} });
    assert.equal(plugin.description, "");
  });

  test("rejects plugins missing id, name, tools or baseUrl", () => {
    assert.throws(() => validateWebhookPlugin(JSON.stringify({ name: "P", baseUrl: "u", tools: [{}] })));
    assert.throws(() => validateWebhookPlugin(JSON.stringify({ id: "p", baseUrl: "u", tools: [{}] })));
    assert.throws(() => validateWebhookPlugin(JSON.stringify({ id: "p", name: "P", baseUrl: "u", tools: [] })));
    assert.throws(
      () =>
        validateWebhookPlugin(
          JSON.stringify({ id: "p", name: "P", tools: [{ name: "t", description: "d", path: "/t" }] }),
        ),
      /baseUrl/,
    );
  });

  test("rejects tools missing name, description or path", () => {
    const base = { id: "p", name: "P", baseUrl: "https://example.com" };
    assert.throws(() => validateWebhookPlugin(JSON.stringify({ ...base, tools: [{ description: "d", path: "/t" }] })));
    assert.throws(() => validateWebhookPlugin(JSON.stringify({ ...base, tools: [{ name: "t", path: "/t" }] })));
    assert.throws(() => validateWebhookPlugin(JSON.stringify({ ...base, tools: [{ name: "t", description: "d" }] })));
  });

  test("rejects invalid JSON", () => {
    assert.throws(() => validateWebhookPlugin("not json"));
  });
});

describe("enabledTools / toolSchemas / findTool", () => {
  const plugins: Plugin[] = [
    {
      id: "on",
      name: "On",
      description: "",
      enabled: true,
      kind: "webhook",
      baseUrl: "https://example.com",
      tools: [{ name: "alpha", description: "A", path: "/a" }],
    },
    {
      id: "off",
      name: "Off",
      description: "",
      enabled: false,
      kind: "webhook",
      baseUrl: "https://example.com",
      tools: [{ name: "beta", description: "B", path: "/b" }],
    },
  ];

  test("only tools from enabled plugins are exposed", () => {
    assert.deepEqual(
      enabledTools(plugins).map(({ tool }) => tool.name),
      ["alpha"],
    );
    assert.equal(findTool(plugins, "alpha")?.plugin.id, "on");
    assert.equal(findTool(plugins, "beta"), undefined);
  });

  test("toolSchemas produces OpenAI function-calling schemas with default parameters", () => {
    assert.deepEqual(toolSchemas(plugins), [
      {
        type: "function",
        function: {
          name: "alpha",
          description: "A",
          parameters: { type: "object", properties: {} },
        },
      },
    ]);
  });
});

describe("DEFAULT_PLUGINS", () => {
  test("ships the phone-control plugin disabled by default", () => {
    const phone = DEFAULT_PLUGINS.find((plugin) => plugin.id === "phone-control");
    assert.ok(phone);
    assert.equal(phone.enabled, false);
    assert.equal(phone.kind, "builtin");
  });

  test("builtin tool names are unique and risks are valid", () => {
    const tools = DEFAULT_PLUGINS.flatMap((plugin) => plugin.tools);
    assert.equal(new Set(tools.map((tool) => tool.name)).size, tools.length);
    for (const tool of tools) {
      assert.ok(["read", "action", "danger"].includes(tool.risk ?? "action"), tool.name);
      assert.equal((tool.parameters as { type?: string } | undefined)?.type, "object", tool.name);
    }
  });
});

describe("executeTool (webhook)", () => {
  test("posts JSON args to baseUrl + path, trimming trailing slashes", async () => {
    const plugin = validateWebhookPlugin(validWebhook);
    plugin.baseUrl = "https://example.com/api///";
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response("done", { status: 200 });
    }) as typeof fetch;
    try {
      const result = await executeTool([plugin], "my_custom_action", { input: "hi" });
      assert.equal(result, "done");
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, "https://example.com/api/action");
      assert.equal(calls[0].init.method, "POST");
      assert.equal(calls[0].init.body, JSON.stringify({ input: "hi" }));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("throws for unknown or disabled tools", async () => {
    await assert.rejects(() => executeTool(DEFAULT_PLUGINS, "phone_tap", { x: 0.5, y: 0.5 }), /未找到已启用工具/);
    await assert.rejects(() => executeTool([], "nope", {}), /未找到已启用工具/);
  });

  test("surfaces non-2xx webhook responses as errors", async () => {
    const plugin = validateWebhookPlugin(validWebhook);
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response("boom", { status: 500 })) as typeof fetch;
    try {
      await assert.rejects(() => executeTool([plugin], "my_custom_action", {}), /HTTP 500/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
