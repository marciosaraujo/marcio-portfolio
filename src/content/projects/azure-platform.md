---
title: "Azure Platform — a Terraform lab built to lose a zone"
description: "Terraform reference lab for Azure: hub-spoke network, a web tier across three availability zones and private storage, with the architecture rules written as tests."
category: "infra"
tech: ["Azure", "Terraform", "Azure Firewall", "VM Scale Sets", "GitHub Actions", "Python"]
repoUrl: "https://github.com/marciosaraujo/azure-platform"
featured: true
coverImage: "/projects/azure-platform.svg"
date: 2026-12-03
order: 1
---

A small but complete Azure environment, written in **Terraform**. A central
firewall controls what moves between networks and what leaves, the web tier runs in three availability
zones, and the data sits in storage that has no public access. Two other labs
plug into the same hub: [AKS GitOps](/projects/aks-gitops/) adds a private AKS cluster, and
[Azure App Gateway](/projects/azure-app-gateway/) publishes the apps over HTTPS.

This is a **reference lab**: the code is validated and tested, but it is not a
running environment and I have not deployed it to Azure. What it shows is how I
design for Azure and how I write Terraform.

## Architecture

- **Hub.** Azure Firewall Basic across three zones. It only lets
  the VMs reach Ubuntu's update mirrors, and it has no rule that publishes the app.
- **Spoke.** A zone-redundant internal load balancer in front of a VM Scale Set,
  with one VM per zone. No VM has a public IP, and port 22 is closed.
- **Data.** Zone-redundant Blob Storage behind a Private Endpoint. The VMs sign in
  with a managed identity, and shared keys are turned off.
- **Operations.** Firewall logs in Log Analytics, an alert when an instance fails
  its health probe, and a budget alert.

## Decisions worth explaining

**Why the load balancer is internal.** All outbound traffic goes through the
firewall. With a public load balancer, replies would reach a firewall that never
saw the request, and it would drop them. Inbound traffic therefore passes
through the firewall too, and from there goes to an internal load balancer.

**Why the health check ignores storage.** If it checked storage, an outage there
would mark every VM as unhealthy, and Azure would start replacing machines that
work.

**Why zone balance is best effort.** Strict balance would block new VMs while a
zone is down, which is when they are needed.

**Why VMs install nothing at boot.** A replacement VM should not depend on a
package mirror being available.

## Testing without an Azure account

The architecture rules are `terraform test` cases that run against a mocked
provider. They fail if someone gives a VM a public IP, points the default route
away from the firewall, drops a zone, opens the storage account or publishes the app
directly.

These tests do not replace a deployment. Quotas, regional capacity and real
failover time can only be checked in Azure.

## Limits

- It is a single-region design, so losing the region takes it down.
- The VMs speak HTTP inside the private network. TLS ends at the Application Gateway.
- Left running, it would cost about US$ 0.47 per hour at December 2026 retail prices,
  mostly for the firewall.
