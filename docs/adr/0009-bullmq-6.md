# ADR 0009: BullMQ 6 for the cache-warming queue

Status: Proposed | Date: 2026-12-23

The repository owner chose this upgrade over an audit exception. Merging the
change that carries this record accepts it. Numbers 0007 and 0008 are reserved
by the open S10/S11 branch.

## Context

[ADR 0005](0005-server-cache-boundary.md) pins BullMQ `5.81.5`. That release
depends on `cron-parser` 4.9.0, which is affected by GHSA-r9w7-75q6-r884, so
`pnpm audit --audit-level moderate` fails. The queue never passes cron, repeat
or scheduler options, so the vulnerable parser is not reached at runtime. The
audit gate still blocks every change.

## Decision

This ADR supersedes only the BullMQ version pin in ADR 0005. Its package
boundary, invariants and upgrade rules stay in force.

1. **Pin BullMQ `6.7.13`.** It was the newest release older than two weeks. It
   brings `cron-parser` 5.10.7. ioredis stays at `5.11.1` and remains the only
   resolved ioredis version. BullMQ and its dependencies declare MIT, except
   `semver` (ISC) and `tslib` (0BSD).
2. **Stay on the Redis backend.** BullMQ 6 also ships a PostgreSQL backend
   behind an optional `pg` peer. This project does not use it. pnpm links the
   workspace's `pg` to that peer, and no pnpm setting tried here prevented it,
   so `scripts/s8-stage.mjs` leaves it out of the runtime images. Otherwise the
   queue observer image would gain a database client it has no use for.
3. **Use the public backend API on a drain timeout.** BullMQ 6 moved the
   private blocking connection that the worker's `stop()` disconnected. The
   worker now calls `getBackend().disconnectBlocking(false)`.

### Script and permission review

The expanded source of all nine admitted Lua scripts was compared between the
two versions. `getStateV2` and `extendLocks` are unchanged.

- The separate `paused` list is gone: jobs of a paused queue stay in `wait`.
  This project never pauses the queue.
- `moveToDelayed` takes 11 keys instead of 12.
- `addStandardJob` can now call `LPOS`, `PTTL` and `ZREVRANGEBYSCORE`. They
  serve deduplication and delayed jobs, which the producer does not use.
- `moveToActive`, `moveToFinished` and `moveToDelayed` can now call `HEXISTS`
  when a rate limit is set. This project sets none.
- Queue metadata is written with `HSET` instead of `HMSET`.

The effective permissions grow by `PTTL` and `ZREVRANGEBYSCORE` for the
producer and `HEXISTS` for the worker. Key patterns do not change, and nothing
was removed from either identity's effective set.

## Alternatives

- **Audit exception.** Smallest change, and defensible because the parser is
  unreachable. Rejected: it must be renewed and explained, and BullMQ 5 stays
  on the old parser.
- **Override `cron-parser` to version 5 under BullMQ 5.** Rejected: BullMQ 5
  imports `parseExpression`, which version 5 removed, so loading fails.
- **Patch BullMQ 5 locally.** Rejected: the project would own a fork of
  third-party queue code.

## Consequences

- Each later BullMQ upgrade still needs a script and permission review.
- The package is larger, because it carries backends that are not used.

## Rollout and rollback

Redis queue state stays disposable, and PostgreSQL is not touched. BullMQ
5.81.5 and 6.7.13 processed the same queues together in both directions,
including delayed and retried jobs, so a rolling update can overlap. The new
Redis permissions contain every old one, so they can be applied before or
after the processes change. Roll back by deploying the previous images. The
runtime guard checks the ledger packaged in each image, so each version admits
only its own scripts.

## Verification

- `pnpm audit --audit-level moderate`
- `node scripts/s7-bullmq-inventory.mjs --check` and `pnpm test:s7:contracts`
- `pnpm test:redis`, which includes a worker whose job outlives the drain
  budget, and `pnpm test:s7:integration`
- The S8 image and Compose gates, including the check that the observer image
  contains no `pg`
