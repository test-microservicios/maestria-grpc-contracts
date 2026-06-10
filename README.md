# maestria-grpc-contracts

The single source of truth for gRPC `.proto` contracts and the generated TypeScript interfaces consumed by every `maestria-*` service.

This repository centralizes the API surface of the platform. Each service carries a local `contracts/` copy of these files and uses the generated `index.ts` for type-safe gRPC clients and server stubs.

## What's in here

| File | Purpose |
|------|---------|
| `catalog.proto` | Course, module, lesson, resource messages and the `CatalogService` RPCs |
| `enrollment.proto` | Enrollment, progress, and the `EnrollmentService` RPCs |
| `media.proto` | Presigned upload URL, upload confirmation, and the `MediaService` RPCs |
| `sales.proto` | Payment processing and the `SalesService` RPCs |
| `user.proto` | Profile lookup, role sync, instructor promotion, and the `UserService` RPCs |
| `generate-ts.js` | Pure-Node script that scans `*.proto` and produces `index.ts` |
| `index.ts` | Auto-generated TypeScript interfaces. Do not edit by hand. |

## Regenerating the contracts

```bash
node generate-ts.js
```

The script writes `index.ts` next to the proto files. It is deterministic: running it twice on the same inputs produces byte-identical output. The CI drift gate enforces this.

## How services consume the contracts

This change does NOT publish an npm package. Services pick one of the following two strategies; both are explicitly supported.

### Option A — Local copy (recommended for academic clarity)

1. Copy the contents of this repo (everything except `.git` and `node_modules`) into a `contracts/` directory in the service repo.
2. In the service's Dockerfile: `COPY contracts/ /app/protos/`.
3. Set `PROTO_PATH=/app/protos` at runtime.
4. The service imports types from `../contracts/index.ts` (or whatever path your layout uses).
5. CI in the service diffs its `contracts/` against the upstream `maestria-grpc-contracts` to detect drift. If a proto changes upstream, the service CI fails until the copy is refreshed.

### Option B — Git reference

The service references this repo directly via git. Concretely, this can be a `git submodule`, a `package.json` git dependency, or a CI step that clones the contracts at build time. npm publishing is **out of scope** for this change; do not assume an npm registry is available.

## CI drift gate

The pipeline at `.github/workflows/ci.yml` runs `node generate-ts.js` and then `git diff --exit-code index.ts`. The diff must be empty — committed `index.ts` must always equal what the script would produce right now. This prevents two classes of regression:

1. A developer hand-edits `index.ts` to add or rename a field. The next CI run regenerates and the diff fails.
2. A developer adds a new field to a `.proto` file but forgets to regenerate. The diff fails immediately on the PR.

## Versioning

Because there is no npm publication, version bumps happen in this repo's git tags. Service repos that consume via local copy can pin a specific commit SHA in their drift-detection step. Service repos that consume via git submodule pin a tag or commit.
