# Changelog

## 0.6.7 — 2026-12-04
- Cross-layer host-context SYNC guard (xlayer-hostctx-smoke): the recurring bug class of the 0.6.1-0.6.6 sweeps was "the consumer (Go face / renderer) is wired but the producer (the shell that feeds it) wasn't" — a Go face reads a host-context param (session_id / workspace) from args, but the shell never injects/declares it, so the leg is silently dead in the real shell flow while the isolated Go smoke passes. The guard makes this permanent: (1) a self-maintaining scan enumerates every Go function that reads session_id/workspace from args and requires it in a manifest — a NEW face that reads host context but is unregistered fails the build (forcing the author to register + verify the shell feeding); (2) a shell-side assertion — for model-visible faces the guard asserts the shell dispatch is an exec-taking handler (injected) or the tool spec declares the param (declared); a bare pass-through fails. Runs only in the source checkout; skips gracefully at runtime (the installed binary ships no source). Verified both directions: forward pass ok; reverting a knowledge_search injection to a bare pass-through makes the guard fail precisely.
## 0.6.6 — 2026-12-04
- Sixth-pass (widened) sweep: (1) aligned the distiller's co-use window with the read side — coUseWindow filtered out global KB edges (Workspace="") while expandLearnedAssociations expands them, so a workspace learned its association_boost WITHOUT the KB co-use signal its own retrieve consumed (the learn-use asymmetry the owner ruled "align"). coUseWindow now passes kb: endpoints like the reader. (2) KB staging concurrency: the pending.jsonl and gold entries.json read-modify-write windows were bare non-atomic (pending) / unique-tmp-but-unlocked (gold) — two concurrent stagings/promotes could clobber each other's append (a lost update). Both windows are now held under the house data.ShardLock (in-process mutex + cross-process O_EXCL .lock marker) with an atomic write, matching the 0.6.2 gold fix.
## 0.6.5 — 2026-12-04
- Fifth-pass (widened) sweep — the shell-side sync hole: the 裁决 4 learned co-use leg added in 0.6.1 (knowledge_search records memory↔KB co-use when called with a session) was DEAD CODE in the real shell flow — the Go face drives it off args[session_id], but the shell tool spec never declared session_id and the handler only passed the model's args through, so the model never sent it and the shell never injected it (the isolated Go smoke passed, a false positive). Fix: the shell now auto-injects the calling session id (agentFromExec(ctx,exec).session.id, model-optional, explicit wins) into knowledge_search AND knowledge_ingest (whose session provenance stamp had the same fragility).
## 0.6.4 — 2026-12-04
- Fourth-pass (widened) sweep — fixed a core directive-lane bug: a CONFIRMED standing directive was stored + confirmed but NEVER injected into the turn head. The renderer's directive section was wired, but its data source (globalLaneRows) pre-dated the directive type (scanned only 4 memory types) and the confirmed-gate blocked directive rows (their confirmation stamp is directive_confirmed, not the generic confirmed). Fix: globalLaneRows now scans the directive shard + the confirmed gate recognizes directive_confirmed for directives. Second half: the 0-hit minimal face dropped standing directives entirely (they should be in effect on every turn, not only when a memory row matched) — added hardDirectiveLane (hard + directive sections only, the soft global lane stays off the 0-hit face to keep the byte-stable ruling) wired into the 0-hit path. directive-lane-smoke gained the E (non-0-hit injection), E2 (0-hit injection) and workspace-stamped-directive-cutoff legs.
## 0.6.3 — 2026-12-04
- Third-pass (widened) bug sweep: fixed a 裁决 5 violation — knowledge-base gold docs leaked into the AUTO-injection pool (the pre-existing loadKnowledgePool→assemblePool path let them ride the reference/wide lane into every session's context). 裁决 5 ("KB is tool-face only, never auto-injected") is stricter than the prior behavior, so knowledge rows are now excluded from the auto-injection pool (explicit retrieve / knowledge_search still surface them). Two smokes that pinned the old behavior (rebaseline-gate wide-pool, type-lanes reference-lane) were updated to the new 裁决 5 posture; a smoke-side panic-style assertion was also fixed. NOTE: if you want the KB to keep a query-triggered reference lane (surface only when the query matches, not bulk), say so and this one exclusion reverts.
## 0.6.2 — 2026-12-04
- Second-pass bug fixes (owner "再次复盘找 bug"): (1) the onboarding marker row no longer carries the 30-day default TTL (a gate stamp must not decay out of the pool); (2) the onboarding marker row no longer rides the global injection lane (it would re-inject as a fake memory-quote every turn); (3) a manual reask now lifts a complete/declined marker to "reasked" so the re-nudge actually lands (previously a silent no-op); (4) the first-use nudge now teaches the exact save_intent payload (user_explicit/evidence/user_turn) so the standing-directive write is not downgraded to preference by the gate; (5) the gold entries.json writer uses a unique tmp name (pid+ns) — two concurrent promotes no longer clobber a half-written file.
## 0.6.1 — 2026-12-04
- Retrospective fixes (owner 复盘): (1) the source repo now carries a LICENSE with the kbs DERIVED-WORK notice (the ported rule cues are GPL + no-commercial; distribution must ship the kbs LICENSE files); (2) the first-use onboarding nudge now renders on the auto face's 0-hit path — a fresh install IS the 0-hit case, so the nudge was silently skipped on exactly the installs it was for (fixed + end-to-end smoke); (3) doc identity is content-only (the catch-rule stage + an explicit ingest of the same text dedup onto one pending doc, attributes merge last-writer); (4) ruling 4's learned co-use half: a session-scoped knowledge_search records memory↔KB co-use edges (global, no ws scope) and the retrieve-time learned expansion surfaces KB docs as neighbors; (5) documented the one-way version skew (0.6.x KB export rows are skipped by 0.5.x importers — memory rows still import).
## 0.6.0 — 2026-12-04
- Built-in knowledge base (the standalone `stennyc/kbs` plugin now lives INSIDE filemem; the write side is ported, the heavy Pyterrier/BM25 engine is not): PENDING→gold lifecycle behind the owner gate, tool-only gold search (never auto-injected), the kbs-verbatim controlled doc_kind/topic vocab, a post-catch pure-rules auto-ingest leg (zero LLM), knowledge in the export/PG medium, and dream/associate now link knowledge docs to memory rows (the 联想 extends to the KB). Global, no isolation.
## 0.5.2 — 2026-12-04
- First-use registration asks FIVE things now (owner follow-up): the original three (name / country / native language) + AI/agent familiarity + programming level. The two new answers join the profile row (preference-global); the "adapt the explanation depth to the user's level" rule joins the standing-directive row (the directive lane — no-TTL, dream-exempt).
- The windows-x64 disk probe degrades to "unknown" (the statfs syscall is unix-only — the zero-dep posture rules out x/sys).
## 0.5.1 — 2026-12-04
- First-use registration (owner 2026-12-04): the next turn of ANY session on a FRESH install (empty global pool, no marker) nudges the turn head — a polite apology + ask name / country / native language; the answer registers three global rows (profile = preference-global, the "from now on" standing rules = the directive lane with the user-verbatim evidence, the system check = fact-global). 24h cross-session re-nag gate, the 30-day declined no-nag, the manual reask; an existing pool is never nagged.
- New faces: filemem_sysprobe (the deterministic OS/disk/RAM/CPU check, fail-soft per field; the windows disk leg degrades to "unknown" — the statfs syscall is unix-only) + filemem_onboard_mark (complete / declined / reask).
## 0.5.0 — 2026-12-03
- New standing-directive lane (owner 2026-12-03): user-confirmed instruction-level rules (the user-verbatim evidence wall — LLM inference can never reach it) inject at the turn head via their own section preface; the 口B ×3 correction-repeat proposes on the pending panel, the owner confirms / declines / retires (retirement is the only exit, supersede, owner-authorized lane-local) / merges cross-project copies.
- Recall self-evolution lane: the deterministic co-use learner (learn_recall, zero LLM) + the recall_policy distiller (host-LLM draft loop with the min-N gate + guardrail clamps), per-workspace overlays + knobs file.
- Capture self-evolution (P0/P1): the capture-habit distiller on the consolidation tick (opt-in, default off).
- dsh-go ruling: profile/platform isolation RETIRED — filemem is a single global memory pool; source_profile is provenance only.
- Dream-sync guards F1–F4: the autonomous LLM faces (dream merge/contradiction, the LLM reclass) stay OFF the directive lane; directives carry no auto-TTL and never enter the archive sweep.
## Unreleased
- **Pitfall markers for resolved mistake memories (owner 2026-11-27
  「消解即坑位」ruling, D-LESSON-2 — amends the ②c "resolved/stale
  → relevance-gated" clause)**: a CONFIRMED lesson that is later
  stale / resolved / superseded now stays on the per-turn lesson lane
  as the compact 坑位 marker instead of dropping out — rendered as
  `· 坑位（已修正，别再犯）: 被 <corrected_by> 修正/替代 — <content>`
  + the tool-guidance line (point at the correction row via
  `filemem_read`, the `filemem_retrieve` fallback when the link target
  is swept). Tiers: the active open mistakes first, the pitfall ones
  after (both under the `injection.lesson.perturn_max` cap). The dream
  contradiction verdict now stamps the structured correction link
  (`corrected_by` on the stale row, the `correction_of` reverse marker
  on the winner — skipped for failure-exempt winners, the ①A red line
  keeps every LLM touch off a mechanical row). Settled rows and
  explicitly `valid_until`-expired pitfall rows fold out. The P3
  replay re-trim mirrors the two-tier admission (the live/replay
  zero-divergence rule, the lane predicate).

## 0.2.0 — 2026-11-27
- **First-class `lesson` memory lane (owner 2026-11-27「人会记错，filemem
  要记错」三判词 ①A/②c/③ + 复盘修复批)**: `lesson` is the 7th
  first-class type (`memories/lesson.json`) — the mistake / negative-
  example lane. ①A: the supersede red line keys on the
  `failure_type` METADATA (mechanical tool-failure rows stay exempt
  across every face — user supersede, dream merge/contradiction,
  supersede_confirm), so a bad turn never pollutes durable memory;
  model-authored lessons keep a normal open→resolved/stale lifecycle.
  ②c: hybrid delivery — VERIFIED lessons that are global or scoped to
  the current workspace ride a dedicated per-turn lane (top-N capped
  by `injection.lesson.perturn_max`, default 4; content never
  truncated; rides the 0-hit face too); everything else stays
  relevance-gated (the 人会记错 trust gate). ③: the minimal
  mechanical surface set (recall pool / supersede / failureFlush /
  export / scoped-delete / archive / P3 replay re-trim). The
  mechanical failure_flush lane re-lands on the lesson shard; the LLM
  reclass face accepts lesson as a target (single + batch prompts,
  both shell back-fill legs). Golden zero-regression (two
  design-driven golden updates, byte-stability proven at the binary
  level) + a reviewer 复盘修复批 (P1-1 red-line gate on the LLM
  consolidation verdicts, P2-1 catch-floor whitelist, P2-2 replay
  re-trim predicate, P2-3 hard-row dedup, P3 smalls + the P3-4 TTL
  posture ruling: default-L1 lessons never TTL-sweep — a long-lived
  mistake stays in the per-turn lane until lifecycle-folded or
  owner-deleted; an explicit L0 lesson archives out at its 30-day TTL).
- **Phone settings card completed (owner 2026-11-27「dsh-go 手机端 filemem
  设置卡完善」)**: every `Config` schema field now carries its own
  `description` — a Chinese 「title（hint）」phrase the dsh-Go phone host's
  generated card (`settings/describe` form) splits into the row title and its
  one-line hint — plus an `en` locale entry via `.i18n()` for the English UI.
  The phone card previously fell back to humanized English keys with no hint;
  it now shows labeled, hinted rows on both the volatile-only projection
  (relay / bridge fallback) and the full bridge form. The loader plumbing
  field `client` is `.hidden()` so it no longer renders as a raw JSON row.
  Web card untouched (its labels come from the shipped client.js dictionaries);
  the Go data plane and all golden paths untouched.
  Verified: `tsc` clean, the serialized schema carries 27 described fields
  (probe of `Config.toJSON()`), every zh hint ≤ 40 runes (no app-side
  ellipsize), `client_smoke` + `verify-fixes` + the local e2e batteries pass
  (the pre-existing auto_face / repeat_guard / c5 / workspace_gate drift
  fails identically at the untouched HEAD).

## 0.1.1

- **The rc1host build declares the FULL inject face (owner correction
  2026-11-27, from the supercompress session):** the earlier claim that
  the rc.1 host generation lacks the `llm` inject token was UNVERIFIED
  and wrong — downloading the 0.2.2-rc.1 registry packages shows rc.1
  ships `@deepseek-ai/dsh-llm` (registers the `llm` token, index.js
  L1816) + `@deepseek-ai/dsh-token-meter` (the `tokenMeter` token, L800)
  as standard services. The 0.1.1 rc1host build therefore declares
  `inject = ["llm", "tools", "systemPrompt"]` (identical to the full
  build): on the phone, every LLM face (the L1 handoff summary, the L2
  reclassify, the L4 rescore) runs when the profile resolves `ctx.llm` —
  no host upgrade needed. The coded deterministic floors + the route-d
  model back-fill remain the backstops when a face is absent.
- **CAVEAT (verify on-device):** the static `inject` list is the host's
  all-or-nothing activation gate — if the phone's rc.1 profile does not
  resolve `llm`, the whole plugin stays inactive. Fallback: the 0.1.0
  rc1host tarballs (tools-only inject) remain on the releases branch.
- The pool-hygiene catch guards (host-frame quarantine + the
  question-shape skips, the 2026-11-27 phone incident) and the route-d
  tool descriptions ship in this line as well.
## 0.1.0 — 2026-11-27
- First public source-free build: stripped Go data-plane daemon + minified
  JS shell. No .go / .ts source ships in any artifact (the packaging step
  aborts on a single source-artifact leak in the archive listing).
- Targets: linux-x64, linux-arm64 (aarch64), darwin-x64, darwin-arm64
  (Apple Silicon), windows-x64.
- **rc1host variants** (the dsh-Go phone host, the 0.2.2-rc.1 DSH
  generation): `filemem-dsh-0.1.0-rc1host-{linux-arm64,linux-x64}` — the
  inject list drops the `llm` token (absent in the rc.1 generation; the
  .rc1probe audit), the LLM-dependent faces take their deterministic
  floors, and the data plane + guidance section run fully active. Verified
  on a real rc.1 host (the headless boot + the guidance contribution).
- **Self-contained builds**: the two runtime deps (dsh-tools, schemastery)
  are inlined into the bundle; a folder-copy / file:-link install needs no
  registry. The stale `schemastery@^0.2.2-rc.5` constraint (unresolvable
  on the public registry — the true root cause of the 2026-11-27 phone
  install failures) is gone.
- The daemon gained windows portability: the unix signal-0 pid probes and
  the cross-daemon flock pair moved to build-tagged primitives (the
  windows legs use OpenProcess / LockFileEx+UnlockFileEx).
- The host-generation install gate: `engines.dsh` (full: `>=0.2.2-rc.5`;
  rc1host: `>=0.2.2-rc.1`).
- Delivery: the dist repo's `releases` branch (fetch + checksum via
  install.sh / install.ps1; the rc1host variant selects
  `install.sh 0.1.0-rc1host`); the GitHub release page carries the same
  artifacts as a cosmetic extra.

- **Phone-ergonomics pass (owner phone feedback, same day):** the tarball
  top-level directory is unified to `filemem-dsh-<version>` across variants
  (the marker stays on the archive file name); `install.sh` gained the
  variant flag (`install.sh rc1host`) plus host-generation auto-detection;
  `install-node.mjs` is the pure-node fetch+verify+extract installer for
  proot userlands without curl/wget (node 24 preinstalled on the phone);
  the README carries the pnpm peer-warning note and the dsh-Go restart
  semantics (kill the engine process, the App supervisor relaunches it).
- **Delete-face safety fix (owner incident 2026-11-27):** the single-row
  delete leg (`id` / `key`) now carries the same dry-run-first posture as
  the scoped-predicate leg — a call without an explicit `dry_run=false`
  LOCATES the row and reports it (`found` + home shard(s)) without writing
  anything; the physical delete only happens on the explicit execute
  re-call. The incident: a dry-intent single-row delete returned
  `deleted: true` and the row was physically gone (the dry-run leg had
  only ever been spelled on the predicate leg). The selftest now covers
  both legs of the single-id path.
- **rc1host retrieve / handoff fix (owner incident 2026-11-27 #6):** on
  the rc.1-generation host the `llm` property ACCESS throws (`cannot get
  property "llm" without inject` — the reflect accessor does not return
  undefined for an undeclared token), so the previous `!ctx?.llm` value
  guard blew up before it could reach the deterministic floor. The
  single choke point (`oneShotLLM`) now wraps the access itself
  (the exported `llmFace`); every LLM face (the L1 handoff summary,
  the L2 reclassify, the L4 retrieve rescore) degrades to its coded
  floor on rc1host. Verified with a throwing-accessor simulation
  harness against the real tool executors.
- **Route d (owner ruling 2026-11-27): the model-issued LLM back-fill.**
  When the host LLM face is unavailable (the rc1host hosts: no `llm`
  inject token; the full hosts: a transient LLM miss), the
  `filemem_handoff_extract` floor response carries a `model_directive`:
  the calling model authors the handoff summary itself and back-fills it
  via the existing `filemem_llm_result op=handoff_summary` face — the Go
  data plane upgrades the pending handoff row and stamps `llm_used=true`.
  No host LLM API and no key management; any host generation. The
  tool-surface descriptions (the `handoff_extract` + `llm_result` faces)
  spell the channel so the model knows it before it ever hits the floor.
  Verified end-to-end under a throwing-accessor rc.1 simulation (floor
  + directive -> model back-fill -> the `llm_used=true` row in the pool).
- **Naming (owner ruling 2026-11-27): the display name is now 中枢省**
  (filemem-dsh stays the engineering anchor — the package / tool prefixes /
  daemon name / the store dir are unchanged, so installed phones migrate
  nothing). 中枢省 (the edict-drafting core organ) is chosen over
  memory-only names: the system is the agent's affairs hub (the records,
  the execution, the hand-offs, the adjudication, the cross-device
  consensus), not a memory store. The Chinese display surfaces (the
  locale meta title + the README) carry it; the English package
  descriptions keep the engineering framing.
- **Pool-hygiene fix (owner phone check 2026-11-27): the auto-catch
  no longer pollutes the confirmed pool with host frames or user
  questions.** The phone store had two confirmed noise facts riding the
  every-round global injection: (a) a runtime-context snapshot (the
  harness GUI URL / approval-policy / skill-catalog frames — the L0
  url keyword hit inside the host frame, the whole block was saved and
  auto-confirmed); (b) the user QUESTION "完成了，这次安装有没有遇到什么
  问题…" (an ellipsis-terminated question slipped the ?/？ endings). Three
  guards: the host-frame opener list now includes the DSH harness /
  dsh-Go runtime frames (Current runtime context / Current DSH / the
  approval-policy notice / the AGENTS instructions / the skill catalog /
  the [filemem-memory] self-injection block / the elapsed-time line);
  a lane-keyword hit inside a question-shaped utterance is SKIPPED (the
  question shape wins over the keyword, the explainable
  skipped_interrogative floor); the fact-candidate aperture rejects a
  terminal ellipsis + the interrogative particles (吗/呢/吧 anywhere;
  是否/有没有/能不能/为什么/怎么/可否 in the last 10 runes — a negated
  assertion like "没有遇到任何问题" stays a fact). Selftest covers all
  four shapes.