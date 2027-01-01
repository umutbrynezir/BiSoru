// Windows x64, proje içi kurulum. Sabit sürüm ve SHA-256 denetimi.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, renameSync } from 'node:fs';
import path from 'node:path';
const dir = path.resolve(import.meta.dirname, '../.ai');
mkdirSync(path.join(dir, 'bin'), { recursive: true });
const hf = 'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/e87f176479d0855a907a41277aca2f8ee7a09523/';
async function hash(name) {
  const h = createHash('sha256');
  for await (const data of createReadStream(name)) h.update(data);
  return h.digest('hex');
}
async function get(name, digest, url = hf + name) {
  const dest = path.join(dir, name);
  if (existsSync(dest) && (await hash(dest)) === digest) return dest;
  console.log('İndiriliyor', name);
  for (let retry = 0; ; retry++) {
    try {
      execFileSync(
        'curl.exe',
        [
          '--proto',
          '=https',
          '--proto-redir',
          '=https',
          '-fLsS',
          '--retry',
          '3',
          '-C',
          '-',
          '-o',
          dest + '.part',
          url,
        ],
        { stdio: 'inherit' },
      );
      break;
    } catch (error) {
      if (retry >= 5 || ![18, 28, 56].includes(error.status)) throw error;
    }
  }
  if ((await hash(dest + '.part')) !== digest) throw new Error('Dosya doğrulanamadı ' + name);
  renameSync(dest + '.part', dest);
  return dest;
}
const bin = await get(
  'llama-b13869.zip',
  'c9f6c2bd7913e3ed8ed03d3e461498485e59670e5c0e0d1be880faa40bdf6a47',
  'https://github.com/ggml-org/llama.cpp/releases/download/b13869/llama-b13869-bin-win-vulkan-x64.zip',
);
if (!existsSync(path.join(dir, 'bin/llama-server.exe'))) execFileSync('tar.exe', ['-xf', bin, '-C', path.join(dir, 'bin')]);
if (process.argv.includes('--9b')) {
  const repo = 'https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/resolve/3885219b6810b007914f3a7950a8d1b469d598a5/';
  await get(
    'Qwen3.5-9B-Q4_K_M.gguf',
    '03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8',
    repo + 'Qwen3.5-9B-Q4_K_M.gguf',
  );
  await get(
    'Qwen3.5-9B-mmproj-F16.gguf',
    'f70dc3509053962b0d0d3ee8a7eacebf5d60aa560cad78254ae8698516ae029f',
    repo + 'mmproj-F16.gguf',
  );
} else {
  await get('Qwen3.5-4B-Q4_K_M.gguf', '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4');
  await get('mmproj-F16.gguf', 'cd88edcf8d031894960bb0c9c5b9b7e1fea6ebee02b9f7ce925a00d12891f864');
}
console.log('BiSoru AI hazır.');
