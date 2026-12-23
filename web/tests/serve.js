/*
 * Starts the built site for an end-to-end test, one of two ways:
 *   - `next start` in web/ (the default: after `npm run build` in web/);
 *   - the Firebase App Hosting bundle in a container with 2 CPU and 1 GB, when SITE_IMAGE names the image that
 *     scripts/apphosting/build.sh made. The container gets only the settings the test gives the site (never this shell's),
 *     and "localhost" inside it reaches the test's own fakes and the local Supabase (scripts/apphosting/start.sh).
 * serve(port, env) -> the running server: a ChildProcess with stdout and stderr, whose kill() stops it at once, plus
 *   ready()            waits until it answers
 *   putPublic(p, text) replaces one file of web/public as the server sees it
 */
const { spawn, execFileSync } = require("child_process");
const fs = require("fs"), path = require("path");
const WEB = path.join(__dirname, "..");
const IMAGE = process.env.SITE_IMAGE || "";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;

function serve(port, env = {}, { stdio = ["ignore", "pipe", "pipe"] } = {}) {
  let child, name;
  if (IMAGE) {
    name = `pitchiq-site-${process.pid}-${port}-${++n}`;
    const set = { ...env, PORT: String(port), NODE_ENV: "production" };
    // every localhost port in the settings, except the site's own, is a service on this machine
    const ports = [...new Set(Object.values(set).flatMap((v) => [...String(v).matchAll(/^https?:\/\/(?:localhost|127\.0\.0\.1):(\d+)/g)].map((m) => m[1])))].filter((p) => p !== String(port));
    set.FORWARD_PORTS = ports.join(" ");
    child = spawn("docker", ["run", "--rm", "--init", "--name", name, "--cpus", "2", "--memory", "1024m", "--memory-swap", "1024m", "--add-host", "host.docker.internal:host-gateway",
      "-p", `127.0.0.1:${port}:${port}`, ...Object.keys(set).flatMap((k) => ["-e", k]), IMAGE], { env: { ...process.env, ...set }, stdio });
    const hard = child.kill.bind(child);
    child.kill = () => { try { execFileSync("docker", ["kill", name], { stdio: "ignore" }); } catch {} return hard(); };
    process.on("exit", () => { try { execFileSync("docker", ["kill", name], { stdio: "ignore" }); } catch {} });
  } else {
    child = spawn(process.execPath, [path.join(WEB, "node_modules/next/dist/bin/next"), "start", "-p", String(port), "-H", "localhost"],
      { cwd: WEB, env: { ...process.env, ...env, NODE_ENV: "production" }, stdio });
    const hard = child.kill.bind(child);
    child.kill = () => hard("SIGKILL");
  }
  child.ready = async () => {
    for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://localhost:${port}/login`)).ok) return true; } catch {} await wait(500); }
    throw new Error(`the site didn't start on port ${port}`);
  };
  child.gone = () => new Promise((r) => (child.exitCode !== null || child.signalCode ? r() : child.once("exit", r)));
  child.putPublic = (rel, text) => {
    const f = path.join(WEB, "public", rel);
    fs.writeFileSync(f, text);
    if (IMAGE) execFileSync("docker", ["cp", f, `${name}:/workspace/.next/standalone/public/${rel}`], { stdio: "ignore" });
  };
  return child;
}
module.exports = { serve, IN_CONTAINER: !!IMAGE };
