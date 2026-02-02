#!/usr/bin/env node
const fsp = require('fs/promises');
const path = require('path');

async function main() {
  const args = process.argv.slice(2);
  const { targetArg, localPath } = parseArgs(args);
  const targetDir = targetArg ? path.resolve(process.cwd(), targetArg) : process.cwd();
  const templateDir = path.resolve(__dirname, '..', 'template');

  if (await exists(targetDir)) {
    const files = await fsp.readdir(targetDir);
    if (files.length > 0) {
      console.error('[create-docz] Target directory is not empty.');
      process.exit(1);
    }
  } else {
    await fsp.mkdir(targetDir, { recursive: true });
  }

  await copyDir(templateDir, targetDir);
  if (localPath) {
    await applyLocalDependencies(targetDir, localPath);
  }
  console.log('[create-docz] Project created.');
  console.log('Next:');
  if (targetDir !== process.cwd()) {
    console.log(`  cd ${path.relative(process.cwd(), targetDir)}`);
  }
  console.log('  npm install');
  console.log('  npm run dev');
}

async function copyDir(from, to) {
  await fsp.mkdir(to, { recursive: true });
  const entries = await fsp.readdir(from, { withFileTypes: true });
  for (const entry of entries) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) {
      await copyDir(src, dest);
    } else {
      await fsp.copyFile(src, dest);
    }
  }
}

async function exists(target) {
  try {
    await fsp.access(target);
    return true;
  } catch {
    return false;
  }
}

function parseArgs(args) {
  let targetArg = null;
  let localPath = null;
  let useLocal = false;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--local') {
      useLocal = true;
      continue;
    }
    if (arg.startsWith('--local=')) {
      const value = arg.split('=')[1];
      useLocal = true;
      localPath = value ? path.resolve(process.cwd(), value) : inferRepoRoot();
      continue;
    }
    if (arg === '--local-path') {
      const next = args[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('[create-docz] --local-path requires a path.');
      }
      useLocal = true;
      localPath = path.resolve(process.cwd(), next);
      i += 1;
      continue;
    }
    if (!targetArg) {
      targetArg = arg;
    }
  }

  if (useLocal && !localPath) {
    localPath = inferRepoRoot();
  }

  return { targetArg, localPath };
}

function inferRepoRoot() {
  return path.resolve(__dirname, '..', '..', '..');
}

async function applyLocalDependencies(targetDir, localRoot) {
  const packageJsonPath = path.join(targetDir, 'package.json');
  const packageJson = JSON.parse(await fsp.readFile(packageJsonPath, 'utf8'));

  const corePath = path.join(localRoot, 'packages', 'core');
  const themePath = path.join(localRoot, 'packages', 'theme');

  packageJson.dependencies = packageJson.dependencies || {};
  packageJson.dependencies['@docz/core'] = toFileDependency(targetDir, corePath);
  packageJson.dependencies['@docz/theme'] = toFileDependency(targetDir, themePath);

  await fsp.writeFile(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n', 'utf8');
}

function toFileDependency(fromDir, targetPath) {
  const relative = path.relative(fromDir, targetPath) || '.';
  const normalized = relative.startsWith('.') ? relative : `./${relative}`;
  return `file:${normalized}`;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
