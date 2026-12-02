import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeEach } from "vitest";

// MongoDB de verdad, pero en memoria: se crea al empezar y desaparece al acabar.
// Así los tests no tocan ninguna base de datos real.
const mongo = await MongoMemoryServer.create();

// Estas variables tienen que existir ANTES de importar el código de la API,
// porque db.ts y auth.ts las leen al cargarse. Por eso el import va después (con await import).
process.env.MONGODB_URI = mongo.getUri();
process.env.JWT_SECRET = "clave-solo-para-tests";

const { connectDb, closeDb, getDb } = await import("../src/db");
await connectDb();

// Cada test empieza con la base de datos vacía: así no dependen unos de otros
beforeEach(async () => {
  await getDb().dropDatabase();
});

afterAll(async () => {
  await closeDb();
  await mongo.stop();
});
