const assert = require("node:assert/strict");
const { test } = require("node:test");

const { handler } = require("./config");

test("Google client config endpoint returns an unavailable response when unset", async () => {
  const previous = process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_ID;

  try {
    const response = await handler();
    assert.equal(response.statusCode, 503);
    assert.match(response.body, /Google sign-in is not configured/);
  } finally {
    if (previous === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = previous;
  }
});

test("Google client config endpoint returns the public client ID", async () => {
  const previous = process.env.GOOGLE_CLIENT_ID;
  process.env.GOOGLE_CLIENT_ID = "test-client-id";

  try {
    const response = await handler();
    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), {
      googleClientId: "test-client-id",
    });
  } finally {
    if (previous === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = previous;
  }
});
