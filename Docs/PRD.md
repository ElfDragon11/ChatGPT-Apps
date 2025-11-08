# Quiz Me — Apps SDK PRD

## 1. Summary

A focused education app for ChatGPT that generates and runs short multiple‑choice quizzes with step‑by‑step explanations. Primary launch scope is Calculus II integrals, with an extensible topic model for other STEM domains.

**One‑line value**
Generate a 20‑question quiz on a specific topic, take it in a fullscreen flow, and review results with explanations and weak‑area drills.

**Why it fits Apps SDK**
Single job, predictable IO, minimal input, conversational entry, fast UI in inline or fullscreen. No external accounts required for MVP.

---

## 2. Goals and Non‑Goals

**Goals**

* Let a user say “Quiz me for my Calculus 2 test covering integrals” and immediately run a 20‑question MCQ quiz with explanations.
* Provide clear feedback per question and a results summary with topic breakdown.
* Persist lightweight widget state so the model and UI can resume context in the next turn.
* Ship with quality and safety rails: unambiguous questions, one correct option, compact solutions.

**Non‑Goals**

* No long‑form lessons, textbooks, or tutoring chat beyond brief explanations.
* No third‑party account linking in MVP.
* No ads, marketing prompts, or unrelated notifications.

---

## 3. Users and Scenarios

* **Student cramming**: “Do 10 hard questions on improper integrals.”
* **Daily practice**: “Give me 5 warm‑ups on u‑substitution.”
* **Remediation**: “Drill my mistakes from last session.”

---

## 4. Success Metrics

* Time‑to‑first‑question under 2 seconds after Start.
* Quiz latency per question under 500 ms for rendering and 2 seconds for generation.
* Accuracy hygiene: 0 ambiguous stems detected in smoke suite, 0 multiple‑key errors in CI.
* Session completion rate over 70 percent for default 20‑item quizzes.

---

## 5. System Overview

The app is an MCP server that exposes quiz tools and serves a bundled UI component. The ChatGPT host renders an inline card for setup and a fullscreen runner for the quiz. The model calls tools to generate items, submit answers, and finalize results. Minimal state is mirrored in widget state for continuity.

---

## 6. Tool Contract

One job per tool. Explicit schemas. Predictable outputs.

### 6.1 display_quiz

Builds a question set with distractors and returns a quiz ID and items.

```json
{
  "name": "display_quiz",
  "title": "Generate a quiz",
  "description": "Use this when the user asks to start a quiz on a topic.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "topic": { "type": "string", "description": "Domain like Calculus II" },
      "subtopics": { "type": "array", "items": { "type": "string" } },
      "difficulty": { "type": "string", "enum": ["easy","medium","hard","adaptive"], "default": "medium" },
      "num_questions": { "type": "integer", "minimum": 1, "maximum": 50, "default": 20 },
      "format": { "type": "string", "enum": ["mcq"], "default": "mcq" }
    },
    "required": ["topic"]
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "quiz_id": { "type": "string" },
      "items": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "id": { "type": "string" },
            "stem_markdown": { "type": "string" },
            "choices": { "type": "array", "items": { "type": "string" }, "minItems": 4, "maxItems": 4 },
            "correct_index": { "type": "integer", "minimum": 0, "maximum": 3 },
            "explanation_markdown": { "type": "string" },
            "tags": { "type": "array", "items": { "type": "string" } },
            "difficulty": { "type": "string" }
          },
          "required": ["id","stem_markdown","choices","correct_index","explanation_markdown"]
        }
      }
    },
    "required": ["quiz_id","items"]
  },
  "annotations": { "readOnlyHint": true },
  "_meta": {
    "openai/outputTemplate": "ui://widget/quiz.html",
    "openai/toolInvocation/invoking": "Generating quiz",
    "openai/toolInvocation/invoked": "Quiz ready"
  }
}
```

### 6.2 submit_answer

Grades one question.

```json
{
  "name": "submit_answer",
  "title": "Submit answer",
  "description": "Use this after a user selects an option.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "quiz_id": { "type": "string" },
      "question_id": { "type": "string" },
      "selected_index": { "type": "integer", "minimum": 0, "maximum": 3 }
    },
    "required": ["quiz_id","question_id","selected_index"]
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "correct": { "type": "boolean" },
      "correct_index": { "type": "integer" },
      "explanation_markdown": { "type": "string" }
    },
    "required": ["correct","correct_index"]
  },
  "annotations": { "readOnlyHint": true }
}
```

### 6.3 finish_quiz

Computes summary analytics.

```json
{
  "name": "finish_quiz",
  "title": "Finish quiz",
  "inputSchema": { "type": "object", "properties": { "quiz_id": { "type": "string" } }, "required": ["quiz_id"] },
  "outputSchema": {
    "type": "object",
    "properties": {
      "score": { "type": "integer" },
      "percent": { "type": "number" },
      "breakdown": { "type": "array", "items": { "type": "object", "properties": { "tag": { "type": "string" }, "correct": { "type": "integer" }, "total": { "type": "integer" } }, "required": ["tag","correct","total"] } }
    },
    "required": ["score","percent","breakdown"]
  },
  "annotations": { "readOnlyHint": true }
}
```

### 6.4 regenerate_question optional

Swap an item marked too easy hard unclear.

---

## 7. UI Components and Display Modes

**Inline card launcher**

* Controls: Topic, difficulty, number of questions, Start.
* Shows last score and weak areas from widget state.
* On Start calls `display_quiz` then requests fullscreen.

**Fullscreen quiz runner**

* One question per screen. LaTeX support inside Markdown.
* Radio group with four choices. Submit reveals correctness and a concise explanation then Next.
* Progress indicator Q x of N plus optional timer.
* Accessibility: focus order, ARIA roles, keyboard shortcuts 1 to 4 Enter N.
* Mobile: avoid fixed heights. Respect `displayMode` and `maxHeight`.

**Results view**

* Score percent time breakdown by tag. Buttons: Review all Retry same settings Drill weak areas.
* Optional export errors as CSV or Anki deck post‑MVP.

**No PiP in MVP**

---

## 8. Component Bridge and State

* Hydrate from `window.openai.widgetState` on mount. Persist minimal state after each user action via `window.openai.setWidgetState` including topic difficulty lastScore weakTags.
* Request fullscreen when the user starts or resumes a quiz. Use `window.openai.requestDisplayMode({ mode: "fullscreen" })`.
* Use `window.openai.callTool` from the iframe to submit answers and finish the quiz when the host permits widget to tool calls.
* Keep widget state under 4k tokens. Do not store raw item banks in widget state.

---

## 9. Content Quality Rules

* Every item must include one correct answer and three plausible distractors derived from common errors sign mistakes substitution pitfalls boundary conditions.
* Difficulty knobs

  * easy direct antiderivatives constants
  * medium trig integrals partial fractions basic integration by parts
  * hard improper integrals tricky substitution multi‑step parts
  * adaptive increase difficulty after two consecutive correct decrease after two wrong
* Explanations are concise 2 to 6 lines with the main insight and one worked step. Avoid verbose derivations.
* Validation suite asserts keys unique correctness index 0 to 3 LaTeX rendered braces balanced.

---

## 10. Data Model and Storage

**MVP storage**

* In memory for dev or SQLite PostgreSQL single table for quizzes and results.
* Records: quiz id created at topic difficulty items jsonb results jsonb summary jsonb.

**Retention**

* Ephemeral by default clear data when session finishes unless user opts to Save history. If saved retain for 30 days and allow delete on demand.

**PII**

* No PII collected. Topic and aggregates only.

---

## 11. Security and Privacy

* Minimal data. No external access or write actions.
* CSP on component resource restrict to our host only. Bundle assets locally.
* If we later add accounts implement OAuth and scope‑based access to saved history. Disclose scopes and require confirmation for any write.
* Redact logs. Use correlation ids. Cap payload sizes.

---

## 12. Metadata and Discovery

**Connector name** Quiz Me STEM
**Connector description** Use this when the user wants a short multiple‑choice quiz with step‑by‑step explanations on a specific math topic
**Tool names** quiz.generate submit answer finish
**Tool descriptions** Start with Use this when … language and enumerate parameters and safe ranges
**Golden prompts**

* Direct Quiz me for 20 medium integrals questions
* Indirect Warm up with u‑substitution
* Negative Ask to write an essay should not trigger
  Iterate names and copy based on analytics.

---

## 13. Accessibility and Internationalization

* WCAG focusable controls labels aria‑live feedback regions.
* Math rendered via inline LaTeX. No color‑only signaling.
* Copy and numeric formatting locale friendly in future. MVP English.

---

## 14. Performance and Limits

* Generation batch size up to 20 items. Stream and render first item as soon as ready optional.
* Guardrails on input num questions 1 to 50 and topic whitelist for MVP.
* Enforce server timeouts and return graceful errors with retry affordances.

---

## 15. Errors and Edge Cases

* Ambiguous or unsolvable stem regenerate automatically once then show Replace question option.
* Oversized prompts fall back to default topic and explain adjustments.
* Network or CSP failure show inline recovery and link to retry.

---

## 16. Testing and QA

**Unit** question validator distractor generator schema conformance
**Golden prompts** regression on discovery behavior
**Accessibility** keyboard and screen reader smoke tests
**Manual** 50 item sample hand checks for correctness
**Load** 50 concurrent sessions target 200 ms server time per tool call averaged

---

## 17. Analytics and Telemetry

* Count tool calls generate submit finish latency and error rates.
* Outcome metrics completion rate average score drop‑off question.
* No user identifiers in MVP. Use session ids.

---

## 18. Release Plan

**MVP** Calculus II integrals only. Inline card plus fullscreen runner. Local storage. No auth.
**R1** Saved history weak‑area drills import syllabus bullets adaptive mode on by default.
**R2** Additional STEM topics Algebra Physics basic Statistics. Export to Anki CSV.

---

## 19. Acceptance Criteria

* User can start a quiz from a natural prompt and complete 20 questions without leaving ChatGPT.
* Each item shows one correct key and a short explanation. No ambiguous items in smoke suite.
* Results page shows breakdown by tags and offers replay.
* Widget state persists topic and last score across turns.
* All network requests respect CSP and load within performance targets.

---

## 20. Implementation Notes

**Server** Python or TypeScript MCP SDK register tools and the component resource template with `_meta` including widget description CSP and output template mapping.
**Component** Single React bundle compiled and inlined into `quiz.html`. Use the host bridge APIs for display mode state and tool calls.
**Build** CI runs validators and lints item content. Bundle with Vite or esbuild and inline assets. CSP snapshot lists no external domains.
**Deploy** Any HTTPS host Fly Render Cloud Run. Provide stable `/mcp` endpoint. Optionally use ngrok for local tests.

---

## 21. Appendix A — Sample Component HTML Skeleton

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>/* minimal reset and focus styles */</style>
  </head>
  <body>
    <div id="root">Loading…</div>
    <script>
      // Hydrate state
      const state = window.openai?.widgetState || {};
      // Request fullscreen when starting
      async function goFullscreen() {
        await window.openai?.requestDisplayMode({ mode: "fullscreen" });
      }
      // Persist state after updates
      async function saveState(next) {
        await window.openai?.setWidgetState(next);
      }
      // Tool call example
      async function grade(qid, sel) {
        return window.openai?.callTool?.("submit_answer", { quiz_id: state.quizId, question_id: qid, selected_index: sel });
      }
    </script>
    <script>/* inlined compiled React bundle */</script>
  </body>
</html>
```

---

## 22. Appendix B — Question Template Heuristics

* Integrals u‑substitution pick u from inner composite function verify du scaling add common mistake distractors missing constant wrong sign wrong substitution.
* Integration by parts choose f and g so that derivative simplifies and integral is solvable include distractor with swapped roles or missing boundary term.
* Trig integrals use identities to reduce powers include distractor that applies identity incorrectly.
* Improper integrals include limit evaluation and convergence condition include distractor with incorrect limit handling.

---

## 23. Open Questions

* Do we stream questions item by item to reduce initial latency.
* Do we add a timer and optional time pressure mode.
* How soon do we need localization.


