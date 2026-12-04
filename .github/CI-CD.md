# CI/CD setup

## CI

The `CI` workflow runs for pull requests targeting `main` and pushes to `main`. It checks the React frontend with TypeScript and builds it, runs the ASP.NET backend test project, then installs the `MC_MentorChat` Python dependencies and compiles its application modules. No application secrets or database service are needed by these checks.

## CD to a VPS

After CI passes on a push to `main`, the same workflow deploys to the VPS. It can also be started from **Actions → CI → Run workflow**. Configure these repository Actions secrets before enabling deployment:

| Secret | Value |
| --- | --- |
| `VPS_HOST` | VPS IP address or hostname |
| `VPS_USER` | SSH account with access to Docker |
| `VPS_SSH_KEY` | Private SSH key for that account (never commit it) |
| `VPS_DEPLOY_PATH` | Absolute path to the cloned repository on the VPS |
| `VPS_PORT` | SSH port, optional; defaults to `22` |

Prepare the VPS once: install Git, Docker Engine and the Docker Compose plugin; clone this repository at `VPS_DEPLOY_PATH`, check out `main`, and create its `.env` from `.env.example` with production values. Ensure the SSH account can run Docker and the VPS accepts the matching public key. The workflow fetches the latest `main` and rebuilds/restarts Compose services. Keep `.env` on the VPS; it is not copied from GitHub Actions.

Deployment runs only after all three CI jobs pass. Protect `main` with required CI checks and restrict who can push or run deployments.
