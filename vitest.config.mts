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
      // Mínimo de cobertura: si baja de aquí, npm run test:cov (y la CI) fallan.
      // Un poco por debajo de lo que hay ahora (~81 % de líneas, ~68 % de ramas)
      thresholds: { lines: 75, statements: 75, functions: 75, branches: 60 },
    },
  },
});
