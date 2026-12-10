# API de Rastro

Práctica del bootcamp de Full Stack de The Bridge.

## Qué he hecho

Rastro es una app inventada para comprar y vender cosas de segunda mano, parecida a Wallapop.

He hecho la API con Express y TypeScript. Recibe las peticiones, lee o guarda los datos en MongoDB (usuarios, anuncios y ofertas) y contesta en JSON.

## Qué se puede hacer

Sin iniciar sesión:

- Ver todos los anuncios.
- Buscar anuncios por categoría, ciudad o precio máximo.
- Abrir un anuncio y ver toda su información. Cada vez que alguien lo abre, se le suma una visita.

Con sesión iniciada (`POST /api/auth/login` devuelve un token JWT):

- Publicar un anuncio nuevo. El vendedor es quien ha iniciado sesión.
- Hacer una oferta por un anuncio de otra persona.
- Solo el vendedor puede cambiar el precio, borrar su anuncio y ver las ofertas que tiene.

## Seguridad

- **Login con JWT**: el token va en la cabecera `Authorization: Bearer <token>` y caduca a las 8 horas. Las contraseñas se guardan cifradas con bcrypt.
- **Permisos**: el vendedor y el comprador salen del token, no de lo que manda el cliente. Si intentas tocar el anuncio de otra persona, la API responde 403.
- **Zod** valida todo lo que llega: tipos, longitudes máximas y campos que sobran.
- **Helmet** añade cabeceras de seguridad.
- **Límite de peticiones**: 200 cada 15 minutos por IP, y solo 10 intentos de login.

### Cuentas de prueba

Todos los usuarios de los datos de ejemplo tienen la contraseña `rastro1234` (por ejemplo, `ana@rastro.es`). Para ponérsela a una base de datos nueva:

```bash
npm run set-demo-passwords
```

Hace falta `JWT_SECRET` en el `.env` (mira `.env.example`).

Como estas cuentas son públicas, los anuncios de ejemplo llevan `protected: true`: se pueden ver y recibir ofertas, pero nadie puede cambiarlos ni borrarlos (la API responde 403). Los anuncios nuevos funcionan como siempre. Para marcar los anuncios de los usuarios de ejemplo:

```bash
npm run protect-demo-listings
```

## Tests

```bash
npm test          # los tests
npm run test:cov  # los tests y cuánto código cubren (alrededor del 80 %)
```

23 tests con **Vitest** y **Supertest** que hacen peticiones de verdad a la API contra una MongoDB en memoria (`mongodb-memory-server`), así que no tocan ninguna base de datos real. Comprueban sobre todo la seguridad: sin token se responde 401, un usuario no puede cambiar, borrar ni ver las ofertas del anuncio de otro (403), los anuncios de demostración no se pueden tocar, el vendedor y el comprador salen del token aunque el body diga otra cosa, y el login da el mismo error si falla el email o la contraseña. GitHub Actions los ejecuta en cada pull request.

## Qué pasa cuando algo sale mal

Cuando algo falla, la API contesta con un error y un mensaje. Por ejemplo:

- Si alguien pone "barato" en el precio en vez de un número, le avisa de que eso no vale.
- Si alguien busca un anuncio que no existe, le dice que no existe.
- Si alguien quiere hacer una oferta por algo que ya está vendido, le dice que ya no se puede.
- Si la base de datos está apagada, avisa de que hay un error, pero sin enseñar detalles internos.

## Cómo he trabajado

- La rama `main` está protegida: no se puede subir nada directamente.
- Cada parte la he hecho en su propia rama.
- Cuando una parte funcionaba, abría un pull request.
- Antes de mezclarlo, GitHub Actions pasa el lint. Si falla, no deja mezclar.

La práctica tenía 7 partes:

0. Preparar la revisión automática y proteger la versión principal.
1. Conectar la API con la base de datos.
2. Ver los anuncios.
3. Buscar anuncios.
4. Publicar anuncios.
5. Cambiar el precio y borrar anuncios.
6. Hacer ofertas.

Las respuestas a las preguntas de la práctica están en [`respuestas.md`](respuestas.md).

## Con qué lo he hecho

- **Express**: para montar la API.
- **TypeScript**: el lenguaje en el que está escrito el código.
- **MongoDB**: la base de datos.
- **Docker**: para tener la base de datos funcionando en mi ordenador.
- **GitHub Actions**: la revisión automática del código.
