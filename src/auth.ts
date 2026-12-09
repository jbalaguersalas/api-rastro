import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

// Clave con la que se firman los tokens. Si alguien la conoce, puede fabricar tokens falsos:
// va en el .env (y en Render), nunca en el código.
const JWT_SECRET = process.env.JWT_SECRET ?? "";
if (!JWT_SECRET) {
  throw new Error("Falta JWT_SECRET en el archivo .env");
}

// El token caduca a las 8 horas: si alguien lo roba, no le sirve para siempre
const TOKEN_DURATION = "8h";

// Lo que guardamos dentro del token: quién es el usuario
export type AuthUser = {
  id: string;
  name: string;
};

export function createToken(user: AuthUser) {
  return jwt.sign({ name: user.name }, JWT_SECRET, { subject: user.id, expiresIn: TOKEN_DURATION });
}

// Deja pasar solo si la petición trae un token válido
// en la cabecera "Authorization: Bearer <token>"
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice("Bearer ".length) : "";

  try {
    // verify lanza un error si la firma es falsa o el token ha caducado
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload;
    const user: AuthUser = { id: String(payload.sub), name: String(payload.name) };
    res.locals.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Tienes que iniciar sesión" });
  }
}

// El usuario que ha guardado requireAuth (solo existe en las rutas que pasan por él)
export function currentUser(res: Response): AuthUser {
  return res.locals.user;
}
