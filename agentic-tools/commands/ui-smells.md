---
description: "Audit a UI for LLM slop — fake telemetry, leaked internals, purple auroras, card inception, emoji, and marketing copy — then fix each at its root"
argument-hint: "[path, route, or audit only]"
---

Audit the user-facing UI for LLM slop and fix what the audit finds. A design choice earns its place only when it helps someone understand what the tool does, where they are, or what to do next. If it exists only to announce that the creator knew how to make it, delete it.

These cues cluster because an unconstrained model defaults to the statistical mean of its training data, and because flashy output reads as effort at a glance. Judge the artifact, not the effort.

If text was supplied with the invocation, treat it as the scope: a path, route, component, or screen to audit. If it contains `audit only`, do not edit; the remaining text is the scope. Otherwise audit the real UI surfaces: entry page, primary workflow, settings, and the empty, loading, and error states. In a large app or monorepo, audit the primary product UI, one screen per layout family, and the shared components; if several UIs exist, name the one you audit or ask.

Find the UI entry points (routes, pages, views, templates, component library) and the shared design tokens first. If the app can run, render the scoped screens before deciding fixes; use the search cues to locate the source of what you saw and to reach states you cannot trigger. If it cannot run, say so. Then search the UI files for the cues below and read only the hits and their shared components in context. A cue is not a finding; judge each hit by what it does for the user.

Apply the motivation test to every animation, gradient, glow, border, and decorative label: name the state, hierarchy, or action it serves. Scroll parallax, animated gradient borders, floating or glowing orbs, decorative shimmer, marquee, and fade-in-on-scroll usually serve none; hover/focus feedback and skeleton loading are state. "It looked too plain without it" is not a reason.

## The smells

1. **Monospace eyebrows and tactical furniture.** A tiny uppercase, tracked, monospace label above headings or cards — `01 — OVERVIEW // ACTIVE`, `STATUS: OPTIMAL`, decorative `//` — or fake tactical readouts (`37 UNITS`, coordinates, version stamps). Fix: delete the eyebrow; the heading already names the section. Keep monospace only for real terminal output, code, and serial numbers.

2. **Context leakage.** Copy about the stack, editor, hosting, build tool, architecture, prompt, client brief, or backend state: "built with X", "written from Neovim", "runs client-side" when it is implementation detail rather than a genuine privacy guarantee, "no mocks", "one campus, one app", "your upload is in the queue", "not processed yet", a database field turned into a label. Fix: say what the user can do or what happened to their data, in their words. Keep a real privacy guarantee when the audience needs it. Server state becomes a user outcome: "Saved. Processing in the background."

3. **Pulsing badges and fake telemetry.** Pulsing dots, `animate-pulse`, or `LIVE` / `SYNCED` / `ACTIVE` / `VERIFIED` / `SYSTEM READY` pills on normal, perpetual state; static stat cards or charts that pretend to be live. Fix: show a badge only for an exceptional or non-default state (error, disconnected, syncing with a count left). Animate only while something is actually in flight. Delete the fake status chrome, not the data it labels.

4. **Purple/aurora monoculture.** Indigo and violet defaults (`#6366f1`, `#8b5cf6`, `indigo-500`), diagonal gradients on chrome, ambient decorative glow, giant blurred background blobs, decorative glassmorphism. Fix: high-contrast neutrals plus one deliberate accent drawn from the brand or domain; flat solids where a gradient adds nothing. Keep gradients that encode data or state, backdrop blur that separates an overlay, focus-visible rings, and contrast.

5. **Fingernail cards and card inception.** A notch or pill tab sticking out of a card's top edge, or cards nested inside bordered cards inside an `auto-fit` grid; every section wrapped in the same `border + rounded + shadow` box; a dozen identical cards on a rigid grid. Fix: separate with spacing, divider rules, and type scale instead of more containers. Keep one container level; give the primary workspace the large, asymmetric area and keep secondary details compact.

6. **Emoji and icon over-decoration.** Emoji in headings, nav, buttons, or bullets; an icon on every item; mixed icon sets, weights, or palettes. Fix: no emoji in controls or headings. Use the project's one icon set at one weight and palette, and only where the icon disambiguates. Icon-only controls need an accessible name.

7. **Performative marketing copy.** *Elevate, Supercharge, Unleash, Streamline, Empower, Unlock, Transform, Seamless, Intuitive, cutting-edge, next-generation.* "Experience the power of X." "It's not just a dashboard — it's your command center." Login slogans; "Welcome back! Ready to ...?" greetings and motivational microcopy. Helper text that repeats the button. A disabled button labelled with an instruction. Fix: literal nouns and verbs from the user's vocabulary, stating the action or result. No tagline. An empty state says plainly what is needed; a control keeps its action as its label, with the requirement in nearby text. Example: "Supercharge your team's velocity with next-generation issue tracking." -> "Assign bugs, track progress, and ship updates."

8. **The second-order "tasteful AI" trap.** Over-correcting into the indie-hacker costume: oatmeal/cream paper background (`#FBF9F5`), Fraunces/Playfair/Cormorant plus JetBrains Mono, terracotta/clay/sage accents, decorative `//`. Fix: do not swap one costume for another. Match the design language to the medium and the problem domain, or to the project's existing brand. If there is no brand, derive one accent and a type direction from the product's content and audience; leave a full identity redesign for a separate pass.

Near-misses that are legitimate here: monospace inside a real log or code view, motion that confirms a state change or progress (including hover/focus feedback and skeleton loading), a pulse for a live background process, gradients or color that encode data, backdrop blur that separates an overlay, emoji that is user content or deliberate brand voice, and dense cards whose containment is functional. Keep them and say why.

## How to fix

- Learn the product's vocabulary from its README, existing screens, and domain terms before rewriting copy. Use the user's words, not yours.
- Rank by damage to the user, not by count. Fix the shared source — a token, component variant, or copy constant — once. Do not patch every page.
- Delete before you restyle. Removing the element is the fix; do not add a card, border, gradient, animation, or font to hide a smell.
- Preserve behavior, real state, and accessibility: labels, focus order, semantics, contrast, and exceptional status indicators stay.
- Do not redesign beyond the smell. No new dependency or unrelated layout rewrite, and do not rebuild the palette or type system.
- If a fix needs a brand or product decision you cannot infer from the repo, leave it and give the minimal recommendation.
- Never replace slop with a new generic aesthetic. If the result could belong to any product, it is not done.

## Verify

Run the project's formatter, lint, typecheck, tests, and build on the touched files. Then look at the result: start the app and inspect each changed screen at a narrow (~375px) and wide (~1280px) viewport, including the states you touched. Use a screenshot or visual-diff tool if the project has one. Never claim a visual fix from reading markup alone; if you cannot render the UI, say so. Re-run the cues on the touched files: each smell is fixed only when the cue is gone and the screen still works.

## Report

Give the user, in this order:

1. A findings table: smell, location (`file:line`), evidence (the actual class or string), fix applied, status (fixed / left alone / needs a decision).
2. The before -> after of copy changes and removed elements, one line each.
3. What you verified and how.
4. Near-misses kept and why, plus any decisions left for the user.

If the audit finds nothing real, say so plainly instead of inventing findings. If `audit only` was requested, stop after the findings and a ranked fix plan.

Respond in the same language the user uses.
