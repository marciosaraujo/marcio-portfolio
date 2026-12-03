---
title: "AKS Monitoring — alerts tested like code"
description: "Service level objectives for a Kubernetes app on Azure: burn-rate alerts with simulated incidents, managed Prometheus, a Grafana dashboard and a runbook, all in Terraform."
category: "observability"
tech: ["Prometheus", "Grafana", "Terraform", "Azure Monitor", "Argo CD", "PromQL"]
repoUrl: "https://github.com/marciosaraujo/aks-monitoring"
featured: true
coverImage: "/projects/aks-monitoring.svg"
date: 2026-12-03
order: 3
---

Service level objectives for the app running in my
[AKS GitOps](/projects/aks-gitops/) lab: what is measured, when someone gets paged,
what they do next, and tests that simulate the incidents.

This is a **reference lab**: the alert rules are tested with simulated incidents, but
it is not a running environment and I have not deployed it to Azure. The detection
times below come from those simulations.

## The objectives

- **Availability.** 99.9% of requests do not end in a server error, over 30 days. That
  allows about 43 minutes of full outage.
- **Latency.** 99% of requests finish within 250 ms, over 30 days.

Both are measured at the gateway, the closest point to the user inside the cluster.

## Simulated incidents

| Incident | Result |
| :-- | :-- |
| Every request fails | Pages within 2 minutes |
| 2% of requests fail | Pages within 45 minutes |
| A 10-minute outage is fixed | The page clears within 40 minutes |
| 0.2% of requests fail for two days | Opens a ticket, never pages |
| Half of the requests are slow, none fails | Pages for latency only |
| The gateway stops sending metrics | Opens a ticket |

The alerts use the multiwindow, multi-burn-rate method from the
[Google SRE Workbook](https://sre.google/workbook/alerting-on-slos/): they look at how
fast the error budget is being spent, instead of at a fixed error rate.

## Decisions worth explaining

**Why the rules live in a plain Prometheus file.** `promtool` tests that file, and
Terraform reads the same file to publish it in Azure. What is tested is what is
deployed.

**Why there is no alert on CPU or restarts.** They are causes, not symptoms, and
Kubernetes already reacts to most of them. They are in the runbook, where they help
someone who is investigating.

**Why missing data is an alert.** With no metrics, every SLO rule stays silent, which
looks exactly like good health.

**Why there is no Grafana server.** Azure Monitor hosts Grafana dashboards at no cost,
so there is no instance to patch. The trade-off is that the API is still in preview.

## Limits

- With very little traffic, a single error can page. A quiet service needs synthetic
  traffic or a minimum request count.
- Requests that never reach the gateway are not counted. If the hub firewall goes down,
  only a probe from outside Azure would notice.
- Alerts go to one email address. A real page would go to an on-call tool.
