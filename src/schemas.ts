import { ObjectId } from "mongodb";
import { z } from "zod";

// Mensajes de error de Zod en español
z.config(z.locales.es());

// Qué datos aceptamos en cada petición. Zod comprueba los tipos y los límites,
// y además borra los campos que no aparecen aquí (por ejemplo, "views", "status" o "protected").

const MAX_PRICE = 1_000_000;

const objectId = z.string().refine((value) => ObjectId.isValid(value), "No es un id válido");

// Nombre de atributo: letras, números, espacios, _ y -. Sin "$" ni ".", que MongoDB trata como operadores y rutas
const attributeName = z.string().regex(/^[\p{L}\p{N} _-]{1,50}$/u, "Nombre de atributo no válido");

// Texto obligatorio: se quitan los espacios de los lados y no puede quedar vacío
function requiredText(maxLength: number) {
  return z.string().trim().min(1).max(maxLength);
}

export const newListingSchema = z.object({
  title: requiredText(100),
  description: requiredText(2000),
  price: z.number().min(0).max(MAX_PRICE),
  category: requiredText(50),
  city: requiredText(60),
  // El vendedor no va aquí: es el usuario del token
  // Datos extra del anuncio (talla, color…): como mucho 20, de texto corto o número
  attributes: z
    .record(attributeName, z.union([z.string().max(100), z.number()]))
    .refine((attributes) => Object.keys(attributes).length <= 20, "Como mucho 20 atributos")
    .default({}),
});

export const priceChangeSchema = z.object({
  price: z.number().min(0).max(MAX_PRICE),
});

// El comprador no va aquí: es el usuario del token
export const newOfferSchema = z.object({
  listingId: objectId,
  amount: z.number().positive().max(MAX_PRICE),
});

// bcrypt solo usa los primeros 72 bytes de la contraseña: no dejamos pasar más
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(100),
  password: z.string().min(1).max(72),
});

// Convierte los errores de Zod en la respuesta que mandamos al cliente
export function validationError(error: z.ZodError) {
  return { error: z.prettifyError(error) };
}
