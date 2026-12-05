import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

// In-memory stand-in for the Prisma user table, so HTTP behaviour can be tested without a database.
const users: Record<string, unknown>[] = [];
vi.mock("../src/prisma", () => ({
  prisma: {
    user: {
      findUnique: async ({ where }: { where: { id?: string; email?: string } }) =>
        users.find((u) => (where.id ? u.id === where.id : u.email === where.email)) ?? null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        if (users.some((u) => u.email === data.email)) throw Object.assign(new Error("dup"), { code: "P2002" });
        const u = { id: `u${users.length + 1}`, avatar: null, ...data };
        users.push(u);
        return u;
      },
    },
  },
}));

import { createApp } from "../src/app";
const app = createApp();

beforeEach(() => {
  users.length = 0;
});

const creds = { name: "Amina", email: "Amina@Example.com", password: "Password123!" };

describe("auth", () => {
  it("registers, returns a token, and never leaks the password", async () => {
    const res = await request(app).post("/auth/register").send(creds);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({ id: "u1", email: "amina@example.com", name: "Amina", avatar: null });
    expect(JSON.stringify(res.body)).not.toContain("password");
    expect(users[0].password).not.toBe(creds.password); // stored hashed
  });

  it("rejects invalid input with field-level messages", async () => {
    const res = await request(app).post("/auth/register").send({ name: "", email: "nope", password: "short" });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(["email", "name", "password"]);
  });

  it("returns 409 for a duplicate email", async () => {
    await request(app).post("/auth/register").send(creds);
    const res = await request(app).post("/auth/register").send(creds);
    expect(res.status).toBe(409);
    expect(res.body.fields.email).toMatch(/already exists/);
  });

  it("login: 401 on wrong password and unknown email, 200 on success", async () => {
    await request(app).post("/auth/register").send(creds);
    const bad = await request(app).post("/auth/login").send({ email: creds.email, password: "wrong-password" });
    const unknown = await request(app).post("/auth/login").send({ email: "who@example.com", password: "Password123!" });
    expect(bad.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body.message).toBe(bad.body.message); // doesn't reveal which emails exist
    const ok = await request(app).post("/auth/login").send({ email: creds.email, password: creds.password });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toEqual(expect.any(String));
  });

  it("/auth/me requires a valid token", async () => {
    expect((await request(app).get("/auth/me")).status).toBe(401);
    expect((await request(app).get("/auth/me").set("Authorization", "Bearer garbage")).status).toBe(401);
    const { body } = await request(app).post("/auth/register").send(creds);
    const me = await request(app).get("/auth/me").set("Authorization", `Bearer ${body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe("amina@example.com");
  });
});

describe("protected routes and validation", () => {
  it.each(["/actions", "/resources", "/bookmarks", "/stats/summary"])("%s returns 401 without a token", async (path) => {
    expect((await request(app).get(path)).status).toBe(401);
  });

  it("validates action input before touching the database", async () => {
    const { body } = await request(app).post("/auth/register").send(creds);
    const auth = { Authorization: `Bearer ${body.token}` };
    const bad = await request(app).post("/actions").set(auth).send({
      title: "", category: "FLYING", impactScore: -1, date: "2999-01-01",
    });
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body.fields).sort()).toEqual(["category", "date", "impactScore", "title"]);
    const badScope = await request(app).get("/stats/summary?scope=everyone").set(auth);
    expect(badScope.status).toBe(400);
  });

  it("unknown routes and bad JSON return JSON errors", async () => {
    expect((await request(app).get("/nope")).status).toBe(404);
    const res = await request(app).post("/auth/login").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
  });

  it("health check", async () => {
    expect((await request(app).get("/health")).body).toEqual({ status: "ok" });
  });
});
