---
title: "Azure App Gateway — one HTTPS entry for two private apps"
description: "Terraform reference lab for Application Gateway with a web application firewall: TLS, a certificate in a private Key Vault and a controlled path to each app."
category: "infra"
tech: ["Application Gateway", "WAF", "Terraform", "Key Vault", "Azure Firewall", "TLS"]
repoUrl: "https://github.com/marciosaraujo/azure-app-gateway"
featured: true
coverImage: "/projects/azure-app-gateway.svg"
date: 2026-12-03
order: 4
---

The public entry of my Azure labs: an **Application Gateway** with a web application
firewall, in front of the virtual machines of [Azure Platform](/projects/azure-platform/)
and the Kubernetes app of [AKS GitOps](/projects/aks-gitops/). Both apps stay private,
and this is the only way in.

This is a **reference lab**: the code is validated and tested, but it is not a
running environment and I have not deployed it to Azure. What it shows is how I
publish private apps and how the gateway and the firewall share the work.

## Architecture

- **Entry.** The gateway spans three availability zones. It accepts TLS 1.2 and 1.3
  with a strict cipher list, and redirects HTTP to HTTPS.
- **Protection.** The web application firewall blocks attacks such as SQL injection,
  using the rules Microsoft maintains.
- **Path to the apps.** Each app has its own host name. Requests go through the hub
  firewall, which only lets the gateway reach those two addresses.
- **Certificate.** It sits in a Key Vault with no public access. The gateway reads it
  with a managed identity that can see nothing else in the vault.

## Decisions worth explaining

**Why a gateway and a firewall.** They do different jobs. The gateway understands web
requests, so it ends TLS and looks for attacks. The firewall controls which network
talks to which, and what may leave.

**Why one entry for both apps.** One certificate and one set of protection rules cover
both, and a new app is one more item in a list. The price is a shared component: a
mistake here affects the two apps.

**Why there is no default route to the firewall.** Application Gateway needs its own path
to the internet, and Azure does not support sending all of its traffic through a
firewall. Only the two app networks are routed to the hub.

**How the certificate stays out of the Terraform state.** It is an ephemeral value sent
through a write-only argument. Terraform never stores it, so a new certificate is
announced by raising a version number.

## Testing without an Azure account

`terraform test` runs a full apply against mocked providers, a mocked hub and mocked
apps. It fails if an app becomes reachable over HTTP, the TLS policy is weakened, the
web application firewall only logs, or the firewall and the gateway disagree about
where the apps are.

These tests do not replace a deployment. A real TLS handshake, false positives in the
protection rules and failover time can only be checked in Azure.

## Limits

- TLS ends at the gateway. From there to the apps, requests travel as HTTP inside the
  private network.
- It is a single-region design, and renewing the certificate is a manual step.
- Left running, it would cost about US$ 0.38 per hour at December 2026 retail prices,
  on top of the labs it publishes.
