# My website

My small website made with Astro.

## Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## Deployment

Every push to `main` builds the site and uploads `dist/` to the OVH web hosting over SFTP
([.github/workflows/deploy.yml](.github/workflows/deploy.yml)). Pull requests only build, so a
broken build never reaches the site. The workflow then checks that the live home page matches
the new build.

### Security (the repository is public)

- Pull requests, forks included, only build. They never receive a secret and never deploy.
- The OVH credentials are **environment** secrets of `production`, which only `main` may use.
- The OVH server's SSH key is pinned (`OVH_SFTP_KNOWN_HOSTS`): the upload fails rather than
  talk to a server it doesn't recognise.
- The password reaches `lftp` through the environment, never on a command line or in the logs.
- Actions are pinned to full commit SHAs, and Dependabot proposes updates weekly.
- Nothing secret lives in the code: the only identifiers in it are the public site URL and the
  contact email already shown on the site.

### One-time setup

1. **OVH login.** Web Cloud → Hosting → FTP-SSH tab: note the FTP server
   (`ftp.clusterXXX.hosting.ovh.net`) and the main login. "Modifier le mot de passe" resets its
   password. Plans that allow extra FTP users can use a dedicated one whose home is `www`, so the
   deploy can't touch anything else; the entry-level plans don't, so the main login is used.
2. **The server key.** In a terminal: `ssh-keyscan ftp.clusterXXX.hosting.ovh.net` (your
   cluster). Copy the lines it prints (the workflow keeps one key per line even if GitHub joins them).
3. **GitHub environment.** Settings → Environments → New environment `production` →
   Deployment branches and tags → "Selected branches and tags" → add `main`. Then, in that
   environment:

| Name | Kind | Value |
| :--- | :--- | :--- |
| `OVH_SFTP_HOST` | Environment secret | The FTP server, e.g. `ftp.clusterXXX.hosting.ovh.net` |
| `OVH_SFTP_USER` | Environment secret | The login from step 1 |
| `OVH_SFTP_PASSWORD` | Environment secret | Its password |
| `OVH_SFTP_KNOWN_HOSTS` | Environment variable | The `ssh-keyscan` output from step 2 |
| `OVH_REMOTE_DIR` | Environment variable (optional) | Upload folder, `www` by default. Leave unset with the main login. With a dedicated login whose home is already `www`, set it to `.` |
| `OVH_DELETE_STALE` | Environment variable (optional) | `true` to delete remote files no longer in the build. Leave unset until you have checked that folder holds nothing else |

The workflow can also be run by hand from the Actions tab (Build and deploy → Run workflow).

[public/.htaccess](public/.htaccess) ships with every deploy: it redirects `http://` and
`www.` to `https://matthieucaron.fr`, adds trailing slashes on the right host, serves the 404
page and sets cache headers.

## 👀 Want to learn more about about Astro?

Feel free to check [the Astro documentation](https://docs.astro.build).
