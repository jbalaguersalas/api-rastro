// Marca como protegidos los anuncios de los usuarios de ejemplo, para que la cuenta demo
// (que es pública) no pueda cambiarlos ni borrarlos.
// Se ejecuta una vez a mano: npm run protect-demo-listings
// (usa el MONGODB_URI del .env, así que sirve tanto en local como con MongoDB Atlas)
import { connectDb, listingsCollection, usersCollection } from "../db";

const DEMO_EMAILS = [
  "ana@rastro.es",
  "luis@rastro.es",
  "marta@rastro.es",
  "hugo@rastro.es",
  "sara@rastro.es",
];

async function protectDemoListings() {
  await connectDb();

  // En cada anuncio, el vendedor se guarda con su id de usuario (seller.id)
  const demoUsers = await usersCollection()
    .find({ email: { $in: DEMO_EMAILS } })
    .toArray();
  const demoUserIds = demoUsers.map((user) => user._id);

  const result = await listingsCollection().updateMany(
    { "seller.id": { $in: demoUserIds } },
    { $set: { protected: true } },
  );

  console.log(
    `Listo: ${demoUsers.length} usuarios demo, ${result.modifiedCount} anuncios protegidos.`,
  );
  process.exit(0);
}

protectDemoListings();
