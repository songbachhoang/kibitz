// Fetches what the native iOS engine (modules/stockfish-native) compiles and ships: the C++ source of
// Stockfish 19 and its NNUE network (98.5 MB). Both are pinned by SHA-256, git-ignored and fetched on
// install; a later run skips whatever is already there and checks out. Stockfish is GPL-3:
// https://github.com/official-stockfish/Stockfish
//
// Skipped off macOS (iOS apps only build there, e.g. on EAS's Android builders it would be a wasted
// 98.5 MB download); SKIP_STOCKFISH_FETCH=1 skips it on a Mac too, STOCKFISH_FETCH=1 forces it.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TAG = "sf_19";
const SOURCE_URL = `https://codeload.github.com/official-stockfish/Stockfish/tar.gz/refs/tags/${TAG}`;
const SOURCE_SHA256 = "519b653d0d1ffb96531d982ccbe5c6a19425e8388e0e3c2f70f34b424ab32d76";
// Stockfish names a network after the start of its SHA-256; this is the default net of Stockfish 19.
export const NETWORK = "nn-1a298aa575a0.nnue";
const NETWORK_SHA256 = "1a298aa575a085434d29027978dc36867fe9c5bcea9376654b7a8eba1e52dfc2";
const NETWORK_URLS = [
  `https://tests.stockfishchess.org/api/nn/${NETWORK}`,
  `https://github.com/official-stockfish/networks/raw/master/${NETWORK}`,
];

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const vendor = join(root, "modules/stockfish-native/ios/vendor");
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function fetchSource() {
  const stamp = join(vendor, "src/.tag");
  if (existsSync(stamp) && readFileSync(stamp, "utf8") === TAG) return false;
  const tarball = await download(SOURCE_URL);
  if (sha256(tarball) !== SOURCE_SHA256) throw new Error(`Stockfish ${TAG} source: checksum mismatch`);
  const tmp = mkdtempSync(join(tmpdir(), "stockfish-"));
  try {
    writeFileSync(join(tmp, "src.tar.gz"), tarball);
    execFileSync("tar", ["-xzf", join(tmp, "src.tar.gz"), "-C", tmp]);
    const unpacked = join(tmp, `Stockfish-${TAG}`);
    rmSync(join(vendor, "src"), { recursive: true, force: true });
    cpSync(join(unpacked, "src"), join(vendor, "src"), { recursive: true });
    cpSync(join(unpacked, "Copying.txt"), join(vendor, "Copying.txt"));
    writeFileSync(stamp, TAG);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return true;
}

async function fetchNetwork() {
  const file = join(vendor, NETWORK);
  if (existsSync(file) && sha256(readFileSync(file)) === NETWORK_SHA256) return false;
  const errors = [];
  for (const url of NETWORK_URLS) {
    try {
      const net = await download(url);
      if (sha256(net) !== NETWORK_SHA256) throw new Error(`${url}: checksum mismatch`);
      writeFileSync(file, net);
      return true;
    } catch (e) {
      errors.push(e.message);
    }
  }
  throw new Error(`Stockfish network ${NETWORK}: ${errors.join("; ")}`);
}

const skip = process.env.SKIP_STOCKFISH_FETCH
  ? "SKIP_STOCKFISH_FETCH"
  : process.platform !== "darwin" && !process.env.STOCKFISH_FETCH
    ? "not macOS, so no iOS build"
    : null;
if (skip) {
  console.log(`Stockfish source and network: skipped (${skip})`);
} else {
  mkdirSync(vendor, { recursive: true });
  const [source, network] = [await fetchSource(), await fetchNetwork()];
  console.log(
    `Stockfish ${TAG} source ${source ? "fetched" : "up to date"}, network ${NETWORK} ${network ? "fetched" : "up to date"}`,
  );
}
