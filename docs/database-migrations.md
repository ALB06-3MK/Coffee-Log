# IndexedDB schema changes

Coffee Log declares IndexedDB version 1 in [src/db.ts](../src/db.ts). IndexedDB and the export format have independent versions.

1. Keep the version 1 declaration. Add a higher `db.version(n).stores({...})` declaration for changed stores and list every index each changed store should retain.
2. If existing rows need a transformation, add `.upgrade(transaction => ...)` to that version. Read and write through the supplied transaction, return its promise, and let failures abort the upgrade. Keep record IDs and references stable.
3. Make fresh writes use the new shape. Dexie creates the latest schema directly on fresh installs, so test that path alongside upgrades from an existing database.
4. Keep `parseBackup` compatible with v1 JSON. Add an explicit backup-format migration if the serialized shape changes.
5. Exercise the actual upgrade from a populated older database. Check saved recipe data, bean photos, grinders, preferences, and any new indexes. Run the app checks and verify an upgrade in a local browser profile before release.

[src/db.test.tsx](../src/db.test.tsx) exercises a test-only version 2 that adds a grinder index and normalizes brew timestamps in the upgrade transaction. It starts from the app's version 1 database and verifies the upgraded rows against a known v1 journal. Adapt that test to the actual migration when a new production schema ships. [Dexie database versioning](https://dexie.org/docs/Tutorial/Design#database-versioning)
