---
title: "Observability Lab — a shop you can break"
description: "A simulated online shop for learning observability: inject a fault, then follow it through golden signals, SLO alerts, traces and logs."
category: "observability"
tech: ["SLOs", "Tracing", "Chaos engineering", "React Router 7", "Cloudflare Workers", "TypeScript"]
repoUrl: "https://github.com/marciosaraujo/observability-lab"
demoUrl: "https://observability-lab.marcioaraujo.workers.dev"
featured: true
coverImage: "/projects/observability-lab.svg"
date: 2026-12-03
order: 5
---

An online shop that you can break to see how an incident looks from each side. Choose a
fault, such as a database outage, and follow it through the charts, the alerts, the
traces and the logs.

The shop and its telemetry are **simulated**. The only real measurements are on the
[probes page](https://observability-lab.marcioaraujo.workers.dev/probes), which checks
public endpoints every 5 minutes. It is a teaching lab, not a monitoring tool.

## What each page shows

| Page | What you learn |
| :-- | :-- |
| Overview | The four golden signals: latency, traffic, errors and saturation |
| SLOs | Error budgets and burn-rate alerts |
| Traces | Where the time went and where the error started |
| Logs | The same request, in order, joined by its trace ID |
| Chaos | How to inject latency, errors or a full outage |
| Real probes | What an outside check can and cannot prove |

## Experiments to try

- **The database goes down.** Every request waits for a 2-second timeout and then fails,
  so latency and errors rise together in all four services.
- **Payment returns errors.** Latency does not change. A dashboard that only shows
  latency would miss this incident.
- **One hour of outage.** It uses more than the whole 30-day error budget.
- **An outage that already ended.** The one-hour window is still high, but the
  five-minute window is back to normal, so nobody gets paged. Only a ticket stays open.

## Decisions worth explaining

**Why the data is simulated.** Every value is calculated from the service, the minute and
the fault. The shop needs no database, and the same link shows the same fault.

**Why the fault lives in the URL.** You can share a broken shop with someone, and it does
not affect other visitors.

**Why each alert uses two windows.** The long one shows that the problem matters. The
short one shows that it is still happening. The method comes from the
[Google SRE Workbook](https://sre.google/workbook/alerting-on-slos/).

**Why a refused probe is "unknown", not "down".** A timeout or a 403 means that the probe
lost visibility. It does not prove that the service failed.

## Limits

- Percentiles are added along the service chain, which is only an approximation.
- The error budget simulates the last 8 hours and treats the rest of the 30 days as
  normal.
- A trace link lasts up to 60 minutes, because the fault moves with the clock.
