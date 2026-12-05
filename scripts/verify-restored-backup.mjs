import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const [snapshotFile, databaseFile] = process.argv.slice(2);

if (!snapshotFile || !databaseFile) {
  throw new Error("Provide the restored snapshot metadata and SQLite paths.");
}

const snapshots = JSON.parse(readFileSync(snapshotFile, "utf8"));
const snapshotTime = Date.parse(snapshots[0]?.time ?? "");
const maxSnapshotAgeMs = 48 * 60 * 60 * 1000;

if (
  !Number.isFinite(snapshotTime) ||
  Date.now() - snapshotTime > maxSnapshotAgeMs
) {
  throw new Error(
    "The newest restic snapshot is missing or older than 48 hours."
  );
}

const database = new DatabaseSync(databaseFile, { readOnly: true });

try {
  const integrity = database.prepare("PRAGMA integrity_check").get();
  if (integrity?.integrity_check !== "ok") {
    throw new Error(
      "The restored GoatCounter database failed integrity_check."
    );
  }

  const tables = database
    .prepare(
      `SELECT name
       FROM sqlite_master
       WHERE type = 'table' AND name IN ('api_tokens', 'hit_stats')`
    )
    .all()
    .map((row) => row.name);

  if (!tables.includes("api_tokens") || !tables.includes("hit_stats")) {
    throw new Error(
      "The restored database is missing required GoatCounter tables."
    );
  }
} finally {
  database.close();
}

process.stdout.write(
  "Restored GoatCounter snapshot passed integrity checks.\n"
);
