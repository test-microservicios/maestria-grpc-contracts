// Test: maestria-grpc-contracts README must document the distribution
// boundary required by the `grpc-contracts-distribution` spec scenario
// "Distribution boundary" — services may consume via local copy or git
// reference, and npm publishing is explicitly out of scope.

const fs = require('fs');
const path = require('path');

const README_PATH = path.resolve(__dirname, '..', 'README.md');

describe('maestria-grpc-contracts README', () => {
  const readme = fs.readFileSync(README_PATH, 'utf8');

  it('exists at the repo root', () => {
    expect(fs.existsSync(README_PATH)).toBe(true);
  });

  it('identifies the repo as the central contract source', () => {
    expect(readme.toLowerCase()).toMatch(/source of truth/);
  });

  it('documents local-copy consumption pattern', () => {
    expect(readme.toLowerCase()).toMatch(/local copy/);
  });

  it('documents git-reference consumption pattern as supported', () => {
    expect(readme.toLowerCase()).toMatch(/git (submodule|reference|dep)/);
  });

  it('states explicitly that npm publishing is not required for this change', () => {
    expect(readme.toLowerCase()).toMatch(/npm publish.*(out of scope|not required|not needed)|out of scope.*npm/);
  });

  it('lists the .proto files in scope', () => {
    ['catalog.proto', 'enrollment.proto', 'media.proto', 'sales.proto', 'user.proto'].forEach((f) => {
      expect(readme).toContain(f);
    });
  });
});
