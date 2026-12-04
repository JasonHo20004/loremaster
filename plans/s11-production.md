# S11 — Single-VPS production

S11 takes the S9 chart and the S10 observability stack to a public
production service on one VPS running k3s and Argo CD. It replaces the old
S11 (cloud bootstrap and cleanup qualification) and S12 (AWS lab) stages.
Those stages depended on an AWS credit that expired on 2026-10-27.

Governing decisions: [ADR 0007](../docs/adr/0007-production-hosting.md)
(hosting, budget, exposure, delivery) and
[ADR 0006](../docs/adr/0006-backup-and-restore.md) (backup and restore). Both
are **Proposed**. No slice after S11.0 starts before both are accepted and
have an adversarial review record. Application behavior, disclosure rules and
the S5 API contract do not change.

## Constraints

- Monthly cost at most USD 15, including tax. Billing alert at USD 12.
- One node, so a node outage is a service outage. The S10 SLOs carry over.
- Only TCP 80 and 443 are public. SSH accepts the operator key only. The
  Kubernetes API, Argo CD and Grafana are reached through an SSH tunnel.
- Images and charts stay pinned by digest or hash. Secrets stay file-backed
  and are never in Git, CI or Argo CD.

## Scope and acceptance

| Slice  | Deliverable                                                                                      | Gate                                                              | Status                  |
| ------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- | ----------------------- |
| S11.0  | ADR 0007 and revised ADR 0006 accepted, with adversarial review records                          | Review records in `docs/architecture/s11-review.md`               | ADRs proposed           |
| S11.1  | Admission record: provider, plan, region, storage and domain prices, with tax; budget worksheet  | Worksheet sum ≤ USD 15; billing alert set                         | Not started             |
| S11.2  | Host hardening: firewall, key-only SSH, automatic security updates, pinned k3s install by hash   | `pnpm prod check host`: open ports are 22/80/443 only             | Not started             |
| S11.3  | Image publishing to GHCR from `main` in a separate workflow; PR CI stays read-only               | `tests/architecture` workflow-permission checks; digest-only refs | Not started             |
| S11.4  | Production values file, Argo CD install and AppProject on k3s, per-role secret provisioning      | Argo CD Synced/Healthy on the desired `main` revision             | Not started             |
| S11.5  | Domain, DNS, cert-manager and Traefik TLS, HTTP-to-HTTPS redirect, real client IP at the gateway | HTTPS browser journey; limiter keys on the client, not the node   | Not started             |
| S11.6  | Backup role migration, encrypted hourly off-site CronJob, freshness alerts, restore command      | `pnpm test:prod:restore`; first production restore drill record   | Not started             |
| S11.7  | Alertmanager receiver for production pages and tickets; off-site uptime probe                    | Test alert delivered; probe sees the public URL                   | Receiver not chosen     |
| S11.8  | Content for current and upcoming UTC slots                                                       | `GET /api/v1/cases/current` playable on launch day and 14 days on | Not started (was S10.9) |
| S11.9  | Load test and failure drills on a disposable copy: pod kill, node reboot, Redis loss, restore    | k6 thresholds meet SLOs; drill records with measured RTO          | Not started (was S10.8) |
| S11.10 | Privacy notice, launch checklist, operator runbooks for production, acceptance record            | `docs/architecture/s11-acceptance.md`; launch go/no-go            | Not started             |

S11.2 to S11.5 can run before launch on a VPS with no public DNS record.
S11.6, S11.8 and S11.10 are launch blockers. S11.9 runs on a disposable copy
and never against production.

## Carried over from S10

- The S10 metrics, structured logs, kube-prometheus-stack, Loki and Alloy,
  SLO rules and runbooks are reused. Their resource limits are re-checked
  against the VPS memory.
- `LoremasterContainerMemoryNearLimit` and the `KubeQuotaFullyUsed` finding
  apply to the production ResourceQuota, which is sized again for the
  backup CronJob.
- The `AlertmanagerClusterCrashlooping` exclusion was a Docker Desktop
  workaround. Re-enable it on the VPS and check that it does not fire.
- PostgreSQL and Redis exporters still need least-privilege roles and ACL
  users. They are added with the S11.6 role work.

## Not in scope

- AWS or any other cloud runtime. ADR 0004 is superseded once ADR 0007 is
  accepted.
- Multi-node or high-availability operation.
- Account recovery, new case types, or changes to game rules.
