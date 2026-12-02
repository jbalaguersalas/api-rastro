import { app } from "./app";
import { connectDb } from "./db";

const PORT = process.env.PORT ?? 3000; // Render pone su propio puerto en PORT

async function start() {
  await connectDb();

  app.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`);
  });
}

start();
