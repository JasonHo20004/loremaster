# ADR 0006: Production PostgreSQL backup and restore

Status: Proposed for S11 | Date: 2026-11-05, revised 2026-11-30

Requires the repository owner's acceptance and an adversarial review record
before implementation (recovery change, per the [ADR index](README.md)).

Revision note: the 2026-11-05 draft targeted the local kind lab, with dumps
on an in-cluster PVC and a host copy. The 2026-11-30 decision to run
production on one VPS ([ADR 0007](0007-production-hosting.md)) makes an
in-cluster copy insufficient, because the VPS is the single node. This
revision replaces the draft. The draft was never accepted.

## Context

PostgreSQL is the only source of truth for revisions, attempts, guesses,
sessions, score, streaks, knowledge and leaderboard. In production it runs on
a local PVC on one VPS. Losing the disk, the VPS or the provider account
would lose every game result. The only existing dump is a manual pre-upgrade
file from S9. No scripted backup, restore or drill exists, so no recovery
point (RPO) or recovery time (RTO) is known.

## Decision

1. **Logical backups with `pg_dump -Fc`** from the PostgreSQL 17.11 image
   already pinned by digest. A dump is consistent at one snapshot and
   restores onto a new host. Physical backups (basebackup and WAL archiving)
   are rejected: the data size is in megabytes, and PITR machinery adds
   failure modes without a matching benefit.
2. **A dedicated read-only backup role.** Forward-only migration
   `0006_s11_backup_role` adds a `NOLOGIN` group `loremaster_backup` granted
   `pg_read_all_data`. Bootstrap provisions a login user in that group with
   a file-backed password, using the per-role secret pattern. The runtime,
   importer and cache roles do not change. The backup role cannot write.
3. **Encryption before the data leaves the pod.** Each dump is encrypted
   with `age` to a public recipient key. The private key is never on the VPS:
   it is kept offline by the owner, with a second copy in a password manager.
   A manifest records the SHA-256 of the ciphertext, the migration version
   and per-table row counts. Row counts are not secret.
4. **Schedule and storage.** A `CronJob` in the `loremaster` namespace runs
   every hour (RPO 1 h). It uploads the encrypted dump and manifest to
   S3-compatible object storage at a different provider from the VPS, using
   a write-only credential that cannot delete or overwrite objects. Object
   lifecycle rules keep 48 hourly, 30 daily and 12 monthly copies. The
   storage must fit the ADR 0007 budget ceiling. The CronJob is
   platform-owned and applied by an explicit operator command, like the
   migration Job; the Argo AppProject keeps denying Jobs.
5. **Freshness alert.** The CronJob exposes success through kube-state-metrics.
   An alert fires when no backup has succeeded for 3 h. A second alert fires
   when the newest manifest is older than 3 h, checked from outside the
   cluster by the same off-site scheduled check that probes the public URL.
6. **Restore is an explicit operator action into an empty database.** `pnpm
prod restore <manifest>` downloads the dump, verifies the manifest hash,
   decrypts it with the offline key on the operator host, then:
   1. stops the API, worker and observer by scaling them to 0;
   2. bootstraps roles into a fresh PostgreSQL volume;
   3. runs `pg_restore --single-transaction --exit-on-error` as the migration
      owner;
   4. checks the migration version and per-table row counts against the
      manifest;
   5. scales the applications back up.

   Restore never runs automatically and never targets a non-empty database.
7. **Drill gate.** `pnpm test:prod:restore` runs on a disposable local k3s or
   kind cluster, never against production. It writes known attempts,
   guesses and a leaderboard entry through the API, then:
   1. takes a backup to a disposable bucket;
   2. deletes the PostgreSQL StatefulSet and its PVC;
   3. restores the backup;
   4. confirms through the public API that the leaderboard, profile streak
      and attempt state match.

   The gate records the measured RTO. A missing Docker or cluster fails the
   gate instead of skipping it. Before launch, and then every quarter, the
   operator also restores the newest production backup into a disposable
   cluster and records the hash, the counts and the RTO.

## Invariants

- Dumps contain answers and narrative for the published revisions. Only
  ciphertext leaves the PostgreSQL namespace. Plaintext dumps never enter
  Git, CI, logs, the monitoring stack or object storage. Drill evidence
  records hashes and counts only.
- Backups never block gameplay. `pg_dump` takes only `ACCESS SHARE` locks.
- The existing role separation holds: restore uses the migration owner, and
  the API runtime login still has only `loremaster_runtime`.
- Published revisions stay immutable. A restore brings back the exact
  revisions and never edits content.
- The VPS can add backups but cannot delete them, so a compromised node
  cannot destroy the backup history.

## Alternatives considered

- **Volume snapshots from the VPS provider:** they live with the same
  provider and account, and are not application-consistent without a freeze.
  They may be added later as a cheap second layer, but they do not replace
  off-site dumps.
- **Dumping as the migration owner:** simpler, but it gives a scheduled job
  ownership rights. Rejected for least privilege.
- **Unencrypted dumps on private storage:** rejected because dumps contain
  answers and storage credentials can leak.
- **Redis backups:** Redis is disposable by ADR 0005. Not backed up.

## Consequences and rollback

- One new forward-only migration and one new role. Rolling back the feature
  means deleting the CronJob. The role stays as a harmless `NOLOGIN` group;
  a later forward migration may drop it.
- `tests/database` gains role-privilege tests: the backup role can `SELECT`
  but cannot `INSERT`, `UPDATE`, `DELETE` or `TRUNCATE`. Chart policy tests
  gain CronJob checks (non-root, resources, read-only root filesystem,
  egress allowed only to the storage endpoint).
- Losing the `age` private key makes every backup unreadable. The key's two
  copies, and a test that decrypts a backup with each copy, are a launch
  gate.

## Open questions for review

- Which object-storage provider fits the budget? It must offer lifecycle
  rules and write-only keys without delete rights.
- Is an hourly RPO enough, given that every day has one case and most writes
  happen at day start?
- Should the off-site freshness check run from GitHub Actions on a schedule,
  or from a free uptime service?
