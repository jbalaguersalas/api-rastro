// Pone una contraseña de prueba a los usuarios que todavía no tienen.
// Se ejecuta a mano: npm run set-demo-passwords (usa el MONGODB_URI del .env, local o Atlas)
import bcrypt from "bcryptjs";
import { connectDb, usersCollection } from "../db";

// Es una demo: la contraseña está en el README para que cualquiera pueda probar la web
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "rastro1234";

async function setDemoPasswords() {
  await connectDb();

  const users = await usersCollection()
    .find({ passwordHash: { $exists: false } })
    .toArray();

  for (const user of users) {
    // 10 = vueltas que da bcrypt al cifrar: más vueltas, más lento de romper
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    await usersCollection().updateOne({ _id: user._id }, { $set: { passwordHash } });
    console.log(`Contraseña puesta a ${user.name} (${user.email})`);
  }

  console.log(`Listo: ${users.length} usuarios actualizados.`);
  process.exit(0);
}

setDemoPasswords();
