import { describe, test, expect, vi, beforeEach } from "vitest";

const { mockCookieSet, mockCookieGet, mockSign, mockJwtVerify } = vi.hoisted(() => ({
  mockCookieSet: vi.fn(),
  mockCookieGet: vi.fn(),
  mockSign: vi.fn().mockResolvedValue("fake-jwt-token"),
  mockJwtVerify: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve({ set: mockCookieSet, get: mockCookieGet })),
}));

vi.mock("jose", () => ({
  SignJWT: vi.fn().mockImplementation((payload) => ({
    _payload: payload,
    setProtectedHeader: vi.fn().mockReturnThis(),
    setExpirationTime: vi.fn().mockReturnThis(),
    setIssuedAt: vi.fn().mockReturnThis(),
    sign: mockSign,
  })),
  jwtVerify: mockJwtVerify,
}));

import { SignJWT } from "jose";
import { createSession, getSession } from "@/lib/auth";

describe("createSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSign.mockResolvedValue("fake-jwt-token");
  });

  test("sets a cookie named auth-token", async () => {
    await createSession("user-123", "test@example.com");

    expect(mockCookieSet).toHaveBeenCalledOnce();
    expect(mockCookieSet.mock.calls[0][0]).toBe("auth-token");
  });

  test("stores the JWT token from SignJWT in the cookie", async () => {
    await createSession("user-123", "test@example.com");

    expect(mockCookieSet.mock.calls[0][1]).toBe("fake-jwt-token");
  });

  test("builds a JWT with userId and email in the payload", async () => {
    await createSession("user-123", "test@example.com");

    const instance = (SignJWT as ReturnType<typeof vi.fn>).mock.results[0].value;
    expect(instance._payload.userId).toBe("user-123");
    expect(instance._payload.email).toBe("test@example.com");
  });

  test("sets cookie as httpOnly with lax sameSite and root path", async () => {
    await createSession("user-123", "test@example.com");

    const options = mockCookieSet.mock.calls[0][2];
    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("lax");
    expect(options.path).toBe("/");
  });

  test("sets cookie expiry approximately 7 days from now", async () => {
    const before = Date.now();
    await createSession("user-123", "test@example.com");
    const after = Date.now();

    const options = mockCookieSet.mock.calls[0][2];
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    expect(options.expires.getTime()).toBeGreaterThanOrEqual(before + sevenDaysMs - 100);
    expect(options.expires.getTime()).toBeLessThanOrEqual(after + sevenDaysMs + 100);
  });

  test("sets secure to false outside production", async () => {
    await createSession("user-123", "test@example.com");

    expect(mockCookieSet.mock.calls[0][2].secure).toBe(false);
  });

  test("sets secure to true in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await createSession("user-123", "test@example.com");

    expect(mockCookieSet.mock.calls[0][2].secure).toBe(true);
    vi.unstubAllEnvs();
  });
});

describe("getSession", () => {
  const fakePayload = { userId: "user-123", email: "test@example.com", expiresAt: new Date() };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("returns null when no auth-token cookie exists", async () => {
    mockCookieGet.mockReturnValue(undefined);

    const session = await getSession();

    expect(session).toBeNull();
  });

  test("returns null when cookie value is empty", async () => {
    mockCookieGet.mockReturnValue({ value: "" });

    const session = await getSession();

    expect(session).toBeNull();
  });

  test("returns the session payload for a valid token", async () => {
    mockCookieGet.mockReturnValue({ value: "valid-token" });
    mockJwtVerify.mockResolvedValue({ payload: fakePayload });

    const session = await getSession();

    expect(session).toEqual(fakePayload);
  });

  test("verifies the token from the auth-token cookie", async () => {
    mockCookieGet.mockReturnValue({ value: "some-token" });
    mockJwtVerify.mockResolvedValue({ payload: fakePayload });

    await getSession();

    expect(mockJwtVerify).toHaveBeenCalledWith("some-token", expect.anything());
  });

  test("returns null when jwtVerify throws", async () => {
    mockCookieGet.mockReturnValue({ value: "invalid-token" });
    mockJwtVerify.mockRejectedValue(new Error("token expired"));

    const session = await getSession();

    expect(session).toBeNull();
  });
});
