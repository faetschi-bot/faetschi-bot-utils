---
description: "Independently audit a product and codebase, compare it with a practical greenfield design, and produce a prioritized improvement roadmap"
argument-hint: "[product area or question]"
---

Independently assess this product and codebase. Treat earlier decisions as hypotheses: verify what works, challenge what does not, and do not manufacture findings.

If the invocation includes a product area or question, focus the audit there while checking the surrounding workflows and dependencies needed to understand it. Otherwise, audit the product and codebase broadly. Start with investigation, analysis, and design. You may create local audit documents, diagrams, and isolated proof-of-concept experiments. Do not modify production behavior, publish changes, migrate data, incur external costs, or deploy anything as part of this audit.

## Understand the product

Before proposing changes, establish:

- What the product is meant to do, who uses it, and what they care about.
- Its business model, domain, constraints, and meaningful advantages, where evidence is available.
- The critical workflows and expected outcomes.
- The intent behind important architectural and product decisions.
- What is implemented, incomplete, simulated, or missing.

Read relevant code, documentation, architecture records, tests, configuration, and git history. Verify assumptions against implementation. Trace critical workflows end to end, including failure, retry, concurrency, and unexpected input where relevant.

## Audit the current system

Assess the areas that matter to this product: architecture and boundaries; domain and data integrity; security, privacy, and permissions; reliability and recovery; performance; infrastructure and deployment; APIs and integrations; developer experience; testing; user experience and accessibility; product completeness; and operational cost.

Look for concrete examples of unnecessary abstractions, incomplete real-world behavior, scattered business rules, duplicated sources of truth, silent failures, temporary workarounds that became permanent, missing edge cases, weak tests, dead code, unused dependencies, obsolete infrastructure, and complexity without meaningful value.

For each significant finding, include:

- Evidence, including file paths and relevant symbols or behavior.
- Root cause and real user, business, or engineering impact.
- A recommended solution and its benefits and tradeoffs.
- Estimated effort and migration risk.
- How to verify that the improvement works.

Classify findings as verified, informed hypothesis, or unevaluated. Do not present guesses as facts.

Use these labels for the current state: **KEEP**, **SIMPLIFY**, **IMPROVE**, **REFACTOR**, **REPLACE**, **REMOVE**, or **MISSING**. Only use **MISSING** for a necessary capability that is not implemented.

## Design and compare

Imagine the existing implementation does not exist, but the product requirements, users, business constraints, and resources remain. Describe the simplest suitable architecture and product experience today: domain and data model, ownership of state and rules, key workflows, reliability, security, observability, recovery, and what to omit.

Consider credible alternatives and their tradeoffs before recommending an approach. Compare the ideal with the current system. Favor incremental changes when they can achieve the same outcome as a rewrite. Do not optimize for speculative requirements or fashionable technology.

Challenge the recommendations before finalizing them:

- Make the strongest case for keeping the current approach.
- Explain where the proposed design could be worse.
- Check assumptions and technology preferences.
- Remove recommendations that add more complexity than value.
- Identify the smallest set of changes with the largest benefit.
- Note where an equally capable engineer could reasonably disagree.

## Build a practical roadmap

Assume the product has users, production data, and ongoing development. Prioritize recommendations by impact, correctness, risk reduction, engineering leverage, cost, migration complexity, and reversibility. Organize them as:

- **P0** — Immediate threats to users, data, or production.
- **P1** — Serious defects and high-impact structural problems.
- **P2** — Meaningful improvements to product quality or engineering velocity.
- **P3** — Optional refinements and longer-term opportunities.

Show dependencies, independent workstreams, quick wins, and work to defer. Prefer a safe, incremental route to the desired state.

## Deliverable

Produce a comprehensive, navigable assessment with:

1. Executive summary in plain English.
2. Honest assessment of the current product and strengths worth preserving.
3. Prioritized findings with supporting evidence and confidence labels.
4. Proposed greenfield architecture and product design.
5. Current-versus-ideal comparison.
6. Technical debt and unnecessary complexity inventory.
7. Missing or incomplete capabilities.
8. Phased implementation and migration roadmap.
9. Verification and acceptance criteria.
10. The ten highest-value actions to take next.
11. What you would do if you owned the product for the next 12 months.

Use diagrams when they materially clarify the architecture or workflow. Link claims to specific repository files. Be clear about areas you could not evaluate. Favor fewer moving parts, clear ownership, visible failures, and straightforward recovery. Preserve working behavior unless evidence supports changing it. Do not confuse more code or passing tests with more product value.

Respond in the same language as the user.
