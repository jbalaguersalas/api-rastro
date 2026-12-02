import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { createToken } from "../src/auth";
import { listingsCollection, usersCollection } from "../src/db";
import type { Listing } from "../src/types";

export const PASSWORD = "rastro1234";

// Crea un usuario con contraseña y devuelve su id y su token
export async function createUser(name: string, email: string) {
  const passwordHash = await bcrypt.hash(PASSWORD, 4); // 4 vueltas: en los tests da igual que sea rápido
  const { insertedId } = await usersCollection().insertOne({
    name,
    email,
    city: "Valencia",
    joinedAt: new Date(),
    favorites: [],
    ratingAverage: 0,
    ratingCount: 0,
    passwordHash,
  });
  const id = insertedId.toString();
  return { id, name, token: createToken({ id, name }) };
}

// Crea un anuncio de ese vendedor directamente en la base de datos y devuelve su id
export async function createListing(
  seller: { id: string; name: string },
  changes: Partial<Listing> = {},
) {
  const { insertedId } = await listingsCollection().insertOne({
    title: "Bicicleta de paseo",
    description: "Poco uso",
    price: 120,
    category: "Sports",
    status: "AVAILABLE",
    city: "Valencia",
    publishedAt: new Date(),
    views: 0,
    seller: { id: new ObjectId(seller.id), name: seller.name },
    photos: [],
    attributes: {},
    ...changes,
  });
  return insertedId.toString();
}

// La cabecera que manda la web cuando hay sesión
export function authHeader(token: string) {
  return { Authorization: `Bearer ${token}` };
}
