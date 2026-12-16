# Article.sh

[Article.sh](https://article.sh) is a Markdown editor and publisher backed by GitHub. Write an article in the browser or publish it over HTTP, then share a URL that serves HTML, Markdown, or JSON.

## Local development

With Node.js and pnpm installed:

```sh
pnpm install --frozen-lockfile
cp .env.example .env
pnpm dev
```

Open <http://localhost:3000>. To publish or read GitHub-backed posts, fill in `.env` and use a separate articles repository for development so test posts don't go to production. Keep `.env` out of Git.

| Setting | Purpose |
| --- | --- |
| `GITHUB_ORG`, `GITHUB_REPO` | Owner and name of the repository that stores articles |
| `GITHUB_BRANCH` | Content branch; defaults to `main` |
| `GITHUB_ARTICLES_PREFIX` | Optional directory within the content repository; defaults to the root |
| `GITHUB_TOKEN` | Personal access token for the content repository when GitHub App credentials aren't configured |
| `GITHUB_APP_ID`, `GITHUB_APP_INSTALLATION_ID` | GitHub App and installation IDs, if using a GitHub App |
| `GITHUB_APP_PRIVATE_KEY` or `GITHUB_APP_PRIVATE_KEY_BASE64` | Private key for the GitHub App, as PEM or base64-encoded PEM |

The token or app installation needs access to the content repository, including Contents write permission for publishing.

Run `pnpm lint` to check the code or `pnpm build` to create a production build.

## Publishing and reading

- Publish with `POST /` and a JSON body containing `title`, `author`, and `content` (Markdown).
- Read a post at `/{year}/{month}/{day}/{slug}`. Add `.md` or `.json` to the URL to request that format explicitly.

The optional `pnpm articles:sync:dry` and `pnpm articles:sync` commands preview and upload files from a local `articles_repo/` directory, respectively. That directory isn't required to run the app.
