/**
 * Fail if a tracked file points at a host only the author can reach.
 *
 * This repository is public and its examples are what people copy, so a
 * private URL in it is not a buried comment: composer-patches prints
 * every patch description during `composer install`.
 *
 * The rule is the shape of the host, not a list of known hostnames -
 * anything resolvable only inside a LAN. localhost, loopback, and the
 * DDEV and Lando development domains are how this project runs locally,
 * so they are the exceptions.
 */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** Development hosts that are meant to be here. */
const ALLOWED = [
  /^localhost$/i,
  /^127(?:\.\d{1,3}){3}$/,
  /^::1$/,
  /\.ddev\.site$/i,
  /\.lndo\.site$/i,
]

/** Hosts nobody outside the author's network can resolve. */
const PRIVATE_HOST = [
  /^[a-z0-9-]+(\.[a-z0-9-]+)*\.(local|internal|lan|home|corp|intranet)$/i,
  /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,
  /^192\.168\.\d{1,3}\.\d{1,3}$/,
  /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/,
  /^f[cd][0-9a-f]{2}:/i,
  /^fe[89ab][0-9a-f]:/i,
]

/**
 * The host after a scheme's `://`, or after `git@`. The scheme itself is not
 * matched, since looking for one at every character makes a long line slow.
 *
 * Userinfo has to be stepped over rather than captured, because a git
 * remote usually carries it - `https://oauth2:TOKEN@host/path` - and
 * capturing `oauth2` instead of the host let the whole URL through.
 */
const URL_HOST =
  /(?::\/\/(?:[^/?#@\s]*@)?|\bgit@)(\[[0-9A-Fa-f:.]+\]|[A-Za-z0-9._-]+)/gi

/** Every private host referenced by `text`, with the line it sits on. */
export function findPrivateRefs(text) {
  const found = []
  text.split('\n').forEach((line, index) => {
    for (const match of line.matchAll(URL_HOST)) {
      // A bracketed address is whole as written, colons at its end included.
      // Any other host may have the sentence's punctuation after it.
      const host = match[1].startsWith('[')
        ? match[1].slice(1, -1)
        : match[1].replace(/[.:]+$/, '')
      if (ALLOWED.some((pattern) => pattern.test(host))) {
        continue
      }
      if (PRIVATE_HOST.some((pattern) => pattern.test(host))) {
        found.push({ line: index + 1, host })
      }
    }
  })
  return found
}

/** Tracked files, which is the set that actually gets published. */
export function trackedFiles(root = ROOT) {
  return execFileSync('git', ['-C', root, 'ls-files', '-z'], {
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean)
}

/**
 * The rule's own source states private hosts on purpose, as patterns. Nothing else gets an exemption:
 * an opt-out marker anyone could paste would eventually be pasted over
 * a real leak.
 */
const SELF = ['scripts/lint-private-refs.mjs']

export function lintPrivateRefs(root = ROOT) {
  const problems = []
  for (const file of trackedFiles(root)) {
    if (SELF.includes(file)) {
      continue
    }
    const absolute = path.join(root, file)
    let text
    try {
      text = fs.readFileSync(absolute, 'utf8')
    } catch (error) {
      // A submodule is listed as a file and is a directory, and a deleted file
      // is listed until the deletion is staged. Any other failure would leave
      // a file unread behind a clean result.
      if (!['EISDIR', 'ENOENT'].includes(error.code)) throw error
      continue
    }
    if (text.includes('\0')) {
      continue
    }
    for (const hit of findPrivateRefs(text)) {
      problems.push(`${file}:${hit.line}: ${hit.host}`)
    }
  }
  return problems
}

/**
 * What the command does, separated from the entry guard so a test can
 * measure it in-process. Run through a child process it works, but node
 * counts none of it as covered.
 */
export function main(root = ROOT) {
  const problems = lintPrivateRefs(root)
  if (problems.length > 0) {
    console.error(
      [
        'These tracked files reference a host that only resolves on a private network:',
        '',
        ...problems.map((problem) => `  ${problem}`),
        '',
        'This repository is public. Replace the reference with a public one,',
        'or describe the thing without a URL.',
      ].join('\n'),
    )
    process.exit(1)
  }
  console.log('No private hosts referenced by tracked files.')
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main()
}
