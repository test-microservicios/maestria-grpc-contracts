// Test: maestria-grpc-contracts CI workflow must match the spec scenario
// "Service pipeline baseline" (ci-pipeline) and the design's drift gate
// `git diff --exit-code index.ts`.

const fs = require('fs');
const path = require('path');

const WORKFLOW_PATH = path.resolve(__dirname, '..', '.github', 'workflows', 'ci.yml');

describe('maestria-grpc-contracts CI workflow', () => {
  const workflow = fs.readFileSync(WORKFLOW_PATH, 'utf8');

  it('exists at .github/workflows/ci.yml', () => {
    expect(fs.existsSync(WORKFLOW_PATH)).toBe(true);
  });

  it('triggers on push and pull_request', () => {
    expect(workflow).toMatch(/on:\s*\n(?!\s*workflow_dispatch)/m);
    // The conventional pattern is "on: [push, pull_request]" or the map form.
    expect(workflow).toMatch(/push/);
    expect(workflow).toMatch(/pull_request/);
  });

  it('uses Node.js 22', () => {
    expect(workflow).toMatch(/node-version:\s*['"]?22/);
  });

  it('installs dependencies with npm ci', () => {
    expect(workflow).toMatch(/npm ci/);
  });

  it('runs generate-ts.js', () => {
    expect(workflow).toMatch(/generate-ts\.js|node generate/);
  });

  // The drift gate is the spec-defined contract: the committed index.ts
  // must always match the regenerated one, or CI must fail.
  it('enforces the index.ts drift gate', () => {
    expect(workflow).toMatch(/git diff --exit-code index\.ts/);
  });
});
