import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

type Service = {
  image?: string;
  build?: unknown;
  user?: string;
  privileged?: boolean;
  read_only?: boolean;
  cap_drop?: string[];
  cap_add?: string[];
  security_opt?: string[];
  volumes?: string[];
  network_mode?: string;
  pid?: string;
};

const read = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");
const services = (file: string) =>
  Object.entries((parse(read(file), { merge: true }) as { services: Record<string, Service> }).services);

// Third-party databases start as root to prepare their data folder, then step down.
const databases = ["postgres", "mariadb"];

const composeFiles = [
  "compose.dev.yml",
  ...["api", "admin", "site"].map((child) => `${child}/deploy/infra-stack/docker-compose.yml`),
];

describe("containers run with as little power as possible", () => {
  for (const file of composeFiles) {
    it.each(services(file))(`${file}: %s`, (name, service) => {
      expect(service.privileged ?? false).toBe(false);
      expect(service.security_opt).toContain("no-new-privileges:true");
      expect(service.cap_add ?? []).toEqual([]);
      expect(service.network_mode).toBeUndefined();
      expect(service.pid).toBeUndefined();
      expect((service.volumes ?? []).filter((volume) => volume.includes("docker.sock"))).toEqual([]);
      if (databases.includes(name)) return;
      expect(service.read_only).toBe(true);
      expect(service.cap_drop).toEqual(["ALL"]);
      expect(service.user ?? "image default").not.toMatch(/^(0|root)\b/);
    });
  }

  it.each(["api", "admin", "site"])("the %s image ends as a numbered user that is not root", (child) => {
    const users = [...read(`${child}/Dockerfile`).matchAll(/^USER\s+(\S+)/gm)].map((match) => match[1]);
    expect(users.at(-1)).toMatch(/^[1-9]\d*:[1-9]\d*$/);
    // Nothing after the last USER may start another stage, which would begin as root again.
    const source = read(`${child}/Dockerfile`);
    expect(source.lastIndexOf("\nUSER ")).toBeGreaterThan(source.lastIndexOf("\nFROM "));
  });
});
