import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Antes de cada archivo de tests: base de datos en memoria y variables de entorno
    setupFiles: ["test/setup.ts"],
    // La primera vez se descarga MongoDB para la base de datos en memoria: puede tardar
    hookTimeout: 120_000,
  },
});
