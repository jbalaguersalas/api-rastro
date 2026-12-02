import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Antes de cada archivo de tests: base de datos en memoria y variables de entorno
    setupFiles: ["test/setup.ts"],
    // La primera vez se descarga MongoDB para la base de datos en memoria: puede tardar
    hookTimeout: 120_000,
    // Cobertura (npm run test:cov): cuenta todo src. index.ts solo arranca el servidor
    // y el script de contraseñas se ejecuta a mano, así que no se miden
    coverage: {
      include: ["src/**/*.ts"],
      exclude: ["src/index.ts", "src/scripts/**"],
      reporter: ["text-summary", "text"],
    },
  },
});
