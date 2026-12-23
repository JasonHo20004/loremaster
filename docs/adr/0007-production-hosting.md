# ADR 0007: Single-VPS k3s production

Status: Proposed for S11 | Date: 2026-11-30

Supersedes, once accepted: [ADR 0001](0001-scope-and-platform.md) for its
hosting and platform-stage clauses only, and [ADR 0004](0004-cloud-admission.md)
in full. Requires the repository owner's acceptance and an adversarial review
record before implementation (admission and recovery change, per the
[ADR index](README.md)).

## Context

ADR 0001 scoped the project as a local lab with only conditional AWS, and it
stated: "No account recovery or permanent hosting promise exists." ADR 0004
admitted AWS only against a USD 83.99 credit that expired on 2026-10-27. No
admission evidence was ever collected, so S11/S12 as planned can no longer
run. On 2026-11-30 the repository owner decided to run the game publicly in
production instead of a time-boxed lab, on these terms:

- the monthly budget is at most **USD 15**, paid personally;
- the platform is one VPS running k3s and Argo CD, which reuses the S9 Helm
  chart and GitOps flow;
- the owner will buy a domain;
- S10 closes with what is already built (see the
  [S10 plan](../../plans/s10-observability.md)).

The lab evidence (S8 Compose, S9 kind, S10 monitoring) shows that the
workloads, probes, NetworkPolicy and alerts work on Kubernetes. The evidence
does not cover public traffic, TLS, off-node backups or a real registry.

## Decision

1. **Hosting.** One fixed-price VPS with at least 4 vCPU and 8 GB RAM runs
   single-node k3s. The provider and plan are chosen at admission from
   current prices, because prices change. A fixed monthly plan with included
   traffic bounds the cost. Autoscaling, managed load balancers and
   per-request services are not used. AWS stays denied.
2. **Budget ceiling.** The sum of VPS, off-site backup storage, domain
   (yearly price divided by 12) and any other recurring charge must be at
   most USD 15 per month, including tax. The provider's billing alert is set
   at USD 12. If the ceiling would be exceeded, scale monitoring down first
   (retention, then Loki). Never remove backups to save money.
3. **Exposure.** The host firewall allows only TCP 80 and 443 from the
   internet, plus SSH from the operator. SSH uses keys only. The Kubernetes
   API (6443), Argo CD, Grafana, Prometheus and Alertmanager are never
   public. The operator reaches them through an SSH tunnel and `kubectl
   port-forward`. OS security updates install automatically.
4. **Edge and TLS.** k3s Traefik terminates TLS with Let's Encrypt
   certificates (cert-manager, HTTP-01) for the owned domain and redirects
   HTTP to HTTPS. Traefik forwards to the existing nginx gateway, and the
   API's proxy trust stays exactly the gateway `/32`. The gateway trusts
   client-address headers only from the Traefik source. The client address
   must survive to the gateway, so the limiter keys on real clients and not
   on the node address. A test proves this before launch.
5. **Images and delivery.** CI builds, scans and pushes images to GitHub
   Container Registry, and promotion records digests only. Publishing runs
   in a separate workflow on `push` to `main`. That workflow holds
   `packages: write`, and nothing else gains write permission. Pull-request
   CI stays read-only and keeps `pull_request`, never
   `pull_request_target`. Argo CD on the VPS syncs a production values file
   from `main` with the S9 AppProject constraints (Jobs denied, auto-prune,
   self-heal).
6. **Secrets.** Secrets stay file-backed, with one secret per role as in S9.
   The operator provisions them over SSH from a local, gitignored directory.
   Git, CI and Argo CD never hold a secret value. Rotation is an explicit
   reconcile and restart.
7. **Data and recovery.** PostgreSQL stays the only source of truth on a
   local PVC. Encrypted off-site backups follow
   [ADR 0006](0006-backup-and-restore.md). Redis stays disposable (ADR 0005).
8. **Availability target.** The S10 SLOs in `platform/monitoring/rules.yaml`
   carry over: 99.5 % of player-facing API requests succeed, and p95
   gameplay-mutation latency stays under 500 ms. This is one node, so a node
   failure, reboot or provider maintenance window is an outage that spends
   error budget. Higher availability needs a new ADR and budget.
9. **Unchanged from ADR 0001:** original content only, one `WHO` case type,
   guest identity without account recovery, and the modular monorepo.
   Kubernetes remains a deliberate choice for practice, not a cost-optimal
   one.

## Invariants

- ADRs 0002, 0003 and 0005 apply unchanged in production: immutable daily
  slots, synchronous transactions, disclosure rules and the server-only
  cache boundary.
- No production secret, dump, answer or narrative enters Git, CI logs, CI
  artifacts or the monitoring stack.
- API startup never migrates or imports. Migrations and content imports are
  explicit operator Jobs, as in S9.
- Every image and chart stays pinned by digest or hash.

## Alternatives considered

- **Managed PaaS** (for example Fly.io, Railway or Render): simpler and
  similar in price, but it drops the Kubernetes and GitOps practice that is
  the project's portfolio purpose.
- **Compose on a VPS:** cheapest, but it drops the S9 chart, NetworkPolicy
  and Argo CD.
- **AWS EKS, RDS and ElastiCache:** the EKS control plane alone exceeds the
  ceiling, and the credit has expired.
- **Multi-node k3s:** adds availability but roughly doubles the cost, which
  breaks the ceiling.

## Consequences and rollback

- A public service needs a privacy notice. The notice covers the guest
  session cookie, HMAC-keyed limiter data and log retention. Launch is
  blocked without it.
- ADR 0004, `ops/cost/README.md` and the AWS-specific parts of the S11/S12
  plans become historical. `infra/` stays empty unless a later ADR admits
  cloud infrastructure.
- Rollback: take a final encrypted backup, export it off-site, delete the
  DNS records and cancel the VPS. Local S9/S10 work stays usable. Players
  lose access, but no data outside the backup is promised.

## Open questions for review

- Which provider and plan, and what is its current monthly price with tax?
  This is recorded at admission.
- Should Traefik be disabled in favour of the existing nginx gateway with
  cert-manager on a host port? That removes one proxy hop, but it changes
  the S9 gateway contract.
- Is 99.5 % achievable on one node, given that kernel patch reboots cause
  planned outages? Should production lower the target to 99.0 %?
- Should monitoring stay in-cluster (about 1.5 GB RAM), or should only
  metrics stay while Loki is dropped, to fit a smaller plan?
