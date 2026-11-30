import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const maxGitOutput = 128 * 1024 * 1024
const binaryExtensions = new Set([
  '.avif',
  '.bmp',
  '.eot',
  '.gif',
  '.ico',
  '.jpeg',
  '.jpg',
  '.mov',
  '.mp3',
  '.mp4',
  '.ogg',
  '.otf',
  '.pdf',
  '.png',
  '.ttf',
  '.wav',
  '.webp',
  '.woff',
  '.woff2',
  '.zip',
])

const directNotionUrlPattern = new RegExp(
  ['https?:\\/\\/app\\.', 'not', 'ion\\.com\\/p\\/'].join(''),
  'i',
)
const personalNotionDomainPattern = new RegExp(
  ['\\b(?:(?:www|app)\\.)?', 'not', 'ion\\.so\\b|\\bapp\\.', 'not', 'ion\\.com\\b'].join(''),
  'i',
)
const objectIdPattern =
  /(?<![0-9a-f])(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?![0-9a-f])/gi
const fundingRoundPattern = /\bseries\s+[a-f]\b/i
const emailPattern = /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi
const phonePattern = /(?<!\d)(?:\+?1[-.\s]?)?(?:\(\d{3}\)[-.\s]?|\d{3}[-.\s])\d{3}[-.\s]\d{4}(?!\d)/g

// SHA-256 prefixes (16 hex chars) for restricted client names, buildout figures,
// private office street addresses, work domains, and individual coworker names.
// Stored hashed so sensitive strings never appear in plaintext in a public repo.
const blockedSingleTokenDigests = new Set([
  'e7455d699eacc0d7', // stealth employer domain/token
  '49612014640b1870', // confidential buildout figure
  'c74cc85badcf13b0', // confidential buildout figure (expanded)
  '0b2b8b96ac279575', // confidential buildout figure
  'cf7778056feed162', // confidential buildout figure (expanded)
  '960f984285701c6d', // private individual name
  'e83f089bfc7ce34f', // private individual name
  '53a753b520a6d569', // private individual name
  'b90d33f2b12789d3', // private individual name
  '1ad656e5760e5fe1', // private individual name
  '1b9bd75a11309913', // private individual name
  '1ab028a46e0b046b', // private individual name
  'e546cabfbd6682c1', // private individual name
  '8def3bf5d78abb24', // private individual name
  '1eac71aff9be848b', // private individual name
  'b6ed35e82cc571aa', // private individual name
  'ecd5ad16159ddf67', // private individual name
  'ca7b7b50eff0359a', // private individual name
  '3f517d61e0c4d074', // private individual name
])

const blockedBigramDigests = new Set([
  '5bcc1562e9dae96c', // stealth employer name
  '7a543679497b8be2', // stealth employer internal lab
  '3022410e1e9e1e2c', // stealth employer internal ops
  '361443f43f5352b9', // stealth employer internal travel
  '1828a454308aa964', // stealth employer internal portal
  'a4fdcb49f35c1dd3', // stealth employer office
  '4a6b7324de4d89c4', // stealth employer office
  '51f01dfbe23241a1', // stealth employer focus
  '5bc7c100dd7bb547', // private street address
  'de885f9552232c89', // private street address
  '5a4a15539ec9b95e', // private street address
  'd9d2acaba736fdaf', // private individual name
  '4a92fb5e9a8f7cc6', // private individual name
  '588be4f16466fc19', // private individual name
  '4355b642bc6eb900', // private individual name
  '99064c731f384133', // private individual name
  '8dba20604707a722', // private work email domain
])

const sanTokenDigest = '6b9cd7872ae63453'
const guardedCityNameDigest = 'd2caa82cdb5a0a33'
const blockedEmailDomainDigest = '827f98802339e9b7'
const allowedPublicContactEmailDigest = 'd3467e1d5fa67ffd'

function tokenDigest(value) {
  return createHash('sha256').update(value).digest('hex').slice(0, 16)
}

function normalizeTokens(line) {
  const expanded = line
    .replace(/(\d),(\d{3})\b/g, '$1$2')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
  return expanded.match(/[a-z0-9]+/g) || []
}

function isPublicContentPath(relativePath) {
  const normalized = relativePath.replaceAll('\\', '/')
  if (
    normalized.startsWith('src/') ||
    normalized.startsWith('public/') ||
    normalized.startsWith('docs/') ||
    normalized.startsWith('dist/')
  ) {
    return true
  }
  return /^(?:index\.html|README\.md|PIPELINE\.md|EDITING\.md|AGENTS\.md)$/i.test(normalized)
}

function isAllowedEmail(email, relativePath) {
  const lower = email.toLowerCase()
  const domain = lower.split('@')[1] || ''
  if (tokenDigest(domain) === blockedEmailDomainDigest) {
    return false
  }
  if (domain.endsWith('.invalid') || domain === 'users.noreply.github.com') {
    return true
  }
  const normalized = relativePath.replaceAll('\\', '/')
  if (
    tokenDigest(lower) === allowedPublicContactEmailDigest &&
    (normalized === 'src/data/about.json' || normalized.startsWith('dist/'))
  ) {
    return true
  }
  return false
}

function gitText(scanRoot, args) {
  try {
    return execFileSync('git', args, {
      cwd: scanRoot,
      encoding: 'utf8',
      maxBuffer: maxGitOutput,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch {
    throw new Error('Git could not determine the public repository file set.')
  }
}

export function publicRepositoryFiles(scanRoot) {
  return gitText(
    scanRoot,
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  )
    .split('\0')
    .filter(Boolean)
    .sort()
}

export function publicIndexEntries(scanRoot) {
  return gitText(scanRoot, ['ls-files', '-z', '--stage'])
    .split('\0')
    .filter(Boolean)
    .map((record) => {
      const separator = record.indexOf('\t')
      if (separator < 0) {
        throw new Error('Git returned an unreadable index entry.')
      }
      const [mode, objectId, stage] = record.slice(0, separator).split(' ')
      return {
        mode,
        objectId,
        stage,
        relativePath: record.slice(separator + 1),
      }
    })
    .sort((left, right) => left.relativePath.localeCompare(right.relativePath))
}

function isPlaceholderId(objectId) {
  const normalized = objectId.replaceAll('-', '')
  return /^([0-9a-f])\1{31}$/i.test(normalized)
}

function objectIds(value) {
  return value.match(objectIdPattern) || []
}

function hasBlockedTerm(line) {
  const tokens = normalizeTokens(line)
  for (let i = 0; i < tokens.length; i += 1) {
    const digest = tokenDigest(tokens[i])
    if (blockedSingleTokenDigests.has(digest)) {
      return true
    }
    if (
      digest === guardedCityNameDigest &&
      (i === 0 || tokenDigest(tokens[i - 1]) !== sanTokenDigest)
    ) {
      return true
    }
    if (i + 1 < tokens.length) {
      const bigramDigest = tokenDigest(`${tokens[i]} ${tokens[i + 1]}`)
      if (blockedBigramDigests.has(bigramDigest)) {
        return true
      }
    }
  }
  return false
}

function redactedLocation(relativePath) {
  return relativePath
    .replace(objectIdPattern, '[REDACTED-NOTION-ID]')
    .replace(
      new RegExp(['https?:\\/\\/app\\.', 'not', 'ion\\.com\\/p\\/[^\\s]*'].join(''), 'gi'),
      '[REDACTED-NOTION-URL]',
    )
    .replace(/[\u0000-\u001f\u007f]/g, '?')
}

function appendPathViolations(violations, relativePath) {
  const location = redactedLocation(relativePath)
  if (directNotionUrlPattern.test(relativePath)) {
    violations.push(`${location}: direct Notion page URL in path`)
  } else if (personalNotionDomainPattern.test(relativePath)) {
    violations.push(`${location}: personal Notion domain in path`)
  }
  if (objectIds(relativePath).some((objectId) => !isPlaceholderId(objectId))) {
    violations.push(`${location}: raw Notion object ID in path`)
  }
  if (hasBlockedTerm(relativePath)) {
    violations.push(`${location}: restricted term in path`)
  }
  return location
}

function appendTextViolations(
  violations,
  content,
  location,
  relativePath,
  context,
  scanText,
) {
  const checkSensitiveContent = scanText && isPublicContentPath(relativePath)
  content.split('\n').forEach((line, index) => {
    const lineNo = index + 1
    if (directNotionUrlPattern.test(line)) {
      violations.push(`${location}:${lineNo}: direct Notion page URL in ${context}`)
    } else if (scanText && personalNotionDomainPattern.test(line)) {
      violations.push(`${location}:${lineNo}: personal Notion URL in ${context}`)
    }
    if (
      scanText &&
      objectIds(line).some((objectId) => !isPlaceholderId(objectId))
    ) {
      violations.push(`${location}:${lineNo}: raw Notion object ID in ${context}`)
    }

    if (!checkSensitiveContent) {
      return
    }

    if (fundingRoundPattern.test(line)) {
      violations.push(`${location}:${lineNo}: confidential funding mention in ${context}`)
    }
    if (hasBlockedTerm(line)) {
      violations.push(`${location}:${lineNo}: restricted confidential term in ${context}`)
    }

    const emails = line.match(emailPattern) || []
    if (emails.some((email) => !isAllowedEmail(email, relativePath))) {
      violations.push(`${location}:${lineNo}: restricted email address in ${context}`)
    }

    if (phonePattern.test(line)) {
      phonePattern.lastIndex = 0
      violations.push(`${location}:${lineNo}: personal phone number in ${context}`)
    }
  })
}

function nonRegularViolation(location) {
  return `${location}: non-regular public repository entry is not allowed`
}

export function scanPublicFiles(scanRoot, relativePaths, context = 'working-tree content') {
  const violations = []

  for (const relativePath of relativePaths) {
    const location = appendPathViolations(violations, relativePath)
    const absolutePath = resolve(scanRoot, relativePath)
    let stats
    try {
      stats = lstatSync(absolutePath)
    } catch (error) {
      if (error?.code === 'ENOENT') {
        // A tracked file deleted only in the worktree is still scanned from the index.
        continue
      }
      throw new Error('An eligible repository entry could not be inspected safely.')
    }

    if (!stats.isFile()) {
      violations.push(nonRegularViolation(location))
      continue
    }

    let content
    try {
      content = readFileSync(absolutePath, 'utf8')
    } catch {
      throw new Error('An eligible repository file could not be read safely.')
    }
    const scanText = !binaryExtensions.has(extname(relativePath).toLowerCase())
    appendTextViolations(
      violations,
      content,
      location,
      relativePath,
      context,
      scanText,
    )
  }

  return violations
}

export function scanIndexEntries(scanRoot, entries) {
  const violations = []

  for (const entry of entries) {
    const location = redactedLocation(entry.relativePath)
    if (
      entry.mode === '120000' ||
      entry.mode === '160000' ||
      !entry.mode.startsWith('100')
    ) {
      violations.push(nonRegularViolation(location))
      continue
    }

    let content
    try {
      content = execFileSync('git', ['cat-file', 'blob', entry.objectId], {
        cwd: scanRoot,
        encoding: 'utf8',
        maxBuffer: maxGitOutput,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch {
      throw new Error('An eligible staged repository file could not be read safely.')
    }
    const scanText =
      !binaryExtensions.has(extname(entry.relativePath).toLowerCase())
    appendTextViolations(
      violations,
      content,
      location,
      entry.relativePath,
      'staged content',
      scanText,
    )
  }

  return violations
}

function collectDistFiles(scanRoot, currentDir, results) {
  for (const entry of readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = join(currentDir, entry.name)
    const relPath = relative(scanRoot, fullPath).replaceAll('\\', '/')
    if (entry.isSymbolicLink()) {
      results.push(relPath)
    } else if (entry.isDirectory()) {
      collectDistFiles(scanRoot, fullPath, results)
    } else {
      results.push(relPath)
    }
  }
}

export function scanDistDirectory(scanRoot = root) {
  const distDir = resolve(scanRoot, 'dist')
  if (!existsSync(distDir)) {
    return []
  }
  const files = []
  collectDistFiles(scanRoot, distDir, files)
  files.sort()
  return scanPublicFiles(scanRoot, files, 'built dist content')
}

export function scanRepository(scanRoot = root) {
  const indexEntries = publicIndexEntries(scanRoot)
  const violations = [
    ...scanPublicFiles(scanRoot, publicRepositoryFiles(scanRoot)),
    ...scanIndexEntries(scanRoot, indexEntries),
    ...scanDistDirectory(scanRoot),
  ]
  return [...new Set(violations)]
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  try {
    const violations = scanRepository()
    if (violations.length) {
      console.error('Public privacy check failed:')
      violations.forEach((violation) => console.error(`- ${violation}`))
      process.exitCode = 1
    } else {
      console.log('Public privacy check passed.')
    }
  } catch {
    console.error('Public privacy check could not run safely.')
    process.exitCode = 2
  }
}
