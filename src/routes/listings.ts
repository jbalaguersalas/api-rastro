import { Router } from "express";
import type { Response } from "express";
import { ObjectId } from "mongodb";
import type { Filter } from "mongodb";
import { currentUser, requireAuth } from "../auth";
import { listingsCollection, offersCollection } from "../db";
import { newListingSchema, priceChangeSchema, validationError } from "../schemas";
import type { Listing } from "../types";

const router = Router();

const LIST_FIELDS = { title: 1, price: 1, category: 1, city: 1, status: 1 };
const MAX_RESULTS = 100;

// La cuenta demo es pública: sin esto, cualquiera podría borrar de verdad los anuncios de ejemplo
const PROTECTED_ERROR = "Este anuncio es de demostración y no se puede modificar ni borrar";

router.get("/", async (req, res) => {
  const filter: Filter<Listing> = {};

  if (typeof req.query.category === "string") {
    filter.category = req.query.category;
  }

  if (typeof req.query.city === "string") {
    filter.city = req.query.city;
  }

  if (req.query.maxPrice !== undefined) {
    const maxPrice = Number(req.query.maxPrice);
    if (Number.isNaN(maxPrice)) {
      res.status(400).json({ error: "maxPrice tiene que ser un número" });
      return;
    }
    filter.price = { $lte: maxPrice };
  }

  const listings = await listingsCollection()
    .find(filter)
    .project(LIST_FIELDS)
    .sort({ publishedAt: -1 })
    .limit(MAX_RESULTS)
    .toArray();

  res.json(listings);
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    res.status(400).json({ error: "El id no tiene un formato válido" });
    return;
  }

  const listing = await listingsCollection().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $inc: { views: 1 } },
    { returnDocument: "after" },
  );

  if (!listing) {
    res.status(404).json({ error: "No existe ese anuncio" });
    return;
  }

  res.json(listing);
});

router.post("/", requireAuth, async (req, res) => {
  const parsed = newListingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationError(parsed.error));
    return;
  }
  const body = parsed.data;
  const seller = currentUser(res); // el vendedor es quien ha iniciado sesión

  const newListing: Listing = {
    title: body.title,
    description: body.description,
    price: body.price,
    category: body.category,
    status: "AVAILABLE",
    city: body.city,
    publishedAt: new Date(),
    views: 0,
    seller: { id: new ObjectId(seller.id), name: seller.name },
    photos: [],
    attributes: body.attributes,
  };

  const result = await listingsCollection().insertOne(newListing);

  res.status(201).json({ _id: result.insertedId, ...newListing });
});

// Busca el anuncio y comprueba que es del usuario que ha iniciado sesión.
// Si algo falla, responde con el error y devuelve null.
async function findOwnListing(id: unknown, res: Response) {
  if (typeof id !== "string" || !ObjectId.isValid(id)) {
    res.status(400).json({ error: "El id no tiene un formato válido" });
    return null;
  }

  const listing = await listingsCollection().findOne({ _id: new ObjectId(id) });
  if (!listing) {
    res.status(404).json({ error: "No existe ese anuncio" });
    return null;
  }

  // 403: sabemos quién eres, pero este anuncio no es tuyo
  if (listing.seller.id.toString() !== currentUser(res).id) {
    res.status(403).json({ error: "Solo el vendedor puede hacer esto" });
    return null;
  }

  return listing;
}

router.patch("/:id", requireAuth, async (req, res) => {
  const listing = await findOwnListing(req.params.id, res);
  if (!listing) return;

  if (listing.protected) {
    res.status(403).json({ error: PROTECTED_ERROR });
    return;
  }

  const parsed = priceChangeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationError(parsed.error));
    return;
  }

  const updated = await listingsCollection().findOneAndUpdate(
    { _id: listing._id },
    { $set: { price: parsed.data.price } },
    { returnDocument: "after" },
  );

  res.json(updated);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const listing = await findOwnListing(req.params.id, res);
  if (!listing) return;

  if (listing.protected) {
    res.status(403).json({ error: PROTECTED_ERROR });
    return;
  }

  await listingsCollection().deleteOne({ _id: listing._id });
  res.status(204).end();
});

// Las ofertas de un anuncio (con el nombre de cada comprador) solo las ve su vendedor
router.get("/:id/offers", requireAuth, async (req, res) => {
  const listing = await findOwnListing(req.params.id, res);
  if (!listing) return;

  const offers = await offersCollection().find({ "listing.id": listing._id }).toArray();
  res.json(offers);
});

export default router;
