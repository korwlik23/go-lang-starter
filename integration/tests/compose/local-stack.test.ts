import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const parseEnv = (file: string): Record<string, string> =>
  Object.fromEntries(
    readFileSync(resolve(process.cwd(), file), "utf8")
      .split(/\r?\n/)
      .filter((line) => line.includes("=") && !line.startsWith("#"))
      .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
  );

describe("C4 local Compose contract", () => {
  const source = readFileSync(resolve(process.cwd(), "compose.dev.yml"), "utf8");
  const apiEnvironment = readFileSync(
    resolve(process.cwd(), "api", ".env.example"),
    "utf8",
  );
  const compose = parse(source) as {
    services: Record<string, Record<string, unknown>>;
    networks: Record<string, Record<string, unknown>>;
  };

  it("offers isolated PostgreSQL and MariaDB profiles", () => {
    expect(compose.services.postgres.profiles).toEqual(["postgres"]);
    expect(compose.services.mariadb.profiles).toEqual(["mariadb"]);
    expect(compose.services["api-postgres"].profiles).toEqual(["postgres"]);
    expect(compose.services["api-mariadb"].profiles).toEqual(["mariadb"]);
    expect(compose.networks.database.internal).toBe(true);
  });

  it("runs migrations then seed before each matching API and avoids fixed names", () => {
    for (const profile of ["postgres", "mariadb"]) {
      expect(compose.services[`seed-${profile}`].depends_on).toHaveProperty(
        `migrate-${profile}.condition`,
        "service_completed_successfully",
      );
      expect(compose.services[`api-${profile}`].depends_on).toHaveProperty(
        `seed-${profile}.condition`,
        "service_completed_successfully",
      );
    }
    expect(source).not.toContain("container_name:");
  });

  it("keeps Redis and optional modules out of the default stack", () => {
    const full = parseEnv(".env.full.example");
    expect(compose.services.redis.profiles).toEqual(["full"]);
    for (const [name, service] of Object.entries(compose.services)) {
      expect(service.depends_on ?? {}, name).not.toHaveProperty("redis");
    }
    for (const database of ["postgres", "mariadb"]) {
      const api = compose.services[`api-${database}`].environment as Record<string, string>;
      expect(api).toMatchObject({
        REDIS_ENABLED: "${REDIS_ENABLED:-false}",
        SESSION_STORE: "${SESSION_STORE:-database}",
        CACHE_STORE: "${CACHE_STORE:-memory}",
        RATE_LIMIT_STORE: "${RATE_LIMIT_STORE:-memory}",
      });
      expect(Object.keys(full).filter((key) => !(key in api))).toEqual([]);
      // The API refuses to start when migrate ran with other modules.
      for (const step of ["migrate", "seed", "api"]) {
        expect(compose.services[`${step}-${database}`].environment).toMatchObject({
          MODULES_ENABLED: "${MODULES_ENABLED:-}",
        });
      }
    }
  });

  it("turns on every optional module in the full profile", () => {
    const registry = readFileSync(resolve(process.cwd(), "api/internal/app/modules.go"), "utf8");
    const optional = [...registry.matchAll(/internal\/modules\/(\w+)"/g)]
      .map((match) => match[1])
      .filter((id) =>
        readFileSync(resolve(process.cwd(), `api/internal/modules/${id}/manifest.go`), "utf8")
          .includes("modular.TierOptional"),
      );
    expect(optional.length).toBeGreaterThan(0);
    expect(parseEnv(".env.full.example").MODULES_ENABLED.split(",").sort()).toEqual(optional.sort());
  });

  it("keeps the local Admin origin aligned with API CORS and CSRF config", () => {
    expect(apiEnvironment).toContain("ADMIN_ORIGIN=http://127.0.0.1:5173");
    expect(apiEnvironment).toContain(
      "CORS_ALLOWED_ORIGINS=http://127.0.0.1:5173",
    );
    expect(compose.services.admin.environment).toMatchObject({
      PUBLIC_API_BASE_URL: "http://127.0.0.1:8080/api/v1",
      PUBLIC_SITE_URL: "http://127.0.0.1:4321",
    });
  });

  it("keeps the media and mail roots writable in read-only API containers", () => {
    for (const serviceName of ["api-postgres", "api-mariadb"]) {
      expect(compose.services[serviceName].environment).toMatchObject({
        MEDIA_STORAGE_ROOT: "/tmp/media",
        MAIL_LOCAL_ROOT: "/tmp/mail",
      });
    }
  });

  it("hardens long-running application containers", () => {
    for (const serviceName of ["api-postgres", "api-mariadb", "admin", "site", "redis"]) {
      const service = compose.services[serviceName];
      expect(service.read_only, serviceName).toBe(true);
      expect(service.cap_drop, serviceName).toContain("ALL");
      expect(service.security_opt, serviceName).toContain(
        "no-new-privileges:true",
      );
    }
  });
});
