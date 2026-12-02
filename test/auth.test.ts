import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app";
import { createUser, PASSWORD } from "./helpers";

describe("POST /api/auth/login", () => {
  it("con email y contraseña correctos devuelve un token y el usuario", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@rastro.es", password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({ id: ana.id, name: "Ana García" });
  });

  it("acepta el email con mayúsculas o espacios", async () => {
    await createUser("Ana García", "ana@rastro.es");

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: " ANA@rastro.es ", password: PASSWORD });

    expect(res.status).toBe(200);
  });

  it("da el mismo error si falla la contraseña o si el email no existe", async () => {
    await createUser("Ana García", "ana@rastro.es");

    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@rastro.es", password: "mala" });
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nadie@rastro.es", password: PASSWORD });

    // Mismo código y mismo mensaje: así nadie puede averiguar qué emails existen
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it("rechaza un objeto en el email (inyección NoSQL)", async () => {
    await createUser("Ana García", "ana@rastro.es");

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: { $ne: null }, password: PASSWORD });

    expect(res.status).toBe(400);
  });
});
