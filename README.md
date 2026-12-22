# GrowthLog
Live: https://growthlog.fyi

## The Process
I started building GrowthLog in May 2026. At the time, I wasn't feeling challenged by my job as a junior full-stack developer at Mapka anymore. I was getting tired of doing tasks mostly to do with polishing the UI, and I wanted to work on "core systems".

I had almost finished The Odin Project's full-stack NodeJS curriculum before I got my job in September 2025. So, for project inspiration, I revisited it and got the idea from the [Blog API](https://www.theodinproject.com/lessons/node-path-nodejs-blog-api) project.

I was laid off from Mapka in June 2026 because the company, which was a start-up selling AI-powered map editing, was struggling to find product-market fit, to acquire customers, and get real revenue. GrowthLog became my sole focus. I saw it as a chance to keep growing as an engineer, to create a product of roughly Mapka's size by myself, and have an excellent portfolio piece to help me land my next job.

Building GrowthLog has let me get experience in many technologies which I had *heard* of but hadn't got any hands-on experience with: Astro, Svelte, Fastify, S3-compatible object storage, Docker, Redis, BullMQ, and deployments through CI pipelines, to name a few.

It has also forced me to become a product designer, too. I took a course on Figma, and used it to design the product screens over multiple iterations (at least two per screen). I built GrowthLog's MVP from September to November, and I shared it with my friends to get real user feedback. After paying attention to the points where they felt frustrated or apprehensive using the platform, I decided to go back to the Figma canvas, pivoting hard from a "Medium-style blogging platform" to a private journal with a quiet public space, creating a design system, reworking the existing screens, and creating the rest of the screens that I felt were necessary for GrowthLog to be a complete product. Now, as I write this late in December 2026, I am back to not only implement the screens and features for the new, complete version of GrowthLog, but to also write strong documentation so that you can easily understand what I've done. I expect to finish by February 2027.

## Container Diagram
*Level 2 of the C4 model of system documentation*

![Container diagram for GrowthLog](./container-diagram.png)

## Deployment

GrowthLog runs in production at [growthlog.fyi](https://growthlog.fyi) on a single Contabo Cloud VPS (4 vCPU, 8 GB RAM) managed with Dokploy. Docker images are built in CI and pulled from GitHub Container Registry, so the server never builds anything. Uploaded files are stored in Cloudflare R2.

### CI/CD

The pipeline in `.github/ci.yaml` has three jobs:

1. **test** runs on every push and pull request. It builds the shared packages, generates the Prisma client and runs `pnpm test`.
2. **build-images** runs only on pushes to `main`, after tests pass. It builds one Docker image per service and pushes each to GHCR, tagged with the commit SHA and `latest`. Public configuration such as API URLs and storage buckets is baked in at build time from GitHub repository variables, and the job is skipped if any of them is missing.
3. **deploy** calls the Dokploy API to redeploy the Compose stack, which pulls the new images.

### The Compose stack

Production is defined in `compose.prod.yaml`:

| Service | Role |
|---|---|
| `web` | Astro frontend (Node standalone) |
| `api` | Fastify API |
| `docs` | Hocuspocus WebSocket server |
| `images` | Fastify image service |
| `jobs` | BullMQ background workers, not publicly exposed |
| `migrate` | One-shot service that applies Prisma migrations, then exits |
| `postgres` | PostgreSQL 19, relational and vector database (via pgvector) |
| `redis` | Redis 8, ephemeral state (cache, queues) |

Postgres and Redis are never exposed publicly. They sit on an internal network, and only the four web-facing services also join Dokploy's network so Traefik can reach them.

### Migrations

`api`, `docs`, `images` and `jobs` all wait for `migrate` to finish successfully (and for Postgres to be healthy) before starting, so migrations run on every deploy before any application code that depends on them.

### Routing

Each service gets its own subdomain, and Cloudflare handles DNS for all of them:

| Host | Service |
|---|---|
| `growthlog.fyi` | web |
| `api.growthlog.fyi` | api |
| `images.growthlog.fyi` | images |
| `docs.growthlog.fyi` | docs |

Dokploy doesn't generate Traefik routes for Compose services automatically ([Dokploy/dokploy#2994](https://github.com/Dokploy/dokploy/issues/2994)), so the routers are defined by hand in `router.yaml`. It redirects HTTP to HTTPS and gets certificates from Let's Encrypt. To apply a change, copy it to `/etc/dokploy/traefik/dynamic/router.yaml` on the server and run `docker restart dokploy-traefik`.

### File storage

User uploads go to Cloudflare R2. Public reads are served from `cdn.growthlog.fyi/<bucket>/<key>` through a small Cloudflare Worker (built with Hono) that maps path-style URLs onto R2. This keeps the URL shape identical to local development, where MinIO stands in for R2.

### Configuration and secrets

Runtime environment variables are set in Dokploy and passed to the containers through the Compose `env_file`. The deploy job needs two GitHub secrets, `DOKPLOY_API_TOKEN` and `DOKPLOY_COMPOSE_ID`. Build-time public values are GitHub repository variables.

### Rollbacks

Every image is tagged with its commit SHA, and the Compose file reads the tag from a `TAG` variable. To roll back, set `TAG` to an earlier commit SHA in Dokploy and redeploy.