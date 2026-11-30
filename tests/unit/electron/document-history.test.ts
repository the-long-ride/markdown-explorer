import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
const {
  compareGitSources,
  createGitHistoryMessageHandlers,
  listDocumentHistory,
  listRepositoryHistory,
  listRevisionFiles,
  clearGitContextCache,
  resolveGitContext,
  toGitHistoryError,
  GIT_TIMEOUT_MS,
  MAX_GIT_OUTPUT_BYTES,
  readGitRevision,
  readRevisionFile,
} = require('../../../electron/git/document-history.js');

const roots: string[] = [];

const TEST_GIT_IDENTITY = {
  GIT_AUTHOR_NAME: 'Markdown Explorer Tests',
  GIT_AUTHOR_EMAIL: 'tests@example.invalid',
  GIT_COMMITTER_NAME: 'Markdown Explorer Tests',
  GIT_COMMITTER_EMAIL: 'tests@example.invalid',
};

function gitEnv(extra: Record<string, string> = {}) {
  return { ...process.env, ...TEST_GIT_IDENTITY, ...extra };
}

async function git(repo: string, ...args: string[]): Promise<string> {
  const { stdout } = await execFileAsync('git', ['-C', repo, ...args], {
    encoding: 'utf8',
    windowsHide: true,
    env: gitEnv(),
  });
  return stdout;
}

async function createTempGitRepo(): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), 'md-explorer-history-'));
  roots.push(root);
  await git(root, 'init');
  // Disposable fixtures must not run the developer's global commit hooks.
  await git(root, 'config', 'core.hooksPath', path.join(root, '.git', 'hooks'));
  await git(root, 'config', 'user.name', 'Markdown Explorer Tests');
  await git(root, 'config', 'user.email', 'tests@example.invalid');
  return root;
}

async function commitFile(repo: string, relativePath: string, source: string, subject: string): Promise<string> {
  const filePath = path.join(repo, relativePath);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, source, 'utf8');
  await git(repo, 'add', '--', relativePath.split(path.sep).join('/'));
  await git(repo, 'commit', '-m', subject);
  return (await git(repo, 'rev-parse', 'HEAD')).trim();
}

async function renameAndCommit(repo: string, oldPath: string, newPath: string, subject: string): Promise<string> {
  await mkdir(path.dirname(path.join(repo, newPath)), { recursive: true });
  await git(repo, 'mv', '--', oldPath, newPath);
  await git(repo, 'commit', '-m', subject);
  return (await git(repo, 'rev-parse', 'HEAD')).trim();
}

async function createRepositorySnapshotFixture() {
  const repo = await createTempGitRepo();
  const workspacePath = path.join(repo, 'workspace');
  const firstOid = await commitFile(repo, 'workspace/a.md', '# root\n', 'root document');
  await commitFile(repo, 'outside.md', '# outside\n', 'outside workspace');
  const baseBranch = (await git(repo, 'rev-parse', '--abbrev-ref', 'HEAD')).trim();

  await git(repo, 'checkout', '-b', 'snapshot-side');
  const sideOid = await commitFile(repo, 'workspace/side.md', '# side\n', 'side document');
  await git(repo, 'checkout', baseBranch);
  const mainOid = await commitFile(repo, 'workspace/main.md', '# main\n', 'main document');
  await git(repo, 'merge', '--no-ff', 'snapshot-side', '-m', 'merge side branch');
  const mergeOid = (await git(repo, 'rev-parse', 'HEAD')).trim();

  return { repo, workspacePath, firstOid, sideOid, mainOid, mergeOid };
}

afterEach(async () => {
  clearGitContextCache();
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })),
  );
});

describe('Electron local Git document history', () => {
  it('resolves a Git repository from a nested workspace path', async () => {
    const repo = await createTempGitRepo();
    const nested = path.join(repo, 'docs');
    await mkdir(nested, { recursive: true });

    await expect(resolveGitContext(nested)).resolves.toMatchObject({ repositoryRoot: repo });
  });

  it('rejects a folder outside any Git repository', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'md-explorer-no-repo-'));
    roots.push(root);

    await expect(resolveGitContext(root)).rejects.toThrow();
  });

  it('lists revisions newest first and preserves renamed historical paths', async () => {
    const repo = await createTempGitRepo();
    await commitFile(repo, 'old.md', '# one\n', 'first');
    await renameAndCommit(repo, 'old.md', 'new.md', 'rename');

    const revisions = await listDocumentHistory({
      workspacePath: repo,
      filePath: path.join(repo, 'new.md'),
      limit: 20,
    });

    expect(revisions.map((item: { subject: string }) => item.subject)).toEqual(['rename', 'first']);
    expect(revisions.map((item: { path: string }) => item.path)).toEqual(['new.md', 'old.md']);
    expect(revisions.every((item: { oid: string }) => /^[0-9a-f]{40,64}$/i.test(item.oid))).toBe(true);
    expect(revisions[0].shortOid).toBe(revisions[0].oid.slice(0, 7));
    expect(revisions[0].author).toBe('Markdown Explorer Tests');
    expect(revisions[0].authoredAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('reads a historical snapshot using the path stored for that revision', async () => {
    const repo = await createTempGitRepo();
    const firstOid = await commitFile(repo, 'old.md', '# one\n', 'first');
    await renameAndCommit(repo, 'old.md', 'new.md', 'rename');

    await expect(readGitRevision({
      workspacePath: repo,
      oid: firstOid,
      path: 'old.md',
    })).resolves.toEqual({
      oid: firstOid,
      path: 'old.md',
      source: '# one\n',
    });
  });

  it('compares revision-to-revision sources without mutating the repository', async () => {
    const repo = await createTempGitRepo();
    const firstOid = await commitFile(repo, 'a.md', '# one\n', 'first');
    const secondOid = await commitFile(repo, 'a.md', '# two\n', 'second');

    const comparison = await compareGitSources({
      workspacePath: repo,
      left: { kind: 'revision', oid: firstOid, path: 'a.md' },
      right: { kind: 'revision', oid: secondOid, path: 'a.md' },
    });

    expect(comparison.leftSource).toBe('# one\n');
    expect(comparison.rightSource).toBe('# two\n');
    expect(await readFile(path.join(repo, 'a.md'), 'utf8')).toBe('# two\n');
  });

  it('compares a revision to the current working-tree file', async () => {
    const repo = await createTempGitRepo();
    const oid = await commitFile(repo, 'a.md', '# committed\n', 'first');
    await writeFile(path.join(repo, 'a.md'), '# working tree\n', 'utf8');

    const comparison = await compareGitSources({
      workspacePath: repo,
      left: { kind: 'revision', oid, path: 'a.md' },
      right: { kind: 'current', path: path.join(repo, 'a.md') },
    });

    expect(comparison.leftSource).toBe('# committed\n');
    expect(comparison.rightSource).toBe('# working tree\n');
  });

  it('rejects invalid revision identifiers before invoking Git object lookup', async () => {
    const repo = await createTempGitRepo();

    await expect(readGitRevision({
      workspacePath: repo,
      oid: 'HEAD;rm -rf .',
      path: 'a.md',
    })).rejects.toThrow(/invalid revision/i);
  });

  it('rejects document paths outside the detected repository', async () => {
    const repo = await createTempGitRepo();
    const outside = path.join(path.dirname(repo), 'outside.md');
    await writeFile(outside, '# outside\n', 'utf8');
    try {
      await expect(listDocumentHistory({
        workspacePath: repo,
        filePath: outside,
        limit: 20,
      })).rejects.toThrow(/outside repository/i);
    } finally {
      await rm(outside, { force: true });
    }
  });

  it('rejects Git reads outside a subfolder workspace even when they are inside the repository', async () => {
    const repo = await createTempGitRepo();
    const docsOid = await commitFile(repo, 'docs/inside.md', '# inside\n', 'inside');
    const secretOid = await commitFile(repo, 'secret.md', '# secret\n', 'secret');
    const workspace = path.join(repo, 'docs');

    await expect(listDocumentHistory({
      workspacePath: workspace,
      filePath: path.join(repo, 'secret.md'),
      limit: 20,
    })).rejects.toThrow(/outside workspace/i);

    await expect(readGitRevision({
      workspacePath: workspace,
      oid: secretOid,
      path: 'secret.md',
    })).rejects.toThrow(/outside workspace/i);

    await expect(readGitRevision({
      workspacePath: workspace,
      oid: docsOid,
      path: 'docs/inside.md',
    })).resolves.toMatchObject({ source: '# inside\n' });
  });

  it('lists repository commits with merge parents, refs, and exact HEAD state', async () => {
    const fixture = await createRepositorySnapshotFixture();
    const commits = await listRepositoryHistory({ workspacePath: fixture.workspacePath, limit: 50 });
    const head = commits.find((item: { isHead: boolean }) => item.isHead);

    expect(head?.oid).toBe(fixture.mergeOid);
    expect(head?.parentOids).toHaveLength(2);
    expect(head?.shortOid).toBe(fixture.mergeOid.slice(0, 7));
    expect(head?.subject).toBe('merge side branch');
    expect(commits.some((item: { refs: string[] }) => item.refs.some((ref) => ref.includes('snapshot-side')))).toBe(true);
  });

  it('lists only files inside the workspace for a selected revision', async () => {
    const fixture = await createRepositorySnapshotFixture();
    const files = await listRevisionFiles({ workspacePath: fixture.workspacePath, oid: fixture.mergeOid });

    expect(files).toEqual([
      { path: 'a.md' },
      { path: 'main.md' },
      { path: 'side.md' },
    ]);
    expect(files.some((item: { path: string }) => item.path.includes('outside.md'))).toBe(false);
  });

  it('reads workspace-relative historical files without changing the working tree', async () => {
    const fixture = await createRepositorySnapshotFixture();
    const statusBefore = await git(fixture.repo, 'status', '--porcelain');
    const sourceBefore = await readFile(path.join(fixture.workspacePath, 'a.md'), 'utf8');

    await expect(readRevisionFile({
      workspacePath: fixture.workspacePath,
      oid: fixture.mergeOid,
      path: 'a.md',
    })).resolves.toEqual({
      oid: fixture.mergeOid,
      path: 'a.md',
      source: '# root\n',
    });

    await expect(readRevisionFile({
      workspacePath: fixture.workspacePath,
      oid: fixture.mergeOid,
      path: '../outside.md',
    })).rejects.toThrow(/outside workspace/i);
    await expect(readRevisionFile({
      workspacePath: fixture.workspacePath,
      oid: 'HEAD;rm -rf .',
      path: 'a.md',
    })).rejects.toThrow(/invalid revision/i);

    expect(await git(fixture.repo, 'status', '--porcelain')).toBe(statusBefore);
    expect(await readFile(path.join(fixture.workspacePath, 'a.md'), 'utf8')).toBe(sourceBefore);
  });

  it('emits repository snapshot protocol result messages from handlers', async () => {
    const fixture = await createRepositorySnapshotFixture();
    const sent: any[] = [];
    const handlers = createGitHistoryMessageHandlers({
      getWorkspacePath: () => fixture.workspacePath,
      sendHostMessage: (message: any) => sent.push(message),
    });

    await handlers.handleListRepositoryHistory({ requestId: 'history-1', limit: 20 });
    expect(sent[0]).toMatchObject({ command: 'repositoryHistoryResult', requestId: 'history-1', ok: true });

    await handlers.handleListRevisionFiles({ requestId: 'files-1', oid: fixture.mergeOid });
    expect(sent[1]).toMatchObject({ command: 'revisionFilesResult', requestId: 'files-1', ok: true });

    await handlers.handleReadRevisionFile({ requestId: 'file-1', oid: fixture.mergeOid, path: 'a.md' });
    expect(sent[2]).toMatchObject({ command: 'revisionFileResult', requestId: 'file-1', ok: true, snapshot: { path: 'a.md' } });
  });

  it('correlates file history, revision snapshots, and comparisons with renderer requests', async () => {
    const repo = await createTempGitRepo();
    const oid = await commitFile(repo, 'doc.md', '# saved', 'snapshot');
    const filePath = path.join(repo, 'doc.md');
    await writeFile(filePath, '# current');
    const sent: unknown[] = [];
    const handlers = createGitHistoryMessageHandlers({ getWorkspacePath: () => repo, sendHostMessage: (message: unknown) => sent.push(message) });
    await handlers.handleListDocumentHistory({ requestId: 'list', filePath: 'doc.md' });
    await handlers.handleReadGitRevision({ requestId: 'read', oid, path: 'doc.md' });
    await handlers.handleCompareGitRevisions({
      requestId: 'compare', left: { kind: 'revision', oid, path: 'doc.md' }, right: { kind: 'current', path: filePath },
    });
    expect(sent).toMatchObject([
      { command: 'documentHistoryResult', requestId: 'list', ok: true, revisions: [{ oid, path: 'doc.md' }] },
      { command: 'gitRevisionResult', requestId: 'read', ok: true, snapshot: { oid, path: 'doc.md', source: '# saved' } },
      { command: 'gitComparisonResult', requestId: 'compare', ok: true, leftSource: '# saved', rightSource: '# current' },
    ]);
  });

  it('answers every history request with a protocol failure when the workspace is unavailable', async () => {
    const sent: unknown[] = [];
    const handlers = createGitHistoryMessageHandlers({ sendHostMessage: (message: unknown) => sent.push(message) });
    await handlers.handleListDocumentHistory();
    await handlers.handleListRepositoryHistory();
    await handlers.handleListRevisionFiles();
    await handlers.handleReadRevisionFile();
    await handlers.handleReadGitRevision();
    await handlers.handleCompareGitRevisions();
    expect(sent).toMatchObject([
      { command: 'documentHistoryResult', revisions: [], requestId: '', ok: false, reason: expect.any(String) },
      { command: 'repositoryHistoryResult', commits: [], requestId: '', ok: false, reason: expect.any(String) },
      { command: 'revisionFilesResult', files: [], requestId: '', ok: false, reason: expect.any(String) },
      { command: 'revisionFileResult', requestId: '', ok: false, reason: expect.any(String) },
      { command: 'gitRevisionResult', requestId: '', ok: false, reason: expect.any(String) },
      { command: 'gitComparisonResult', requestId: '', ok: false, reason: expect.any(String) },
    ]);
  });

  it('reads repository-scoped snapshots from a workspace opened as a file', async () => {
    const repo = await createTempGitRepo();
    const oid = await commitFile(repo, 'note.md', '# note', 'initial');
    const workspacePath = path.join(repo, 'note.md');
    await expect(listRevisionFiles({ workspacePath, oid })).resolves.toEqual([{ path: 'note.md' }]);
    await expect(listDocumentHistory({ workspacePath, filePath: 'note.md' })).resolves.toMatchObject([{ oid }]);
    await expect(listRepositoryHistory({ workspacePath })).resolves.toMatchObject([{ oid }]);
  });

  it('rejects invalid, missing, and directory working trees in comparisons', async () => {
    const repo = await createTempGitRepo();
    const oid = await commitFile(repo, 'dir/a.md', 'original', 'snapshot');
    const left = { kind: 'revision', oid, path: 'dir/a.md' };
    for (const [right, reason] of [
      [null, 'invalid-comparison'], [{ kind: 'invalid' }, 'invalid-comparison'],
      [{ kind: 'current', path: 'missing.md' }, 'missing'], [{ kind: 'current', path: 'dir' }, 'missing'],
    ]) {
      await expect(compareGitSources({ workspacePath: repo, left, right })).rejects.toMatchObject({ reason });
    }
    await expect(listDocumentHistory({ workspacePath: repo })).rejects.toThrow(/document path/i);
    await expect(listDocumentHistory({ workspacePath: repo, filePath: repo })).rejects.toThrow(/file/i);
    await expect(readRevisionFile({ workspacePath: repo, oid, path: '.' })).rejects.toMatchObject({ reason: 'outside-workspace' });
    await expect(readRevisionFile({ workspacePath: repo, oid, path: path.join(repo, 'dir/a.md') })).rejects.toMatchObject({ reason: 'outside-workspace' });
    await expect(readGitRevision({ workspacePath: repo, oid, path: path.join(repo, 'dir/a.md') })).rejects.toThrow(/path/i);
  });

  it('honors offset only when provided for a cursor outside the requested refs', async () => {
    const fixture = await createRepositorySnapshotFixture();
    const branch = (await git(fixture.repo, 'rev-parse', '--abbrev-ref', 'HEAD')).trim();
    await git(fixture.repo, 'switch', '-c', 'unmerged');
    const unmerged = await commitFile(fixture.repo, 'unmerged.md', 'not on HEAD', 'unmerged');
    await git(fixture.repo, 'switch', branch);
    await expect(listRepositoryHistory({ workspacePath: fixture.repo, before: unmerged })).resolves.toEqual([]);
    await expect(listRepositoryHistory({ workspacePath: fixture.repo, before: unmerged, offset: 0, limit: 1 })).resolves.toMatchObject([
      { oid: fixture.mergeOid },
    ]);
  });
});

describe('Electron repository history paging', () => {
  async function commitMany(repo: string, count: number, env: Record<string, string> = {}): Promise<void> {
    for (let index = 0; index < count; index += 1) {
      const filePath = path.join(repo, `file-${index}.md`);
      await writeFile(filePath, `# ${index}\n`, 'utf8');
      await git(repo, 'add', '--', `file-${index}.md`);
      await execFileAsync('git', ['-C', repo, 'commit', '-m', `commit ${index}`], {
        encoding: 'utf8',
        windowsHide: true,
        env: gitEnv(env),
      });
    }
  }

  async function pageAll(workspacePath: string, limit: number, allRefs = false): Promise<string[]> {
    const oids: string[] = [];
    let before: string | undefined;
    for (let guard = 0; guard < 40; guard += 1) {
      const page = await listRepositoryHistory({ workspacePath, limit, before, offset: oids.length, allRefs });
      if (page.length === 0) break;
      oids.push(...page.map((commit: { oid: string }) => commit.oid));
      if (page.length < limit) break;
      before = page[page.length - 1].oid;
    }
    return oids;
  }

  it('pages with a before cursor without gaps or duplicates', async () => {
    const repo = await createTempGitRepo();
    await commitMany(repo, 7);
    const expected = (await git(repo, 'log', '--format=%H')).trim().split(/\r?\n/);
    const oids = await pageAll(repo, 3);
    expect(oids).toEqual(expected);
  });

  it('pages commits that share the same committer second exactly once', async () => {
    const repo = await createTempGitRepo();
    const date = '2026-01-01T00:00:00Z';
    await commitMany(repo, 5, { GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date });
    const oids = await pageAll(repo, 2);
    expect(oids).toHaveLength(5);
    expect(new Set(oids).size).toBe(5);
  });

  it('falls back to offset paging when more same-second commits than the overlap precede the cursor', async () => {
    const repo = await createTempGitRepo();
    const date = '2026-01-01T00:00:00Z';
    await commitMany(repo, 30, { GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date });
    const expected = (await git(repo, 'log', '--format=%H')).trim().split(/\r?\n/);
    const oids = await pageAll(repo, 3);
    expect(oids).toEqual(expected);
  }, 60000);

  it('lists HEAD history by default and every branch with allRefs', async () => {
    const repo = await createTempGitRepo();
    await commitFile(repo, 'a.md', '# a\n', 'base');
    const baseBranch = (await git(repo, 'rev-parse', '--abbrev-ref', 'HEAD')).trim();
    await git(repo, 'checkout', '-b', 'side');
    const sideOid = await commitFile(repo, 'side.md', '# side\n', 'side only');
    await git(repo, 'checkout', baseBranch);

    const headOnly = await listRepositoryHistory({ workspacePath: repo, limit: 50 });
    const all = await listRepositoryHistory({ workspacePath: repo, limit: 50, allRefs: true });
    expect(headOnly.map((commit: { oid: string }) => commit.oid)).not.toContain(sideOid);
    expect(all.map((commit: { oid: string }) => commit.oid)).toContain(sideOid);
  });

  it('caches the resolved repository context per workspace until cleared', async () => {
    const repo = await createTempGitRepo();
    await commitFile(repo, 'a.md', '# a\n', 'base');
    const first = resolveGitContext(repo);
    expect(resolveGitContext(repo)).toBe(first);
    await first;
    clearGitContextCache();
    const second = resolveGitContext(repo);
    expect(second).not.toBe(first);
    await second;
  });

  it('maps a git process killed by the timeout to git-timeout', () => {
    expect(GIT_TIMEOUT_MS).toBe(20000);
    const error = toGitHistoryError({ killed: true, signal: 'SIGTERM', message: 'Command failed' });
    expect(error.reason).toBe('git-timeout');
  });

  it('reports a vanished workspace as missing rather than reporting Git unavailable', async () => {
    const repo = await createTempGitRepo();
    await expect(resolveGitContext(path.join(repo, 'removed-workspace'))).rejects.toMatchObject({
      reason: 'not-repository',
      message: 'The workspace folder does not exist',
    });
  });

  it.each([
    [{ code: 'ENOENT' }, 'git-unavailable', 'Git executable is unavailable'],
    [{ code: 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' }, 'output-too-large', 'Git output exceeded the allowed size'],
    [new Error('stdout maxBuffer length exceeded'), 'output-too-large', 'Git output exceeded the allowed size'],
    [{ stderr: ' Git operation failed\n' }, 'git-command-failed', 'Git operation failed'],
    [undefined, 'git-command-failed', 'Git command failed'],
  ])('normalizes a Git failure to %j (%s)', (error, reason, message) => {
    expect(toGitHistoryError(error)).toMatchObject({ reason, message });
  });
});

describe('Electron Git history hardening', () => {
  it('reports non-ASCII paths unquoted in document history and follows renames', async () => {
    const repo = await createTempGitRepo();
    await commitFile(repo, 'blåbær.md', '# one\n', 'first');
    await renameAndCommit(repo, 'blåbær.md', 'røde bær.md', 'rename');

    const revisions = await listDocumentHistory({
      workspacePath: repo,
      filePath: path.join(repo, 'røde bær.md'),
      limit: 20,
    });

    expect(revisions.map((item: { subject: string }) => item.subject)).toEqual(['rename', 'first']);
    expect(revisions.map((item: { path: string }) => item.path)).toEqual(['røde bær.md', 'blåbær.md']);
    await expect(readGitRevision({
      workspacePath: repo,
      oid: revisions[1].oid,
      path: revisions[1].path,
    })).resolves.toMatchObject({ source: '# one\n' });
  });

  it('lists non-ASCII and space-containing revision files without escaping', async () => {
    const repo = await createTempGitRepo();
    await commitFile(repo, 'blåbær.md', '# a\n', 'first');
    const oid = await commitFile(repo, 'notater/ø ved.md', '# b\n', 'second');

    const files = await listRevisionFiles({ workspacePath: repo, oid });
    expect(files).toEqual([{ path: 'blåbær.md' }, { path: 'notater/ø ved.md' }]);
  });

  it('can resolve a workspace after Git is initialized following an earlier lookup failure', async () => {
    const noRepository = await mkdtemp(path.join(tmpdir(), 'md-explorer-no-repo-'));
    roots.push(noRepository);
    const firstLookup = resolveGitContext(noRepository);
    clearGitContextCache();
    const secondLookup = resolveGitContext(noRepository);
    expect(secondLookup).not.toBe(firstLookup);
    await Promise.all([
      expect(firstLookup).rejects.toThrow(),
      expect(secondLookup).rejects.toThrow(),
    ]);
    await git(noRepository, 'init');
    await expect(resolveGitContext(noRepository)).resolves.toMatchObject({ workspaceRoot: await realpath(noRepository) });
  });

  it('evicts the least recently accessed Git context when the cache is full', async () => {
    const repo = await createTempGitRepo();
    const workspaces = Array.from({ length: 257 }, (_, index) => path.join(repo, `docs-${index}`));
    clearGitContextCache();
    try {
      await Promise.all(workspaces.map(workspace => mkdir(workspace)));
      const contexts: ReturnType<typeof resolveGitContext>[] = [];
      for (let start = 0; start < 256; start += 16) {
        const batch = workspaces.slice(start, start + 16).map(workspace => resolveGitContext(workspace));
        contexts.push(...batch);
        await Promise.all(batch);
      }
      expect(resolveGitContext(workspaces[0])).toBe(contexts[0]);
      await resolveGitContext(workspaces[256]);
      expect(resolveGitContext(workspaces[0])).toBe(contexts[0]);
      const reloaded = resolveGitContext(workspaces[1]);
      expect(reloaded).not.toBe(contexts[1]);
      await expect(reloaded).resolves.toEqual(await contexts[1]);
    } finally {
      clearGitContextCache();
    }
  });

  it('lists only document files for a revision', async () => {
    const repo = await createTempGitRepo();
    await commitFile(repo, 'a.md', '# a\n', 'md');
    await commitFile(repo, 'docs/B.MDX', '# b\n', 'mdx');
    await commitFile(repo, 'notes.txt', 'n\n', 'txt');
    await commitFile(repo, 'src/app.ts', 'export {}\n', 'code');
    await commitFile(repo, 'logo.png', 'not-a-png', 'binary');
    const oid = (await git(repo, 'rev-parse', 'HEAD')).trim();

    const files = await listRevisionFiles({ workspacePath: repo, oid });
    expect(files.map((item: { path: string }) => item.path).sort()).toEqual(['a.md', 'docs/B.MDX', 'notes.txt']);
  });

  it('returns an empty page when the before cursor is not in the listed history', async () => {
    const repo = await createTempGitRepo();
    await commitFile(repo, 'a.md', '# a\n', 'base');
    const baseBranch = (await git(repo, 'rev-parse', '--abbrev-ref', 'HEAD')).trim();
    await git(repo, 'checkout', '-b', 'side');
    const sideOid = await commitFile(repo, 'side.md', '# side\n', 'side only');
    await git(repo, 'checkout', baseBranch);
    await commitFile(repo, 'b.md', '# b\n', 'main only');

    await expect(listRepositoryHistory({ workspacePath: repo, limit: 5, before: sideOid })).resolves.toEqual([]);
    const explicit = await listRepositoryHistory({ workspacePath: repo, limit: 5, before: sideOid, offset: 1 });
    expect(explicit).toHaveLength(1);
    expect(explicit[0].subject).toBe('base');
  });

  it('never lets the renderer choose the repository directory', async () => {
    const repoA = await createTempGitRepo();
    const repoB = await createTempGitRepo();
    await commitFile(repoA, 'a.md', '# a\n', 'in repo A');
    await commitFile(repoB, 'b.md', '# b\n', 'in repo B');
    const sent: any[] = [];
    const handlers = createGitHistoryMessageHandlers({
      getWorkspacePath: () => repoA,
      sendHostMessage: (message: any) => sent.push(message),
    });

    await handlers.handleListRepositoryHistory({ requestId: 'r1', limit: 5, workspacePath: repoB });
    expect(sent[0].commits.map((item: { subject: string }) => item.subject)).toEqual(['in repo A']);
  });

  it('rejects a current-side comparison path that resolves outside the workspace', async () => {
    const repo = await createTempGitRepo();
    const workspace = path.join(repo, 'workspace');
    await commitFile(repo, 'workspace/a.md', '# a\n', 'base');
    const outside = await mkdtemp(path.join(tmpdir(), 'md-explorer-history-outside-'));
    roots.push(outside);
    await writeFile(path.join(outside, 'secret.md'), '# secret\n', 'utf8');
    await symlink(outside, path.join(workspace, 'linked'), 'junction');

    await expect(compareGitSources({
      workspacePath: workspace,
      left: { kind: 'current', path: path.join(workspace, 'linked', 'secret.md') },
      right: { kind: 'current', path: path.join(workspace, 'a.md') },
    })).rejects.toMatchObject({ reason: 'outside-workspace' });
  });

  it('caps the size of the current-side file read for comparisons', async () => {
    const repo = await createTempGitRepo();
    await commitFile(repo, 'a.md', '# a\n', 'base');
    await writeFile(path.join(repo, 'big.md'), Buffer.alloc(MAX_GIT_OUTPUT_BYTES + 1, 0x61));

    await expect(compareGitSources({
      workspacePath: repo,
      left: { kind: 'current', path: 'big.md' },
      right: { kind: 'current', path: 'a.md' },
    })).rejects.toMatchObject({ reason: 'output-too-large' });
  });

  it('distinguishes a missing current file or a directory from a valid comparison document', async () => {
    const repo = await createTempGitRepo();
    const oid = await commitFile(repo, 'docs/a.md', '# base\n', 'base');
    const compare = (filePath: string) => compareGitSources({
      workspacePath: repo,
      left: { kind: 'current', path: path.join(repo, filePath) },
      right: { kind: 'revision', oid, path: 'docs/a.md' },
    });
    await expect(compare('docs/absent.md')).rejects.toMatchObject({ reason: 'missing' });
    await expect(compare('docs')).rejects.toMatchObject({ reason: 'missing' });
    await expect(compare('docs/a.md')).resolves.toMatchObject({ leftSource: '# base\n', rightSource: '# base\n' });
  });
});
