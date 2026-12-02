import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app";
import { authHeader, createListing, createUser } from "./helpers";

describe("POST /api/offers", () => {
  it("sin token responde 401", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const listingId = await createListing(ana);

    const res = await request(app).post("/api/offers").send({ listingId, amount: 100 });

    expect(res.status).toBe(401);
  });

  it("el comprador es el del token aunque el body diga otro", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const luis = await createUser("Luis Martín", "luis@rastro.es");
    const listingId = await createListing(ana);

    const res = await request(app)
      .post("/api/offers")
      .set(authHeader(luis.token))
      .send({ listingId, amount: 100, buyerId: ana.id });

    expect(res.status).toBe(201);
    expect(res.body.buyer).toEqual({ id: luis.id, name: "Luis Martín" });
    expect(res.body.status).toBe("PENDING");
  });

  it("no se puede ofertar por un anuncio propio (403)", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const listingId = await createListing(ana);

    const res = await request(app)
      .post("/api/offers")
      .set(authHeader(ana.token))
      .send({ listingId, amount: 100 });

    expect(res.status).toBe(403);
  });

  it("no se puede ofertar por un anuncio vendido (409)", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const luis = await createUser("Luis Martín", "luis@rastro.es");
    const listingId = await createListing(ana, { status: "SOLD" });

    const res = await request(app)
      .post("/api/offers")
      .set(authHeader(luis.token))
      .send({ listingId, amount: 100 });

    expect(res.status).toBe(409);
  });

  it("rechaza una oferta negativa", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const luis = await createUser("Luis Martín", "luis@rastro.es");
    const listingId = await createListing(ana);

    const res = await request(app)
      .post("/api/offers")
      .set(authHeader(luis.token))
      .send({ listingId, amount: -5 });

    expect(res.status).toBe(400);
  });
});
