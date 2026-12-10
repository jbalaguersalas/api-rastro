import jwt from "jsonwebtoken";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app";
import { authHeader, createListing, createUser } from "./helpers";

const newListing = {
  title: "Mesa de roble",
  description: "Para 6 personas",
  price: 200,
  category: "Furniture",
  city: "Madrid",
};

describe("GET /api/listings", () => {
  it("cualquiera puede ver los anuncios sin iniciar sesión", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    await createListing(ana);

    const res = await request(app).get("/api/listings");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

describe("POST /api/listings", () => {
  it("sin token responde 401", async () => {
    const res = await request(app).post("/api/listings").send(newListing);

    expect(res.status).toBe(401);
  });

  it("con un token firmado con otra clave responde 401", async () => {
    const fakeToken = jwt.sign({ name: "Ana" }, "otra-clave", {
      subject: "660000000000000000000001",
    });

    const res = await request(app)
      .post("/api/listings")
      .set(authHeader(fakeToken))
      .send(newListing);

    expect(res.status).toBe(401);
  });

  it("el vendedor es el del token aunque el body diga otro", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const luis = await createUser("Luis Martín", "luis@rastro.es");

    const res = await request(app)
      .post("/api/listings")
      .set(authHeader(ana.token))
      .send({ ...newListing, sellerId: luis.id, views: 9999, status: "SOLD" });

    expect(res.status).toBe(201);
    expect(res.body.seller).toEqual({ id: ana.id, name: "Ana García" });
    // Los campos que pone la API no se pueden colar desde el body
    expect(res.body.views).toBe(0);
    expect(res.body.status).toBe("AVAILABLE");
  });

  it("rechaza un título de más de 100 caracteres", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");

    const res = await request(app)
      .post("/api/listings")
      .set(authHeader(ana.token))
      .send({ ...newListing, title: "a".repeat(101) });

    expect(res.status).toBe(400);
  });

  it("rechaza atributos con nombres que MongoDB interpreta ($ o .)", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");

    const res = await request(app)
      .post("/api/listings")
      .set(authHeader(ana.token))
      .send({ ...newListing, attributes: { $where: "1", "a.b": "x" } });

    expect(res.status).toBe(400);
  });
});

describe("PATCH y DELETE /api/listings/:id", () => {
  it("otro usuario no puede cambiar el precio (403)", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const luis = await createUser("Luis Martín", "luis@rastro.es");
    const listingId = await createListing(ana);

    const res = await request(app)
      .patch(`/api/listings/${listingId}`)
      .set(authHeader(luis.token))
      .send({ price: 1 });

    expect(res.status).toBe(403);
  });

  it("el vendedor sí puede cambiar el precio", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const listingId = await createListing(ana);

    const res = await request(app)
      .patch(`/api/listings/${listingId}`)
      .set(authHeader(ana.token))
      .send({ price: 90 });

    expect(res.status).toBe(200);
    expect(res.body.price).toBe(90);
  });

  it("otro usuario no puede borrar el anuncio (403) y el anuncio sigue ahí", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const luis = await createUser("Luis Martín", "luis@rastro.es");
    const listingId = await createListing(ana);

    const res = await request(app).delete(`/api/listings/${listingId}`).set(authHeader(luis.token));

    expect(res.status).toBe(403);
    const stillThere = await request(app).get(`/api/listings/${listingId}`);
    expect(stillThere.status).toBe(200);
  });

  it("el vendedor sí puede borrarlo", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const listingId = await createListing(ana);

    const res = await request(app).delete(`/api/listings/${listingId}`).set(authHeader(ana.token));

    expect(res.status).toBe(204);
    const gone = await request(app).get(`/api/listings/${listingId}`);
    expect(gone.status).toBe(404);
  });
});

describe("anuncios de demostración (protected)", () => {
  it("ni su vendedor puede cambiarles el precio (403) y siguen igual", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const listingId = await createListing(ana, { protected: true });

    const res = await request(app)
      .patch(`/api/listings/${listingId}`)
      .set(authHeader(ana.token))
      .send({ price: 1 });

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/demostración/);
    const listing = await request(app).get(`/api/listings/${listingId}`);
    expect(listing.body.price).toBe(120);
  });

  it("ni su vendedor puede borrarlos (403) y siguen ahí", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const listingId = await createListing(ana, { protected: true });

    const res = await request(app).delete(`/api/listings/${listingId}`).set(authHeader(ana.token));

    expect(res.status).toBe(403);
    const stillThere = await request(app).get(`/api/listings/${listingId}`);
    expect(stillThere.status).toBe(200);
  });

  it("no se puede poner protected desde el body", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");

    const created = await request(app)
      .post("/api/listings")
      .set(authHeader(ana.token))
      .send({ ...newListing, protected: true });
    const changed = await request(app)
      .patch(`/api/listings/${created.body._id}`)
      .set(authHeader(ana.token))
      .send({ price: 150, protected: true });

    expect(created.status).toBe(201);
    expect(created.body.protected).toBeUndefined();
    expect(changed.status).toBe(200);
    expect(changed.body.protected).toBeUndefined();
  });
});

describe("GET /api/listings/:id/offers", () => {
  it("solo el vendedor ve las ofertas de su anuncio", async () => {
    const ana = await createUser("Ana García", "ana@rastro.es");
    const luis = await createUser("Luis Martín", "luis@rastro.es");
    const listingId = await createListing(ana);

    const asLuis = await request(app)
      .get(`/api/listings/${listingId}/offers`)
      .set(authHeader(luis.token));
    const asAna = await request(app)
      .get(`/api/listings/${listingId}/offers`)
      .set(authHeader(ana.token));

    expect(asLuis.status).toBe(403);
    expect(asAna.status).toBe(200);
  });
});
