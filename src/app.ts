import express from "express";
import type { NextFunction, Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { getDb } from "./db";
import authRouter from "./routes/auth";
import listingsRouter from "./routes/listings";
import offersRouter from "./routes/offers";

// La app de Express: middlewares y rutas. Se arranca en index.ts;
// los tests la importan directamente sin abrir ningún puerto.
export const app = express();

// Render pasa las peticiones por un proxy. Así Express ve la IP real de cada usuario,
// que es la que usa el límite de peticiones de más abajo.
app.set("trust proxy", 1);

// Helmet añade cabeceras de seguridad y quita "X-Powered-By: Express",
// que le decía a un atacante qué servidor usamos.
// "cross-origin" deja que el portfolio despierte la API con fetch en modo no-cors.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// Apunta cada petición en la consola (en los tests no, para no llenar la salida)
app.use((req, _res, next) => {
  if (process.env.NODE_ENV !== "test") console.log(`${req.method} ${req.url}`);
  next();
});

// CORS: solo la web de React puede llamar a la API desde el navegador
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization"); // con el token
  if (req.method === "OPTIONS") {
    res.sendStatus(204); // el navegador pregunta antes de la petición de verdad: le decimos que sí
    return;
  }
  next();
});

// Cada IP puede hacer como mucho 200 peticiones cada 15 minutos.
// Frena a quien intente llenar la base de datos o inflar las visitas de un anuncio.
// Va después de CORS para que la web de React pueda leer el mensaje de error.
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    message: { error: "Demasiadas peticiones. Prueba de nuevo en unos minutos." },
  }),
);

// Como mucho 10 KB por body: un anuncio cabe de sobra y nadie puede mandar megas de basura
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", async (_req, res) => {
  await getDb().command({ ping: 1 });
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/listings", listingsRouter);
app.use("/api/offers", offersRouter);

// Si ninguna ruta de arriba coincide
app.use((req, res) => {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.url}` });
});

// Express salta aquí cuando algo lanza un error. Necesita los 4 parámetros para reconocerlo
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: "El body no es un JSON válido" });
    return;
  }

  if (isBodyTooLarge(err)) {
    res.status(413).json({ error: "El body es demasiado grande" });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
});

// express.json() avisa con un error de tipo "entity.too.large" si el body pasa del límite
function isBodyTooLarge(err: unknown) {
  return (
    typeof err === "object" && err !== null && "type" in err && err.type === "entity.too.large"
  );
}
