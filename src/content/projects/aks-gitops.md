---
title: "AKS GitOps — a private cluster with no secrets in Git"
description: "Terraform reference lab for a private AKS cluster across three zones, with Argo CD, Gateway API and Workload Identity, plugged into my Azure hub-spoke network."
category: "infra"
tech: ["AKS", "Terraform", "Argo CD", "Helm", "Gateway API", "Key Vault", "Cilium"]
repoUrl: "https://github.com/marciosaraujo/aks-gitops"
featured: true
coverImage: "/projects/aks-gitops.svg"
date: 2026-12-03
order: 2
---

A private **AKS** cluster that plugs into the hub-spoke network of my
[Azure Platform](/projects/azure-platform/) lab as a new spoke. **Terraform** builds
everything up to the cluster, and **Argo CD** deploys what runs inside it.
[Azure App Gateway](/projects/azure-app-gateway/) publishes the app over HTTPS, and
[AKS Monitoring](/projects/aks-monitoring/) watches it.

This is a **reference lab**: the code is validated and tested, but it is not a
running environment and I have not deployed it to Azure. What it shows is how I
design a cluster and where I draw the line between infrastructure and application.

## Architecture

- **Cluster.** Two node pools across three availability zones, one for system
  components and one that scales from three to six nodes for apps. Pods use an
  overlay network with Cilium.
- **Access.** No public API endpoint and no local admin account. People sign in with
  Entra ID and are authorised by Azure RBAC.
- **Traffic.** Requests come from the Application Gateway, pass through the hub firewall and
  reach an internal address managed by Gateway API. All outbound traffic goes back through the same firewall,
  which only allows what AKS and Argo CD need.
- **Workload.** A Helm chart with pods spread across zones, autoscaling, a disruption
  budget and a network policy.

## Decisions worth explaining

**Why it has its own repository.** The network and the cluster have separate
repositories and separate Terraform states, so a change to the cluster cannot break
the firewall. This lab finds the hub by name and adds a peering and its own group of
firewall rules, without changing what is already there.

**Why Terraform stops at the cluster.** Terraform never talks to the Kubernetes API,
so it needs no network access to a private cluster. It hands over one Argo CD
`Application`, and from then on Git is the source of truth.

**How Azure IDs stay out of Git.** The chart needs a client ID, a tenant ID and a
vault name that change with each environment. Terraform writes them into that
`Application`, and a test checks that both sides still agree.

**How the secret stays out of the Terraform state.** Its value is ephemeral and is
sent through a write-only argument. Pods receive it as a mounted file, using Workload
Identity instead of a password, and the role covers that one secret.

**Why Gateway API.** The community ingress-nginx project has ended maintenance. Azure
now offers a managed Gateway API, so the lab starts on the replacement.

**Why upgrades are split.** Kubernetes patches and node images roll out automatically
in weekend windows. A new minor version is a commit that someone reviews.

## Testing without an Azure account

`terraform test` runs a full apply against mocked providers and a mocked hub. It fails if the cluster
becomes public, a node pool loses a zone, outbound traffic skips the firewall or the
workload can read more than its own secret. The Helm output is checked against the
Kubernetes and Gateway API schemas.

These tests do not replace a deployment. Quotas, regional capacity and real failover
time can only be checked in Azure.

## Limits

- It is a single-region design. TLS ends at the Application Gateway, and the cluster
  speaks HTTP inside the private network.
- Argo CD has no single sign-on in this lab.
- Left running, it would cost about US$ 0.65 per hour at December 2026 retail prices,
  on top of the US$ 0.47 of the hub lab.
