/**
 * Upload every file under articles_repo to GITHUB_ORG/GITHUB_REPO using GitHub App
 * installation auth (GITHUB_APP_ID + installation id + private key) or GITHUB_TOKEN.
 *
 * Env (same as the server):
 *   GITHUB_ORG, GITHUB_REPO
 *   GITHUB_BRANCH (default main)
 *   GITHUB_APP_ID, GITHUB_APP_INSTALLATION_ID, GITHUB_APP_PRIVATE_KEY (recommended)
 *   GITHUB_APP_PRIVATE_KEY_BASE64 — PEM file as base64 (avoids OpenSSL decode issues with inline PEM)
 *   GITHUB_TOKEN (fallback if App vars incomplete)
 *
 * Optional:
 *   ARTICLES_REPO — local folder (default <repo-root>/articles_repo)
 *   GITHUB_ARTICLES_PREFIX — optional subpath under the Git repo (default: none — files land at repo root)
 */

import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import dotenv from 'dotenv'

import { getGithubAuthToken, hasGithubAppAuth } from '../server/utils/github-app-token'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

/** Same layering as Nuxt: `.env` then `.env.local` (local overrides). Uses real dotenv parsing so multiline PEM works. */
function loadDotEnv() {
	dotenv.config({ path: path.join(ROOT, '.env'), quiet: true })
	dotenv.config({ path: path.join(ROOT, '.env.local'), override: true, quiet: true })
}

function envRequired(name: string): string {
	const v = process.env[name]
	if (!v) {
		console.error(`Missing env: ${name}`)
		process.exit(1)
	}
	return v
}

const SKIP_FILES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini'])

async function* walkFiles(dir: string): AsyncGenerator<string> {
	const entries = await fsp.readdir(dir, { withFileTypes: true })
	for (const e of entries) {
		const full = path.join(dir, e.name)
		if (e.name === '.git') continue
		if (e.isSymbolicLink()) continue
		if (e.isDirectory()) yield* walkFiles(full)
		else if (e.isFile()) yield full
	}
}

function encodeRepoContentPath(repoPath: string) {
	return repoPath
		.split('/')
		.filter(Boolean)
		.map((s) => encodeURIComponent(s))
		.join('/')
}

async function ghContentsPut(args: {
	token: string
	org: string
	repo: string
	branch: string
	repoPath: string
	contentBase64: string
	message: string
	sha?: string | null
	dryRun: boolean
}) {
	const encoded = encodeRepoContentPath(args.repoPath)
	const url = `https://api.github.com/repos/${args.org}/${args.repo}/contents/${encoded}`
	const body: Record<string, string> = {
		message: args.message,
		content: args.contentBase64,
		branch: args.branch,
	}
	if (args.sha) body.sha = args.sha

	if (args.dryRun) {
		console.log(`[dry-run] PUT ${args.repoPath} (${args.sha ? 'update' : 'create'})`)
		return
	}

	const res = await fetch(url, {
		method: 'PUT',
		headers: {
			Authorization: `Bearer ${args.token}`,
			Accept: 'application/vnd.github+json',
			'User-Agent': 'article.sh-sync-articles',
		},
		body: JSON.stringify(body),
	})

	if (!res.ok) {
		const txt = await res.text()
		throw new Error(`${args.repoPath}: GitHub ${res.status} ${txt}`)
	}
}

async function ghContentsGetSha(args: {
	token: string
	org: string
	repo: string
	branch: string
	repoPath: string
}): Promise<string | null> {
	const encoded = encodeRepoContentPath(args.repoPath)
	const url = `https://api.github.com/repos/${args.org}/${args.repo}/contents/${encoded}?ref=${encodeURIComponent(args.branch)}`
	const res = await fetch(url, {
		headers: {
			Authorization: `Bearer ${args.token}`,
			Accept: 'application/vnd.github+json',
			'User-Agent': 'article.sh-sync-articles',
		},
	})

	if (res.status === 404) return null
	if (!res.ok) {
		const txt = await res.text()
		throw new Error(`${args.repoPath}: GitHub GET ${res.status} ${txt}`)
	}
	const json = (await res.json()) as { sha?: string }
	return json.sha ?? null
}

async function main() {
	loadDotEnv()

	const argv = process.argv.slice(2)
	const dryRun = argv.includes('--dry-run')
	const rest = argv.filter((a) => a !== '--dry-run')
	const message =
		process.env.COMMIT_MESSAGE ||
		(rest.filter((a) => !a.startsWith('-')).join(' ') || `sync articles ${new Date().toISOString()}`)

	const org = envRequired('GITHUB_ORG')
	const repo = envRequired('GITHUB_REPO')
	const branch = process.env.GITHUB_BRANCH || 'main'

	const articlesDir = path.resolve(ROOT, process.env.ARTICLES_REPO || 'articles_repo')
	const prefix = (process.env.GITHUB_ARTICLES_PREFIX ?? '').replace(/^\/+|\/+$/g, '')

	if (!fs.existsSync(articlesDir)) {
		console.error(`articles directory missing: ${articlesDir}`)
		process.exit(1)
	}

	if (!hasGithubAppAuth() && !process.env.GITHUB_TOKEN) {
		console.error(
			'Need GitHub App auth (GITHUB_APP_ID + GITHUB_APP_INSTALLATION_ID + GITHUB_APP_PRIVATE_KEY) or GITHUB_TOKEN',
		)
		process.exit(1)
	}

	const authLabel = hasGithubAppAuth() ? 'GitHub App installation token' : 'GITHUB_TOKEN'
	console.error(`Auth: ${authLabel}`)

	const token = await getGithubAuthToken()

	let count = 0
	for await (const abs of walkFiles(articlesDir)) {
		const base = path.basename(abs)
		if (SKIP_FILES.has(base)) continue

		const rel = path.relative(articlesDir, abs)
		const posixRel = rel.split(path.sep).join('/')
		const repoPath = prefix ? `${prefix}/${posixRel}` : posixRel

		const buf = await fsp.readFile(abs)
		const contentBase64 = buf.toString('base64')

		let sha: string | null = null
		if (!dryRun) {
			sha = await ghContentsGetSha({ token, org, repo, branch, repoPath })
		}

		await ghContentsPut({
			token,
			org,
			repo,
			branch,
			repoPath,
			contentBase64,
			message,
			sha,
			dryRun,
		})
		count++
		console.error(`${dryRun ? 'would sync' : 'synced'} ${repoPath}`)
	}

	console.error(`Done. ${count} file(s).`)
}

main().catch((e) => {
	console.error(e instanceof Error ? e.message : e)
	process.exit(1)
})
