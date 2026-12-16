if (
  !["localhost", "127.0.0.1"].includes(process.env.PGHOST) ||
  process.env.PGDATABASE !== "sisabaik_dev" ||
  (process.env.PGSSL ?? "disable") !== "disable"
) {
  throw new Error(
    "Start lokal hanya diizinkan untuk database sisabaik_dev pada localhost dengan PGSSL=disable.",
  );
}

process.env.NODE_ENV = "production";
process.env.HOST = "127.0.0.1";
process.env.TRUST_PROXY_HOPS = "0";

await import("../server.js");
