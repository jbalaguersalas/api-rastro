import { Router } from "express";
import { ObjectId } from "mongodb";
import { currentUser, requireAuth } from "../auth";
import { listingsCollection, offersCollection } from "../db";
import { newOfferSchema, validationError } from "../schemas";
import type { Offer } from "../types";

const router = Router();

router.post("/", requireAuth, async (req, res) => {
  const parsed = newOfferSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationError(parsed.error));
    return;
  }
  const { listingId, amount } = parsed.data;
  const buyer = currentUser(res); // el comprador es quien ha iniciado sesión

  const listing = await listingsCollection().findOne({ _id: new ObjectId(listingId) });
  if (!listing) {
    res.status(400).json({ error: "El anuncio no existe" });
    return;
  }
  if (listing.seller.id.toString() === buyer.id) {
    res.status(403).json({ error: "No puedes ofertar por tu propio anuncio" });
    return;
  }
  if (listing.status !== "AVAILABLE") {
    res.status(409).json({ error: "El anuncio no está disponible" });
    return;
  }

  const offer: Offer = {
    amount,
    status: "PENDING",
    createdAt: new Date(),
    listing: { id: listing._id, title: listing.title, price: listing.price },
    buyer: { id: new ObjectId(buyer.id), name: buyer.name },
  };

  const result = await offersCollection().insertOne(offer);
  res.status(201).json({ _id: result.insertedId, ...offer });
});

export default router;
