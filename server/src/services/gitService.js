const fs = require('fs');
const path = require('path');
const { gitExec, validateBranchName, validateFilePath } = require('../utils/gitExec');

const GIT_STORAGE_ROOT = path.resolve(__dirname, '../../data/git-storage');

class GitService {
  /**
   * Returns absolute path on disk for a repository
   */
  getRepoPath(ownerSlug, repoSlug) {
    return path.join(GIT_STORAGE_ROOT, ownerSlug.toLowerCase(), `${repoSlug.toLowerCase()}.git`);
  }

  /**
   * Initializes a repository on disk with an initial commit on the default branch.
   */
  async initRepo(repoPath, options = {}) {
    const {
      defaultBranch = 'main',
      initReadme = true,
      readmeTitle = 'Repository',
      description = '',
      license = 'MIT',
      gitignore = 'Node',
      authorName = 'CodeSpace Admin',
      authorEmail = 'admin@codespace.local'
    } = options;

    validateBranchName(defaultBranch);

    if (fs.existsSync(repoPath)) {
      fs.rmSync(repoPath, { recursive: true, force: true });
    }

    fs.mkdirSync(repoPath, { recursive: true });

    // Initialize git repository
    await gitExec(['init', '-b', defaultBranch], { cwd: repoPath });
    await gitExec(['config', 'user.name', authorName], { cwd: repoPath });
    await gitExec(['config', 'user.email', authorEmail], { cwd: repoPath });
    await gitExec(['config', 'commit.gpgsign', 'false'], { cwd: repoPath });

    if (initReadme) {
      const readmePath = path.join(repoPath, 'README.md');
      const content = `# ${readmeTitle}\n\n${description || 'Welcome to this CodeSpace repository.'}\n\n## License\nThis project is licensed under the ${license} License.\n`;
      fs.writeFileSync(readmePath, content, 'utf8');
      await gitExec(['add', 'README.md'], { cwd: repoPath });
    }

    if (gitignore) {
      const gitignorePath = path.join(repoPath, '.gitignore');
      const gitignoreContent = `# Dependencies\nnode_modules/\n.pnp\n.pnp.js\n\n# Production\nbuild/\ndist/\n\n# Misc\n.DS_Store\n*.pem\n.env\n.env.local\n\n# Logs\nnpm-debug.log*\nyarn-debug.log*\n`;
      fs.writeFileSync(gitignorePath, gitignoreContent, 'utf8');
      await gitExec(['add', '.gitignore'], { cwd: repoPath });
    }

    if (license) {
      const licensePath = path.join(repoPath, 'LICENSE');
      const licenseContent = `MIT License\n\nCopyright (c) ${new Date().getFullYear()} ${authorName}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software.\n`;
      fs.writeFileSync(licensePath, licenseContent, 'utf8');
      await gitExec(['add', 'LICENSE'], { cwd: repoPath });
    }

    // Initial commit
    await gitExec(['commit', '-m', 'Initial commit'], { cwd: repoPath });

    const { stdout: headSha } = await gitExec(['rev-parse', 'HEAD'], { cwd: repoPath });
    return headSha.trim();
  }

  /**
   * Lists all local branches in the repository
   */
  async listBranches(repoPath) {
    const { stdout } = await gitExec(['branch', '--format=%(refname:short)|%(objectname)|%(committerdate:iso8601)'], { cwd: repoPath });
    const lines = stdout.trim().split('\n').filter(Boolean);
    return lines.map((line) => {
      const [name, commitSha, date] = line.split('|');
      return { name, commitSha, date };
    });
  }

  /**
   * Creates a new branch from a given ref (default HEAD)
   */
  async createBranch(repoPath, branchName, fromRef = 'HEAD') {
    const validBranch = validateBranchName(branchName);
    await gitExec(['branch', validBranch, fromRef], { cwd: repoPath });
    const { stdout } = await gitExec(['rev-parse', validBranch], { cwd: repoPath });
    return { name: validBranch, commitSha: stdout.trim() };
  }

  /**
   * Deletes a branch
   */
  async deleteBranch(repoPath, branchName) {
    const validBranch = validateBranchName(branchName);
    await gitExec(['branch', '-D', validBranch], { cwd: repoPath });
    return true;
  }

  /**
   * Retrieves paginated commit history
   */
  async getCommitHistory(repoPath, options = {}) {
    const { ref = 'HEAD', page = 1, limit = 20, path: filePath } = options;
    const skip = (page - 1) * limit;

    const args = [
      'log',
      `--skip=${skip}`,
      `--max-count=${limit}`,
      '--format=---COMMIT---%n%H%n%an%n%ae%n%ad%n%s%n%b%n---ENDCOMMIT---',
      '--date=iso',
      ref
    ];

    if (filePath) {
      args.push('--', validateFilePath(filePath));
    }

    const { stdout } = await gitExec(args, { cwd: repoPath });
    const commits = [];
    const rawChunks = stdout.split('---COMMIT---\n').filter(Boolean);

    for (const chunk of rawChunks) {
      const parts = chunk.split('---ENDCOMMIT---')[0].trim().split('\n');
      if (parts.length >= 5) {
        const hash = parts[0];
        const authorName = parts[1];
        const authorEmail = parts[2];
        const date = parts[3];
        const message = parts[4];
        const body = parts.slice(5).join('\n').trim();

        // Get stat for this commit
        let stats = { insertions: 0, deletions: 0, filesChanged: 0 };
        try {
          const { stdout: statOut } = await gitExec(['show', '--shortstat', '--oneline', hash], { cwd: repoPath });
          const statLine = statOut.trim().split('\n')[1] || '';
          const filesMatch = statLine.match(/(\d+)\s+file/);
          const insMatch = statLine.match(/(\d+)\s+insertion/);
          const delMatch = statLine.match(/(\d+)\s+deletion/);
          if (filesMatch) stats.filesChanged = parseInt(filesMatch[1], 10);
          if (insMatch) stats.insertions = parseInt(insMatch[1], 10);
          if (delMatch) stats.deletions = parseInt(delMatch[1], 10);
        } catch (e) {
          // stats optional
        }

        commits.push({
          hash,
          shortHash: hash.substring(0, 7),
          authorName,
          authorEmail,
          date,
          message,
          body,
          stats
        });
      }
    }

    return commits;
  }

  /**
   * Retrieves single commit details including file diffs
   */
  async getCommitDetail(repoPath, commitSha) {
    const { stdout } = await gitExec([
      'show',
      '--format=---HEADER---%n%H%n%an%n%ae%n%ad%n%s%n%b%n---ENDHEADER---',
      '--date=iso',
      '--patch',
      commitSha
    ], { cwd: repoPath });

    const [headerChunk, diffChunk] = stdout.split('---ENDHEADER---\n');
    const headerLines = headerChunk.replace('---HEADER---\n', '').trim().split('\n');

    const hash = headerLines[0];
    const authorName = headerLines[1];
    const authorEmail = headerLines[2];
    const date = headerLines[3];
    const message = headerLines[4];
    const body = headerLines.slice(5).join('\n').trim();

    // Parse changed files
    const { stdout: nameStatusOut } = await gitExec(['diff-tree', '--no-commit-id', '--name-status', '-r', commitSha], { cwd: repoPath });
    const changedFiles = nameStatusOut.trim().split('\n').filter(Boolean).map((line) => {
      const [status, filePath] = line.trim().split(/\s+/);
      return { status, filePath };
    });

    return {
      hash,
      shortHash: hash ? hash.substring(0, 7) : '',
      authorName,
      authorEmail,
      date,
      message,
      body,
      changedFiles,
      diff: diffChunk || ''
    };
  }

  /**
   * Lists tree entries (files and directories) at given ref and subPath
   */
  async getTree(repoPath, ref = 'HEAD', subPath = '') {
    const validPath = validateFilePath(subPath);
    const treeRef = validPath ? `${ref}:${validPath}` : ref;

    const { stdout } = await gitExec(['ls-tree', '-l', treeRef], { cwd: repoPath });
    const lines = stdout.trim().split('\n').filter(Boolean);

    return lines.map((line) => {
      // Format: <mode> <type> <object> <size>    <file>
      const match = line.match(/^(\d+)\s+(\w+)\s+([a-f0-9]+)\s+(\S+)\s+(.+)$/);
      if (!match) {
        // Size might be '-' for tree
        const fallback = line.match(/^(\d+)\s+(\w+)\s+([a-f0-9]+)\s+(.+)$/);
        return {
          mode: fallback ? fallback[1] : '',
          type: fallback ? fallback[2] : 'blob',
          sha: fallback ? fallback[3] : '',
          size: 0,
          name: fallback ? fallback[4] : line,
          path: validPath ? `${validPath}/${fallback ? fallback[4] : line}` : (fallback ? fallback[4] : line)
        };
      }
      return {
        mode: match[1],
        type: match[2],
        sha: match[3],
        size: match[4] === '-' ? 0 : parseInt(match[4], 10),
        name: match[5],
        path: validPath ? `${validPath}/${match[5]}` : match[5]
      };
    });
  }

  /**
   * Retrieves blob content for a specific file at a given ref
   */
  async getBlob(repoPath, ref = 'HEAD', filePath) {
    const validPath = validateFilePath(filePath);
    const blobRef = `${ref}:${validPath}`;

    try {
      const { stdout } = await gitExec(['show', blobRef], { cwd: repoPath });
      const { stdout: sizeOut } = await gitExec(['cat-file', '-s', blobRef], { cwd: repoPath });
      return {
        content: stdout,
        filePath: validPath,
        size: parseInt(sizeOut.trim(), 10) || stdout.length
      };
    } catch (err) {
      throw new Error(`File "${filePath}" not found at ref "${ref}"`);
    }
  }

  /**
   * Generates diff between two refs (baseRef and headRef)
   */
  async getDiff(repoPath, baseRef, headRef) {
    const { stdout: diffOut } = await gitExec(['diff', `${baseRef}...${headRef}`], { cwd: repoPath });
    const { stdout: numstatOut } = await gitExec(['diff', '--numstat', `${baseRef}...${headRef}`], { cwd: repoPath });

    const fileStats = numstatOut.trim().split('\n').filter(Boolean).map((line) => {
      const [add, del, filePath] = line.split('\t');
      return {
        additions: add === '-' ? 0 : parseInt(add, 10),
        deletions: del === '-' ? 0 : parseInt(del, 10),
        filePath
      };
    });

    const totalAdditions = fileStats.reduce((sum, f) => sum + f.additions, 0);
    const totalDeletions = fileStats.reduce((sum, f) => sum + f.deletions, 0);

    return {
      diff: diffOut,
      files: fileStats,
      totalFiles: fileStats.length,
      totalAdditions,
      totalDeletions
    };
  }

  /**
   * Compares two branches and lists commits and diff
   */
  async compareBranches(repoPath, baseRef, headRef) {
    // Commits in headRef but not in baseRef
    const { stdout: logOut } = await gitExec([
      'log',
      '--format=---COMMIT---%n%H%n%an%n%ae%n%ad%n%s%n%b%n---ENDCOMMIT---',
      '--date=iso',
      `${baseRef}..${headRef}`
    ], { cwd: repoPath });

    const commits = [];
    const chunks = logOut.split('---COMMIT---\n').filter(Boolean);
    for (const chunk of chunks) {
      const parts = chunk.split('---ENDCOMMIT---')[0].trim().split('\n');
      if (parts.length >= 5) {
        commits.push({
          hash: parts[0],
          shortHash: parts[0].substring(0, 7),
          authorName: parts[1],
          authorEmail: parts[2],
          date: parts[3],
          message: parts[4]
        });
      }
    }

    const diffData = await this.getDiff(repoPath, baseRef, headRef);
    return { commits, ...diffData };
  }

  /**
   * Creates or updates a file directly on a branch and creates a commit
   */
  async commitFile(repoPath, options) {
    const {
      branch,
      filePath,
      content,
      message,
      authorName = 'CodeSpace User',
      authorEmail = 'user@codespace.local'
    } = options;

    validateBranchName(branch);
    const validPath = validateFilePath(filePath);

    // Save current active branch to restore later
    const { stdout: currentBranchOut } = await gitExec(['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: repoPath });
    const originalBranch = currentBranchOut.trim();

    try {
      await gitExec(['checkout', branch], { cwd: repoPath });
      await gitExec(['config', 'user.name', authorName], { cwd: repoPath });
      await gitExec(['config', 'user.email', authorEmail], { cwd: repoPath });

      const fullFilePath = path.join(repoPath, validPath);
      fs.mkdirSync(path.dirname(fullFilePath), { recursive: true });
      fs.writeFileSync(fullFilePath, content, 'utf8');

      await gitExec(['add', validPath], { cwd: repoPath });
      await gitExec(['commit', '-m', message], { cwd: repoPath });

      const { stdout: commitShaOut } = await gitExec(['rev-parse', 'HEAD'], { cwd: repoPath });
      return commitShaOut.trim();
    } finally {
      if (originalBranch && originalBranch !== 'HEAD') {
        try {
          await gitExec(['checkout', originalBranch], { cwd: repoPath });
        } catch (e) {
          // ignore
        }
      }
    }
  }

  /**
   * Tests whether merging sourceBranch into targetBranch produces conflicts
   * Uses git merge-tree (modern 3-way merge inspection without modifying working tree)
   */
  async detectMergeConflict(repoPath, sourceBranch, targetBranch) {
    validateBranchName(sourceBranch);
    validateBranchName(targetBranch);

    try {
      // Find common ancestor merge-base
      const { stdout: baseShaOut } = await gitExec(['merge-base', targetBranch, sourceBranch], { cwd: repoPath });
      const baseSha = baseShaOut.trim();

      // Run merge-tree
      const { stdout } = await gitExec(['merge-tree', baseSha, targetBranch, sourceBranch], { cwd: repoPath });
      // If output contains conflict markers "<<<<<<<" or "changed in both"
      const hasConflict = stdout.includes('<<<<<<<') || stdout.includes('changed in both') || stdout.includes('conflict');
      return { hasConflict, baseSha };
    } catch (err) {
      // If merge-base fails (no common ancestor) or merge-tree throws
      return { hasConflict: true, error: err.message };
    }
  }

  /**
   * Checks whether source branch is up to date with target branch
   * (i.e. targetBranch HEAD is an ancestor of sourceBranch)
   */
  async isBranchUpToDate(repoPath, sourceBranch, targetBranch) {
    try {
      const { stdout: targetSha } = await gitExec(['rev-parse', targetBranch], { cwd: repoPath });
      const { stdout: mergeBase } = await gitExec(['merge-base', targetBranch, sourceBranch], { cwd: repoPath });
      return targetSha.trim() === mergeBase.trim();
    } catch (e) {
      return false;
    }
  }

  /**
   * Executes a safe real Git merge from sourceBranch into targetBranch
   */
  async executeMerge(repoPath, options) {
    const {
      sourceBranch,
      targetBranch,
      message,
      authorName = 'CodeSpace Merge Bot',
      authorEmail = 'bot@codespace.local'
    } = options;

    validateBranchName(sourceBranch);
    validateBranchName(targetBranch);

    // Save current active branch to restore later
    const { stdout: currentBranchOut } = await gitExec(['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: repoPath });
    const originalBranch = currentBranchOut.trim();

    try {
      // Checkout target branch
      await gitExec(['checkout', targetBranch], { cwd: repoPath });
      await gitExec(['config', 'user.name', authorName], { cwd: repoPath });
      await gitExec(['config', 'user.email', authorEmail], { cwd: repoPath });

      // Execute merge --no-ff
      const commitMsg = message || `Merge branch '${sourceBranch}' into ${targetBranch}`;
      await gitExec(['merge', '--no-ff', '-m', commitMsg, sourceBranch], { cwd: repoPath });

      const { stdout: resultingShaOut } = await gitExec(['rev-parse', 'HEAD'], { cwd: repoPath });
      return resultingShaOut.trim();
    } catch (err) {
      // Abort merge if failed in working directory
      try {
        await gitExec(['merge', '--abort'], { cwd: repoPath });
      } catch (e) {
        // ignore
      }
      throw new Error(`Git merge failed: ${err.message}`);
    } finally {
      if (originalBranch && originalBranch !== targetBranch && originalBranch !== 'HEAD') {
        try {
          await gitExec(['checkout', originalBranch], { cwd: repoPath });
        } catch (e) {
          // ignore
        }
      }
    }
  }

  /**
   * Resolves rev-parse to get SHA of any ref/branch
   */
  async getRefSha(repoPath, ref) {
    try {
      const { stdout } = await gitExec(['rev-parse', ref], { cwd: repoPath });
      return stdout.trim();
    } catch (e) {
      return null;
    }
  }
}

module.exports = new GitService();
