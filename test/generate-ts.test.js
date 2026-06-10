// Test: generate-ts.js produces a deterministic output.
// Validates the spec scenario "Contract relocation without semantic change"
// and the CI gate `git diff --exit-code index.ts`.

const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '..');

describe('generate-ts.js', () => {
  const generatedPath = path.join(REPO_ROOT, 'index.ts');
  const scriptPath = path.join(REPO_ROOT, 'generate-ts.js');
  const original = fs.readFileSync(generatedPath, 'utf8');

  afterAll(() => {
    // Restore the committed index.ts after the test mutates it on disk.
    fs.writeFileSync(generatedPath, original);
  });

  it('exists at the repo root', () => {
    expect(fs.existsSync(scriptPath)).toBe(true);
  });

  it('rewrites index.ts idempotently (no drift against committed copy)', () => {
    execSync(`node "${scriptPath}"`, { cwd: REPO_ROOT, stdio: 'pipe' });
    const afterRun = fs.readFileSync(generatedPath, 'utf8');
    expect(afterRun).toBe(original);
  });

  it('emits a header indicating auto-generated origin', () => {
    const content = fs.readFileSync(generatedPath, 'utf8');
    expect(content).toMatch(/Auto-generated from \.proto files\. Do not edit manually\./);
    expect(content).toContain("import { Observable } from 'rxjs';");
  });

  // Triangulation: exercise the actual production script against a synthetic
  // proto in a sandbox so we verify the parser handles fields the committed
  // protos do not contain (e.g. repeated field) and the service-rpc branch.
  it('parses repeated fields, scalar type maps, and service rpcs correctly', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'maestria-proto-'));
    try {
      const proto = `syntax = "proto3";
package demo;

service DemoService {
  rpc Ping (PingRequest) returns (PingResponse);
}

message PingRequest {
  repeated string tags = 1;
  int32 limit = 2;
  bool verbose = 3;
}

message PingResponse {
  string message = 1;
  double ratio = 2;
}
`;
      // The script scans its own __dirname. Copy it into the sandbox and
      // invoke it from there so it picks up our synthetic proto only.
      fs.writeFileSync(path.join(tmp, 'demo.proto'), proto);
      fs.copyFileSync(scriptPath, path.join(tmp, 'generate-ts.js'));
      execSync(`node generate-ts.js`, { cwd: tmp, stdio: 'pipe' });
      const generated = fs.readFileSync(path.join(tmp, 'index.ts'), 'utf8');
      expect(generated).toContain('export interface PingRequest {');
      expect(generated).toContain('  tags?: string[];');
      expect(generated).toContain('  limit?: number;');
      expect(generated).toContain('  verbose?: boolean;');
      expect(generated).toContain('export interface PingResponse {');
      expect(generated).toContain('  message?: string;');
      expect(generated).toContain('  ratio?: number;');
      expect(generated).toContain('export interface DemoService {');
      expect(generated).toContain('ping(request: PingRequest)');
      expect(generated).toContain('Promise<PingResponse> | PingResponse');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('sorts proto filenames before generation so output is deterministic', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'maestria-proto-order-'));
    try {
      fs.writeFileSync(
        path.join(tmp, 'zeta.proto'),
        'syntax = "proto3";\nmessage ZetaMessage {\n  string name = 1;\n}\n'
      );
      fs.writeFileSync(
        path.join(tmp, 'alpha.proto'),
        'syntax = "proto3";\nmessage AlphaMessage {\n  string name = 1;\n}\n'
      );
      fs.copyFileSync(scriptPath, path.join(tmp, 'generate-ts.js'));

      execSync('node generate-ts.js', { cwd: tmp, stdio: 'pipe' });

      const generated = fs.readFileSync(path.join(tmp, 'index.ts'), 'utf8');
      expect(generated.indexOf('Namespace: Alpha')).toBeLessThan(generated.indexOf('Namespace: Zeta'));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
