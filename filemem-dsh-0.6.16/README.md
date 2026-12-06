# 中枢省 (filemem-dsh, public build)

The DSH agent's affairs core (the 中枢省): a Go data-plane daemon (the
persistent memory pool, auto-injection, L1 handoff, the plans + scheduled
faces, the shared-memory faces) behind a thin minified JS shell — 记 / 办 / 传 / 定
(the records, the execution, the hand-offs, the adjudication). This distribution is the **source-free public build** — the
daemon ships as a stripped native binary and the shell as minified modules.
Development source is not distributed.

## Requirements
- A DSH host with the `@deepseek-ai/dsh-*` packages in the host install (the
  DSH host provides them — see the peer-note under Install).
  - the **full build** runs on the rc.5-generation host (`0.2.2-rc.5`);
  - the **rc1host build** runs on the rc.1-generation host (the dsh-Go phone
    engine, `0.2.2-rc.1`) — the LLM-dependent faces take their deterministic
    floors there, everything else is fully active.
- Node >= 20 to run the shell; the daemon binary is native — no toolchain needed.
- The builds are **self-contained**: the two runtime deps (dsh-tools,
  schemastery) are inlined into the bundle, so a folder-copy / `file:` install
  needs no registry access.

## Install
One-liner (the installer lives on the dist repo's main branch; it fetches the
tarball + `SHA256SUMS` from the releases branch, verifies, extracts):

```sh
# unix — the variant is auto-detected from the running DSH host generation
# (rc.1..rc.4 hosts get the rc1host build automatically):
curl -fsSL https://raw.githubusercontent.com/stennyc/filemem-dsh-dist/main/install.sh | sh

# force a variant explicitly (the second argument):
curl -fsSL https://raw.githubusercontent.com/stennyc/filemem-dsh-dist/main/install.sh | sh rc1host
```

**No curl/wget available?** (the dsh-Go phone proot userland: node is
preinstalled, the download tools are not) — the pure-node installer does the
fetch + the checksum (node:crypto) + the extract (tar):

```sh
node -e "fetch('https://raw.githubusercontent.com/stennyc/filemem-dsh-dist/main/install-node.mjs').then(r=>r.arrayBuffer()).then(b=>require('fs').writeFileSync('/tmp/install-node.mjs', Buffer.from(b)))"
node /tmp/install-node.mjs rc1host    # the phone host; omit the arg on rc.5 desktops
```

```powershell
# windows
powershell -c "irm https://raw.githubusercontent.com/stennyc/filemem-dsh-dist/main/install.ps1 | iex"
```

Manual: download `filemem-dsh-<version>[-rc1host]-<platform>.tar.gz` from
https://github.com/stennyc/filemem-dsh-dist/tree/releases and verify with the
branch's `SHA256SUMS`. The top-level directory inside every tarball is
`filemem-dsh-<version>` (the variant marker is on the archive FILE name only,
not the directory). Then add the extracted directory as a `file:` dependency in
your DSH profile's `package.json` and install:

```sh
cd <your-dsh-profile-dir>
pnpm add <path-to-extracted>/filemem-dsh-<version>

> Use a `file:` dependency (or the bare path above), NOT a `link:`
> one, when the extracted directory sits OUTSIDE the profile tree:
> `link:` resolves peer dependencies against the linked directory's
> path and fails on the phone profile, while `file:` copies a real
> entry into `node_modules` so the peers resolve from the profile
> layer.
```

> **Peer warning note:** when installing by path, pnpm prints
> "The linked dependency will not resolve the peer dependencies…" — the peers
> (`@deepseek-ai/cordis`, the `dsh-*` services) are provided by the DSH host
> install (e.g. `/opt/dsh` on the phone). The warning is expected and harmless;
> the plugin loads from the host's tree.

Finally, the host must reload the plugin (desktop: restart the DSH host
process). On the **dsh-Go phone** there is no "restart the host" button — see
the phone section's last step.

The bundle patch row (`cordis.patch.yml`, shipped in the package) mounts the
plugin: 14-face tool surface + L1 handoff + the settings panel
(the panel is generation-aware: on a host without the settings-form
primitives — the rc.5+ DSH package — it renders a read-only note and the
knobs stay editable through the config row below, instead of the page
crashing). Store root
defaults to `~/.dsh/filemem` (per-user isolated).

## On a phone (dsh-Go, the 0.2.2-rc.1 host generation)

The phone engine ships the rc.1 DSH generation. **Correction (2026-11-27,
supercompress session ruling):** rc.1 DOES ship `@deepseek-ai/dsh-llm`
(registers the `llm` token) + `dsh-token-meter` as standard services — the
earlier "rc.1 has no `llm` token" claim was unverified/wrong (verified by
downloading the 0.2.2-rc.1 registry packages). Use the **rc1host** build:
from 0.1.1 it declares the FULL inject face (`llm` included), so every
LLM-dependent face (the L1 handoff summary, the L2 reclassify, the L4
rescore) runs on the phone when the profile resolves `ctx.llm`; the coded
deterministic floors + the route-d model back-fill hold when a face is
absent. The data plane (the 14-face tool surface) and the guidance section
are fully active — verified on a real rc.1 host.

> **All-or-nothing caveat (verify on-device after install):** the static
> `inject` list is the host's activation gate — if the phone's rc.1
> profile does NOT resolve `llm`, the whole plugin stays inactive (worse
> than the 0.1.0 floor build). If that happens, fall back to the 0.1.0
> rc1host tarball (tools-only inject, still on the releases branch).

**When a face is absent — the floors + route d (the 2026-11-27 fixes):**
if the phone profile does NOT resolve `ctx.llm` (the all-or-nothing gate
falls through) or the provider is unconfigured, the plugin's own LLM calls
degrade to the coded floors above — and the LLM work is still NOT lost:
**route d** — when `filemem_handoff_extract` returns its deterministic
floor, the response carries a `model_directive`: the calling agent (the
App's own model, running on the App's own provider) may author the
handoff summary and back-fill it through the existing `filemem_llm_result`
face (`op: "handoff_summary"`) — the pending handoff row upgrades to
`llm_used: true` with no host LLM API and no key management. The same
floor + directive posture also protects the `filemem_retrieve` L4 rescore
and the `filemem_write` L2 reclassify passes (their property-access
guards return the deterministic result instead of throwing).

The steps (all in the App's "terminal" page):

```sh
# 1. get the tarball (proot has no curl/wget — use the node one-liner):
node -e "fetch('https://raw.githubusercontent.com/stennyc/filemem-dsh-dist/releases/filemem-dsh-0.1.1-rc1host-linux-arm64.tar.gz').then(r=>r.arrayBuffer()).then(b=>require('fs').writeFileSync('/tmp/fm.tar.gz', Buffer.from(b)))"

# 2. extract + place it under the plugins directory (the directory name is
#    filemem-dsh-0.1.1 — no variant suffix):
tar -xzf /tmp/fm.tar.gz -C /tmp
cp -r /tmp/filemem-dsh-0.1.1 /root/.dsh/dsh-go/plugins/filemem-rc1

# 3. install into the profile the App's engine runs (usually `web` — the
#    App boots its engine with that profile; check yours with
#    `ls /root/.dsh/profiles/`): dsh plugin add takes effect without a restart
dsh plugin --profile web add /root/.dsh/dsh-go/plugins/filemem-rc1

# 4. make the running engine pick it up: kill the engine process — the App's
#    supervisor relaunches it automatically (or simply close and reopen the
#    App). There is no user-facing "restart the host" on the phone.
#    (the engine process is the `dsh web` / bin.js web one, visible with `ps`)
```

**Tuning the knobs on the phone (the P5-pattern owner block):** the
package ships the phone-side settings pair — `docs/phone-settings.md`
(the owner-facing block: where it goes, the whole-config-restate rule,
the verification + reversibility steps) and `docs/phone-settings-brief.md`
(a self-contained brief for the phone-side agent, the P5-phone-agent
pattern; hand it to the App's agent to apply the owner's values without
the browser settings card). The block restates the plugin row's
`config:` in the phone's profile override layer (`<profile>/
cordis.patch.yml` — survives host upgrades; the install-layer row's
shipped defaults are the baseline values in §3 of the brief).

Desktop hosts on the rc.5 generation: use the plain `filemem-dsh-<version>-*`
tarballs (the full LLM faces are active there — same face the 0.1.1+
rc1host build declares now).

## Configure
All knobs are the volatile config fields restated in the package's
`cordis.patch.yml` (injected into the active profile row, patch-replaces-whole-config
semantics). The settings panel in the Web GUI's Plugins page edits the same
fields live (the mirror-into-decay.json knobs need no restart; the Go data
plane hot-reads them). `daemonPath` / `storePath` stay patch-row fields — point
`daemonPath` at `dist/filemem-go` inside the package if you move the install.
The row's `config:` maps 1:1 onto the Config schema (patch replaces whole
config, no merge — the dsh-base contract). The settings card edits the
volatile fields live (no restart); the non-volatile fields (storePath /
daemonPath) re-apply the plugin.

## Update checks (the self-check-for-updates face)

On host activation the plugin quietly checks the dist releases branch for
a newer version (24h-cached, no user action, every hiccup silent). When
one exists, the step-tail carries a one-line update offer: the agent
presents the three options (立即更新 / 暂不更新 / 此版不再问) and records the
choice in the memory pool (`update-quiet-until <ISO+7d>` = a 7-day quiet
window; `update-skip <version>` = never re-ask that version — a newer one
re-arms). An ignored offer comes back at most once a week.

## Uninstall
`pnpm remove @stennyc/filemem-dsh` in the profile (on dsh-Go:
`dsh plugin --profile web remove @stennyc/filemem-dsh` + delete the plugins
directory), then delete `~/.dsh/filemem` if you also want the local memory
pool gone.

## Security posture
- The daemon is a closed binary: verify the release checksums before use.
- The memory pool is local to your home; the central shared pool (PostgreSQL)
  is opt-in and off by default.
- The package carries no install scripts (`postinstall` etc.) — the host side
  executes nothing beyond the normal plugin load.


## Notes (the 2026-11-27 phone verification pass)

- **No `zstd` CLI needed**: the transcript-evidence read (the draft-refine
  last-closed leg) now runs through the daemon's own native zstd
  decompression (the `--dsh-evidence` one-shot); hosts without the system
  `zstd` binary are fully supported.
- **Settings panel on the dsh-Go phone host**: the panel's form primitives
  ship from the DSH rc.5 generation; the rc.1 phone host does not carry
  them, so the panel shows a read-only "unavailable in this generation"
  note there. Every panel knob is the same field as the config row in
  `cordis.patch.yml` — edit the row directly on a generation without the
  primitives, or run the panel on a rc.5+ host.
