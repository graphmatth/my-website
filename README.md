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
broken build never reaches the site. The workflow then checks that the live home page shows the
new version.

One-time setup, in the GitHub repository under Settings → Secrets and variables → Actions:

| Name | Kind | Value |
| :--- | :--- | :--- |
| `OVH_SFTP_HOST` | Secret | The FTP server from OVH (Web Cloud → Hosting → FTP-SSH tab), e.g. `ftp.clusterXXX.hosting.ovh.net` |
| `OVH_SFTP_USER` | Secret | The main FTP login from the same tab |
| `OVH_SFTP_PASSWORD` | Secret | Its password |
| `OVH_REMOTE_DIR` | Variable (optional) | Folder the domain points to, `www` by default (Multisite tab) |
| `OVH_DELETE_STALE` | Variable (optional) | `true` to delete remote files no longer in the build. Leave unset until you have checked that folder holds nothing else |

SFTP has to be enabled for that login in the FTP-SSH tab. The workflow can also be run by hand
from the Actions tab (Build and deploy → Run workflow).

[public/.htaccess](public/.htaccess) ships with every deploy: it redirects `http://` and
`www.` to `https://matthieucaron.fr`, adds trailing slashes on the right host, serves the 404
page and sets cache headers.

## 👀 Want to learn more about about Astro?

Feel free to check [the Astro documentation](https://docs.astro.build).
