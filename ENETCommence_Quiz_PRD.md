# ENET'Commence — Quiz Engine PRD

**Version:** 1.0
**Status:** Draft for build
**Depends on:** ENET'Commence Chat Agent (built), `programs` / `program_details` tables populated
**Last updated:** July 2026

---

## 1. Purpose

The quiz is the guided on-ramp into ENET'Commence. A prospective student who doesn't yet know which program fits them answers a short, adaptive sequence of questions and lands on a recommendation — one or two ENET'Com programs, with a plain-language explanation of *why* — then can carry that context straight into the chat agent for follow-up.

It is **not** an LLM feature. It's a deterministic scoring engine over a hand-authored decision graph. No model calls happen during the quiz itself — that's what makes it instant, predictable, and free to run. The LLM only re-enters the picture afterward, when the resulting profile is handed to the chat agent as opening context.

## 2. Goals

- Feel adaptive and personal — two users should rarely see the same 7-10 questions in the same order.
- Converge reliably on a sensible recommendation within a bounded number of questions (max 10).
- Be fully deterministic and testable — same answers in, same result out, always.
- Produce a structured profile object that the chat agent can consume directly, not just a headline result.
- Be editable by a non-engineer later (content lives in a config file, not code).

## 3. Non-goals

- No open-ended text input during the quiz (multiple-choice only — free text belongs in chat).
- No LLM-generated questions or LLM-scored answers.
- No claim of a single "correct" answer — the result is a best-fit ranking, always presented as such.

---

## 4. Core concept: weighted decision graph

### 4.1 Dimensions

A fixed set of axes the quiz measures. Every answer option nudges the user's score along one or more of these. Exact list must be finalized against real ENET'Com program differentiators, but the working set is:

| Dimension | Low end | High end |
|---|---|---|
| `hardware_software` | Hardware / electronics-leaning | Software-leaning |
| `theory_applied` | Research / theoretical | Applied / industry-facing |
| `domain_focus` | (multi-value, see below) | — |
| `work_style` | Independent, deep-focus work | Team / project-based work |
| `scale_of_systems` | Embedded / low-level, close to hardware | Large-scale / networked systems |

`domain_focus` is not a single scalar — it's a small distribution across ENET'Com's actual tracks (e.g. Telecom, Embedded Systems, Networks, Software/CS). Each answer option distributes weight across these rather than moving one slider. This is the dimension that ultimately drives program selection; the others (hardware/software, theory/applied, work style) act as tie-breakers and as material for the "why" explanation shown at the end.

### 4.2 Programs as target vectors

Each `program` has a **target vector** across the same dimensions — authored once, by hand, based on the program's real curriculum and orientation (this comes out of the program documents already ingested for the chat agent). Example shape:

```json
{
  "program_id": "telecom-eng",
  "target_vector": {
    "hardware_software": 0.4,
    "theory_applied": 0.5,
    "domain_focus": { "telecom": 0.8, "networks": 0.5, "embedded": 0.3, "software": 0.1 },
    "work_style": 0.5,
    "scale_of_systems": 0.7
  }
}
```

The user's running score vector is compared against every program's target vector via a similarity measure (cosine similarity or simple weighted distance — cosine is preferable since it's scale-invariant across dimensions of different granularity).

### 4.3 Question nodes

Each node:
```json
{
  "id": "q_04",
  "prompt": "Would you rather build the physical device or the software that runs on it?",
  "options": [
    {
      "id": "a",
      "label": "The physical device — circuits, signals, hardware",
      "weight_deltas": {
        "hardware_software": -0.6,
        "domain_focus": { "embedded": 0.5, "telecom": 0.3 }
      }
    },
    {
      "id": "b",
      "label": "The software — logic, code, applications",
      "weight_deltas": {
        "hardware_software": 0.6,
        "domain_focus": { "software": 0.5, "networks": 0.2 }
      }
    }
  ]
}
```
Nodes are pure data — no branching logic embedded in the node itself. Branching is decided by the engine at runtime (§4.4), not authored per-node. This is what makes the tree "mutating" rather than a fixed flowchart.

### 4.4 Adaptive routing algorithm

1. Maintain a running score vector, initialized to neutral midpoints.
2. After each answer, apply the selected option's `weight_deltas` to the running score.
3. Recompute similarity between the running score and every program's target vector.
4. Determine the **gap** between the top-ranked and second-ranked program.
5. **Select the next question**: from the remaining unused question pool, pick the one whose dimension(s) most affect the current top-2-3 candidates' points of difference (i.e., ask about what's still ambiguous, not what's already decided). In practice: each question is tagged with which dimension(s) it primarily informs; pick the highest-priority unresolved dimension and pull the next unused question tagged for it.
6. **Terminate** when either:
   - The gap between rank-1 and rank-2 program similarity exceeds a confidence threshold (e.g. 0.15 on a 0-1 cosine scale), **and** at least a minimum number of questions have been asked (e.g. 5, to avoid a too-short quiz even on an "easy" profile), or
   - The max question count is reached (e.g. 10).
7. On termination, return the **top 1-2 programs** (include the second only if its score is within a small margin of the first — otherwise present a single confident answer) plus the full dimension score breakdown for the explanation.

### 4.5 Why this design
This gives genuinely adaptive-feeling branching without any model involvement: it's a live nearest-neighbor search over program vectors, using each answer to narrow the field, and picking the next question by information gain rather than a fixed script. Fully deterministic, fully offline, trivially fast.

---

## 5. Data & config format

### 5.1 Quiz graph config (versioned JSON, not code)
```
/quiz-config/
  dimensions.json       -- dimension list + human-readable labels
  programs_vectors.json -- target vector per program_id
  questions.json         -- full question bank (nodes as in §4.3), each tagged with primary dimension(s)
  config.json             -- thresholds: min_questions, max_questions, confidence_gap
```
This lives outside application code so it can be revised (new questions, re-weighted vectors) without a redeploy — a simple internal admin form or direct file edit is enough for v1; no need for a full CMS.

### 5.2 Runtime state (client-side, session-scoped)
```json
{
  "session_id": "...",
  "answered": [ { "question_id": "q_04", "option_id": "b" } ],
  "running_score": { "hardware_software": 0.2, "domain_focus": { "software": 0.4, ... }, ... },
  "asked_dimensions": ["hardware_software", "domain_focus"],
  "remaining_pool": ["q_02", "q_07", "q_09", ...]
}
```

### 5.3 Output → `quiz_profiles` table (already defined in the chat agent PRD, §5.1)
```json
{
  "dimension_scores": { "hardware_software": 0.2, "theory_applied": 0.55, "domain_focus": {...}, ... },
  "recommended_program_ids": ["software-eng", "networks-eng"],
  "confidence_gap": 0.22
}
```
### 5.4 Content authoring entrypoint — single, explicit location

The build agent must isolate all quiz *content* (axes, program vectors, questions) into one dedicated folder, fully separate from engine logic, so it is the single obvious place to edit later — no content should be inlined, hardcoded, or scattered inside components or the engine module.

Implement this using whatever language/framework the rest of the app already uses — this PRD specifies the data shape and file organization, not the technology. (For reference, at time of writing the app is built in JavaScript/React; the examples below are written as plain JS modules for that reason, but the requirement is the folder structure and schema, not the syntax.)

```
/src/quiz-content/
  axes.js              -- the dimension list (source of truth for every other file)
  program-vectors.js   -- target vector per program, one entry per program
  questions.js          -- THE QUESTION BANK — authored collaboratively, see below
  config.js             -- thresholds (min/max questions, confidence gap)
```

This folder is content, not code — the build agent should treat it as a clearly-labeled "edit here" zone (a top-of-file comment block in each file stating that it's hand-authored content, not generated). The engine module (§8.3) imports from this folder but never contains axis/program/question data itself.

**`axes.js`** — the source of truth every other file keys off of:
```javascript
// axes.js — the coordinate system. Edit this list to add/remove/rename axes.
// Every program vector and every question delta must key off exactly these.

export const AXES = [
  { key: 'hw_sw',            label: 'Hardware ↔ Software' },
  { key: 'theory_applied',   label: 'Theory ↔ Applied' },
  { key: 'work_style',       label: 'Solo ↔ Team' },
  { key: 'scale',            label: 'Embedded ↔ Large-scale' },
  { key: 'dom_telecom',      label: 'Domain: Telecom',   domain: true },
  { key: 'dom_embedded',     label: 'Domain: Embedded',  domain: true },
  { key: 'dom_networks',     label: 'Domain: Networks',  domain: true },
  { key: 'dom_software',     label: 'Domain: Software',  domain: true },
];
```

**`program-vectors.js`** — one target vector per real ENET'Com program:
```javascript
// program-vectors.js — where each program sits in the axis space.
// TODO: replace placeholder programs/values once program docs are reviewed.
//
// Shape per entry:
// {
//   program_id: string,   // must match the `id` in the `programs` table (chat-agent PRD §5.1)
//   name: string,
//   vector: { [axisKey]: number },  // every axis from axes.js, 0..1, no omissions
// }

export const PROGRAM_VECTORS = [
  // TODO — authored collaboratively, one entry per real ENET'Com program.
];
```

**`questions.js`** — the actual question bank. This is the file you and I will fill in together:
```javascript
// questions.js — THE QUESTION BANK.
// This is the single source of truth for every question the quiz can ask.
// Each question targets exactly one primary axis (see axes.js) and each
// answer option carries explicit weight deltas — how much picking it moves
// the user's vector along one or more axes. Deltas are authored judgment
// calls, not computed.
//
// Shape per question:
// {
//   id: string,       // stable, unique, e.g. 'q_hw1' — never reuse/rename once live sessions reference it
//   axis: string,      // must be one of the keys in axes.js — the primary axis this question targets
//   prompt: string,    // the question text
//   options: [
//     { label: string, delta: { [axisKey]: number } },  // only include axes this option moves
//     ...
//   ],
// }
//
// AUTHORING RULES:
// - Aim for 2-3 questions per axis so the adaptive selector has room to
//   choose differently across sessions even when it lands on the same axis.
// - `delta` values are added to the running score and clamped to [0,1] —
//   keep primary-axis deltas in the -0.35..0.35 range, secondary/side-effect
//   deltas smaller (±0.05 to ±0.15), so no single answer can dominate.
// - Every question needs at least 2 options; options should pull in
//   genuinely different directions, not just phrase the same choice twice.

export const QUESTION_BANK = [
  // TODO — authored collaboratively, question by question, axis by axis.
  // Placeholder shape for reference (delete once real content is added):
  //
  // {
  //   id: 'q_hw1',
  //   axis: 'hw_sw',
  //   prompt: "Would you rather build the physical device, or the software running on it?",
  //   options: [
  //     { label: "The physical device — circuits, signals, hardware",
  //       delta: { hw_sw: -0.30, dom_embedded: 0.15, dom_telecom: 0.08 } },
  //     { label: "The software — logic, code, applications",
  //       delta: { hw_sw: 0.30, dom_software: 0.15, dom_networks: 0.08 } },
  //   ],
  // },
];
```

**`config.js`** — thresholds, kept separate so tuning doesn't require touching content:
```javascript
export const QUIZ_CONFIG = {
  MIN_QUESTIONS: 5,
  MAX_QUESTIONS: 10,
  CONFIDENCE_GAP_THRESHOLD: 0.15,
};
```

The build agent should scaffold this folder with the module structure and empty/placeholder arrays exactly as above, wire the engine (§8.3) to import from it, and leave `PROGRAM_VECTORS` and `QUESTION_BANK` empty (or with the single commented reference example) pending real content — this is intentionally the last thing filled in, not something the agent should invent.

---

## 6. Scoring & similarity

- **Similarity metric**: cosine similarity between running score vector and each program's target vector, computed per-dimension then combined (weighted average across dimensions, with `domain_focus` itself being a small cosine similarity between two distributions, folded into the overall score with a higher weight than the tie-breaker dimensions since it's the primary driver).
- **Suggested dimension weighting** in the combined score: `domain_focus` 50%, `hardware_software` 20%, `theory_applied` 15%, `work_style` 10%, `scale_of_systems` 5% — tune during content authoring/testing, not fixed in stone.
- All of this runs client-side in plain JS (or a small server route if you'd rather keep scoring logic non-public) — no backend service needed beyond fetching the config and posting the final profile for persistence.

---

## 7. Results screen

- Show top program (and second, if within margin) with:
  - A short natural-language explanation built from a **template**, not free-generated text: *"Your answers lean toward {domain_focus_label} and {theory_applied_label}, which points to {program_name}."* Fill-in-the-blank from the dimension scores, authored templates per dimension combination — keeps this deterministic too, no LLM needed even here.
  - A "Discuss this with the assistant" CTA that opens chat with the profile pre-loaded, so the agent's first message can reference the result directly and offer to go deeper (curriculum, admission stats, IEEE opportunities) via its normal tool loop.
- Always frame results as guidance, not a verdict — the explanation and UI copy should invite the user to challenge/explore further in chat rather than treat the quiz as final.

---

## 8. Debug visualization console (dev mode)

A requirement of the actual app, not a separate tool: the quiz engine must expose its live internal state so it can be watched working in real time, both for debugging and for tuning question/vector authoring later. This is a mode inside ENET'Commence itself, gated behind a dev flag — it reads the **real** engine state defined in §4-§6, never mock or synthetic data.

### 8.1 Requirement
The quiz engine's runtime state (§5.2) must be observable, not just consumable. Every value the routing algorithm (§4.4) and scoring logic (§6) compute at each step must be exposed to a UI layer as it's computed: the running score vector, the per-program similarity ranking, the confidence gap, the axis-selection reasoning behind the current question, and the traversal path so far.

### 8.2 Where it lives in the app
- A route/panel — e.g. `/quiz?debug=1`, or a toggle in a dev-only settings drawer — never shown to end users in production, gated by an environment flag (`NEXT_PUBLIC_DEBUG_QUIZ=true` or similar).
- Renders **alongside** the real quiz UI (split view: the normal question flow on one side, a live telemetry panel on the other) — not a separate app, not a separate data source. It observes the same engine instance the real user-facing quiz is running against, in the same session.

### 8.3 Implementation shape
- The quiz engine (§4-§6) should be implemented as a pure, framework-agnostic module — e.g. a single `quizEngine.js` exporting `applyAnswer(state, questionId, optionId) → newState` and `computeSimilarities(vector) → rankedPrograms`. This is good engineering practice regardless of debugging, and it's what makes the debug view essentially free to build: the debug panel just subscribes to and renders the same state object the real quiz UI is already driven by, rather than needing parallel logic or a mocked-up demo.
- Every state transition should carry its **reasoning**, not just its output. When the engine picks the next question, it should record *why* — which axis was selected, what the spread was, which two programs it was disambiguating between — as a field on the state, not just silently return the next question ID. The debug view renders this reasoning; the production quiz UI simply ignores that field.

### 8.4 Panels required
- **Vector radar** — the current running score across all axes, redrawn on every answer.
- **Program similarity ranking** — live cosine similarity per program, sorted, with the current confidence gap and threshold marked.
- **Routing rationale** — for the question currently being shown, which axis was targeted and why (spread value, which two programs it's disambiguating between).
- **Traversal path** — the actual sequence of questions asked this session, in order, each annotated with its routing rationale — a real session replay, not a simulated one.
- **Raw state dump** — the full runtime state object (§5.2), for exact-value inspection.

### 8.5 Why this matters for build quality
This is the fastest way to catch a broken or lopsided routing algorithm — an axis that's never selected, a program vector that's miscalibrated so it never leads — once real question content and program vectors are authored in Phase 2. Build it as an integrated dev-mode feature from the start, not bolted on afterward, since the engine's internal reasoning (§8.3) needs to be part of the state model from day one for this to stay cheap to add and keep working as the engine evolves.

---

## 9. Testing plan

- **Synthetic path testing**: script through the graph with programmatically generated answer sequences (e.g. "always pick hardware-leaning," "always pick software-leaning," "alternate") and confirm each converges to a sensible program within the max-depth bound.
- **Dimension coverage check**: confirm every question is reachable given the routing algorithm — no orphaned questions that never get selected because their dimension is always resolved early by other questions.
- **Vector sanity check**: once program target vectors are authored, manually verify a few "obvious" synthetic profiles (e.g. "loves hardware, dislikes software") land on the expected program before wider testing.
- **Edge case**: near-tie profiles — confirm the two-program result path (§4.7 / §7) triggers correctly rather than forcing a single answer when the data doesn't support one.

---

## 10. Build phases

**Phase 1 — Engine (content-agnostic)**
- Build the generic graph engine: scoring, routing algorithm, termination logic, config loader. Testable with placeholder dimensions/questions before real content exists.
- Build the engine as the pure state-in/state-out module described in §8.3, with routing reasoning included in state from the start.
- Build the debug visualization console (§8) against this same module, behind the dev flag — this should ship together with the engine itself, not after, since it's how Phase 2 content authoring gets validated.

**Phase 2 — Content authoring**
- Finalize dimension list against real program differentiators (needs program docs, already available from chat agent build).
- Author program target vectors.
- Author question bank (aim for 15-20 questions in the pool so the adaptive selection has real material to draw from across a 5-10 question session).
- Author result-explanation templates.

**Phase 3 — Frontend**
- Quiz UI: one question at a time, progress indicator, animated transitions.
- Results screen with explanation + cards-style program preview + chat handoff CTA.

**Phase 4 — Integration**
- Wire `quiz_profiles` persistence and chat handoff (agent reads profile as opening context, per chat PRD §8.3).
- End-to-end test: quiz → result → chat continuation, confirm agent correctly references the incoming profile in its first response.

**Phase 5 — QA & tuning**
- Run the testing plan (§8).
- Adjust dimension weights and question pool based on synthetic and real early-user results.

---

*End of PRD.*
