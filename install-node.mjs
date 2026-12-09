#!/usr/bin/env node
// filemem-dsh installer for environments without curl/wget (the dsh-Go
// phone proot userland: node 24 is preinstalled, the download tools are
// not). Fetches the tarball + SHA256SUMS from the dist repo's releases
// branch over https (node's global fetch), verifies the checksum with
// node:crypto (no sha256sum binary needed), and extracts with tar.
//
// Usage:  node install-node.mjs [rc1host|dshgo]
//   no arg      = the full build (rc.5-generation hosts)
//   rc1host     = the rc.1-host build (dsh-Go phone engine)
//   dshgo       = the DSHGO variant (the dsh-go APP-native phone format:
//   the data-plane engine + the native-half leg; phone-only, linux-arm64 PRoot;
//   auto-lands in $DSH_HOME/dsh-go/plugins/filemem-dsh + auto-registers
//   into the web profile via `dsh plugin --profile web add`)
// The target platform is derived from the running node (arch + platform).
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = "https://raw.githubusercontent.com/stennyc/filemem-dsh-dist/releases";
const VARIANT = process.argv[2] === "rc1host" ? "rc1host" : process.argv[2] === "dshgo" ? "dshgo" : "";

// platform -> the releases-branch target name
function targetName() {
  const p = process.platform, a = process.arch;
  if (p === "linux" && (a === "x64" || a === "amd64")) return "linux-x64";
  if (p === "linux" && (a === "arm64" || a === "aarch64")) return "linux-arm64";
  if (p === "darwin" && a === "arm64") return "darwin-arm64";
  if (p === "darwin" && a === "x64") return "darwin-x64";
  if (p === "win32" && (a === "x64" || a === "arm64")) return "windows-x64";
  throw new Error("unsupported platform: " + p + "-" + a + " (the releases branch ships: linux-x64, linux-arm64, darwin-x64, darwin-arm64, windows-x64)");
}
const TARGET = targetName();

async function main() {
  // resolve the newest version on the branch (the rc1host variant pairs
  // with the same version line)
  const sumsUrl = BASE + "/SHA256SUMS";
  const sums = (await (await fetch(sumsUrl)).text()).trim().split("\n");
  const versions = [...new Set(sums.map((l) => {
    const m = l.match(/filemem-dsh-([0-9][0-9.]*)(-rc1host|-dshgo)?-(?:linux|darwin|windows)-[\w]+\.tar\.gz/);
    return m ? m[1] : null;
  }).filter(Boolean))].sort().pop();
  // 0.6.17: the dshgo leg fetches the FULL main package (the 一包一 profile
  // split: the main tar no longer carries the dshgo leg — the bare-name
  // seat package carries it; the -dshgo tarball name only existed ≤0.6.16).
  // 0.6.27+: the phone main package is the rc1host VARIANT tarball
  // (filemem-dsh-<ver>-rc1host-linux-arm64.tar.gz); the bare -linux-arm64
  // main name only existed on the ≤0.6.17 channel era. The channel is
  // latest-only (each batch replaces the prior set), so probe both: the
  // rc1host naming first, the bare name as the ≤0.6.17 fallback.
  let file;
  if (VARIANT === "dshgo") {
    const rc1file = "filemem-dsh-" + versions + "-rc1host-" + TARGET + ".tar.gz";
    file = sums.some((l) => l.includes("  " + rc1file)) ? rc1file : "filemem-dsh-" + versions + "-" + TARGET + ".tar.gz";
  } else {
    file = "filemem-dsh-" + versions + (VARIANT ? "-" + VARIANT : "") + "-" + TARGET + ".tar.gz";
  }
  const line = sums.find((l) => l.trimEnd().endsWith("  " + file) || l.includes("  " + file));
  if (!line) { console.error("no checksum row for " + file + " — check the variant flag"); process.exit(1); }
  const want = line.trim().split(/\s+/)[0];

  console.log("fetching " + file + " ...");
  const buf = Buffer.from(await (await fetch(BASE + "/" + file)).arrayBuffer());
  const got = crypto.createHash("sha256").update(buf).digest("hex");
  if (got !== want) { console.error("CHECKSUM MISMATCH for " + file); process.exit(1); }
  console.log(file + ": checksum ok");

  const tmp = path.join(os.tmpdir(), file);
  fs.writeFileSync(tmp, buf);
  const r = spawnSync("tar", ["-xzf", tmp], { stdio: "inherit" });
  if (r.status !== 0) { console.error("tar extraction failed (is tar available in this environment?)"); process.exit(1); }
  fs.unlinkSync(tmp);
  const dir = "filemem-dsh-" + versions;
  console.log("");
  console.log("extracted: " + path.join(process.cwd(), dir));
  // The dshgo variant (0.6.17, the 一包一 profile split, owner 2026-12-06
  // decision_1796559103): the phone seat is its OWN BARE-NAME package
  // (filemem-dshgo-native — the dsh-supercompress-dshgo-native model: the
  // closed main package's subpath row can never associate the dshgo half,
  // the manifest panels vanish on the phone; the bare-name seat owns the
  // dshGo manifest + the panel handlers, the shared Go daemon rides the
  // main-package path). The legacy main-package seat dir
  // (plugins/filemem-dsh, the pre-0.6.17 leg-carrying install) is retired —
  // the App's stale entry drops on the next engine restart.
  if (VARIANT === "dshgo") {
    const dshHome = process.env.DSH_HOME || "/root/.dsh";
    const phone = fs.existsSync("/etc/dsh-app/runtime.json") || fs.existsSync(path.join(dshHome, "dsh-go"));
    if (!phone) {
      console.log("not a dsh-Go phone host — copy the extracted dir into your plugins dir and register manually");
      return;
    }
    // the highest version seen on the branch (the seat + the main share it).
    const seatTar = "filemem-dshgo-native-" + versions + "-linux-arm64.tar.gz";
    const seatLine = sums.find((l) => l.trimEnd().endsWith("  " + seatTar) || l.includes("  " + seatTar));
    if (!seatLine) { console.error("no checksum row for " + seatTar + " — the seat package is not on the releases branch yet"); process.exit(1); }
    const seatWant = seatLine.trim().split(/\s+/)[0];
    console.log("fetching " + seatTar + " ...");
    const seatBuf = Buffer.from(await (await fetch(BASE + "/" + seatTar)).arrayBuffer());
    const seatGot = crypto.createHash("sha256").update(seatBuf).digest("hex");
    if (seatGot !== seatWant) { console.error("CHECKSUM MISMATCH for " + seatTar); process.exit(1); }
    console.log(seatTar + ": checksum ok");
    const stmp = path.join(os.tmpdir(), seatTar);
    fs.writeFileSync(stmp, seatBuf);
    const s2 = spawnSync("tar", ["-xzf", stmp], { stdio: "inherit" });
    if (s2.status !== 0) { console.error("seat tar extraction failed"); process.exit(1); }
    fs.unlinkSync(stmp);
    const seatDirName = "filemem-dshgo-native-" + versions;
    const seat = path.join(dshHome, "dsh-go", "plugins", "filemem-dshgo-native");
    fs.rmSync(seat, { recursive: true, force: true });
    fs.cpSync(seatDirName, seat, { recursive: true });
    // the shared Go daemon path: the main package's dist/ (the seat's leg
    // connects to it over IPC; the seat NEVER re-ships the daemon).
    if (fs.existsSync(dir + "/dist")) {
      const shared = path.join(dshHome, "dsh-go", "plugins", "dist");
      fs.rmSync(shared, { recursive: true, force: true });
      fs.cpSync(dir + "/dist", shared, { recursive: true });
      console.log("shared daemon path updated: " + shared);
    }
    // the legacy main-package seat (the leg-carrying pre-0.6.17 form) retires.
    const legacy = path.join(dshHome, "dsh-go", "plugins", "filemem-dsh");
    fs.rmSync(legacy, { recursive: true, force: true });
    console.log("legacy seat retired: " + legacy + " (the App's stale entry drops on the engine restart)");
    const add = spawnSync("dsh", ["plugin", "--profile", "web", "add", seat], { stdio: "inherit" });
    console.log(add.status === 0
      ? "registered. restart the engine (the App's 引擎 page): the bare-name seat loads, the stale legacy entry drops."
      : "auto-register failed (dsh CLI rc=" + add.status + ") — run: dsh plugin --profile web add " + seat);
    return;
  }
  console.log("next (in your terminal):  cp -r " + dir + " /root/.dsh/dsh-go/plugins/filemem-rc1");
  console.log("     then:  dsh plugin --profile <your-app-profile> add /root/.dsh/dsh-go/plugins/filemem-rc1");
}
main().catch((e) => { console.error(e.message || e); process.exit(1); });
