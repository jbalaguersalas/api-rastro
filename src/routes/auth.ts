import bcrypt from "bcryptjs";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { createToken } from "../auth";
import { usersCollection } from "../db";
import { loginSchema, validationError } from "../schemas";

const router = Router();

// Como mucho 10 intentos de login cada 15 minutos por IP.
// Así nadie puede probar miles de contraseñas seguidas (ataque de fuerza bruta).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: "Demasiados intentos. Prueba de nuevo en unos minutos." },
});

// El mismo mensaje si falla el email o la contraseña:
// así nadie puede averiguar qué emails están registrados
const WRONG_LOGIN_MESSAGE = "Email o contraseña incorrectos";

router.post("/login", loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationError(parsed.error));
    return;
  }
  const { email, password } = parsed.data;

  // $eq: el email se compara siempre como valor, nunca como operador de MongoDB
  const user = await usersCollection().findOne({ email: { $eq: email } });
  if (!user?.passwordHash) {
    res.status(401).json({ error: WRONG_LOGIN_MESSAGE });
    return;
  }

  // Solo guardamos la contraseña cifrada: bcrypt cifra la que llega y compara los resultados
  const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordCorrect) {
    res.status(401).json({ error: WRONG_LOGIN_MESSAGE });
    return;
  }

  const authUser = { id: user._id.toString(), name: user.name };
  res.json({ token: createToken(authUser), user: authUser });
});

export default router;
