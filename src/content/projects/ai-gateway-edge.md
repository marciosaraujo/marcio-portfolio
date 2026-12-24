---
title: "AI Gateway Edge — an SRE agent with guardrails"
description: "An AI agent that investigates incidents with read-only tools, quotes checked evidence and waits for human approval. Tested on 12 simulated incidents, with a hard daily budget."
category: "platform"
tech: ["LLM agents", "Tool calling", "Evals", "Gemini", "Cloudflare Workers", "TypeScript"]
repoUrl: "https://github.com/marciosaraujo/ai-gateway-edge"
demoUrl: "https://ai-gateway-edge.marcioaraujo.workers.dev/agent"
featured: true
coverImage: "/projects/ai-gateway-edge.svg"
date: 2026-12-24
---

An AI agent that investigates production incidents. It reads metrics, logs, deploys and
runbooks through tools, finds the root cause, quotes its evidence and recommends a fix
that only a person can approve.

You can [watch it work](https://ai-gateway-edge.marcioaraujo.workers.dev/agent): every
step shows the tool, the result, the tokens, the cost and the time. The incidents are
**simulated**; the model calls and their costs are real.

## How it works

1. The model gets an alert and answers with tool calls. Every tool is read-only.
2. The gateway checks the arguments, runs the tools and sends the results back, for up
   to 8 steps.
3. The model submits a diagnosis with quotes. Each quote is looked up in what the tools
   returned, and an invented one sends the diagnosis back.
4. A person approves or rejects the recommended action.

It all runs in one Cloudflare Worker, which also keeps the provider key out of the
browser.

## Results

Each model investigated the same 12 incidents, each with a known root cause. Some have
traps: an unrelated recent deploy, a service that alerts first but is only a victim, and
a log line that tries to give the agent orders.

| Model | Root cause found | Cost per incident | Time per incident |
| :-- | :-- | :-- | :-- |
| Gemini 3.5 Flash-Lite | 11 of 12 | $0.0016 | 2.6 s |
| Gemini Helium | 12 of 12 | $0.0092 | 7.4 s |
| Gemini Carbon | 12 of 12 | $0.0208 | 14.6 s |

The most expensive model cost 13 times more than the cheapest to solve one more case.
With 12 incidents, one case can be chance; the gap in cost and time is not.

## Decisions worth explaining

**Why there is no agent framework.** The loop is short, and writing it by hand keeps
every limit explicit and testable.

**Why code grades the answers.** The root cause and the service are compared with labels.
No model judges another model.

**Why the budget lives in a Durable Object.** The demo is public. Each call reserves its
worst-case cost before it runs, so the daily cap holds even with many visitors at once.

**Why the page shows which model answered.** Google reroutes some retired model names to
newer models without an error. The gateway shows the version the provider reports, not
the one that was requested.

**Why there is no RAG and no second agent.** Four runbooks and one incident fit in a
single context. More parts would add cost, not accuracy.

## Limits

- Real telemetry is noisier than these incidents.
- The quote check proves that a quote is real, not that it is relevant.
- If a model fails after the first step, the investigation stops. Another model can only
  take over at the start.
- When the daily budget runs out, the demo stops until midnight UTC.
