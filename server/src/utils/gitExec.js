const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

const SAFE_BRANCH_REGEX = /^(?!\/)(?!.*\/\.)(?!.*\.\.)[a-zA-Z0-9_\-./]+(?<!\.lock)(?<!\/)$/;
const SAFE_FILE_PATH_REGEX = /^(?!.*(?:\.\.|\/\.\.|\.\.\/))[a-zA-Z0-9_\-. /@+]+$/;

/**
 * Validates a git branch name to prevent malicious flags or path escapes.
 */
function validateBranchName(branchName) {
  if (!branchName || typeof branchName !== 'string') {
    throw new Error('Invalid branch name: must be a non-empty string');
  }
  const trimmed = branchName.trim();
  if (trimmed.startsWith('-') || !SAFE_BRANCH_REGEX.test(trimmed)) {
    throw new Error(`Invalid branch name format: "${branchName}"`);
  }
  return trimmed;
}

/**
 * Validates relative file paths within a repository to prevent directory traversal.
 */
function validateFilePath(filePath) {
  if (filePath === '' || filePath === '.' || filePath === undefined) return '';
  if (typeof filePath !== 'string') {
    throw new Error('Invalid file path: must be a string');
  }
  const normalized = path.normalize(filePath).replace(/^(\.\/|\/)+/, '');
  if (normalized.startsWith('..') || !SAFE_FILE_PATH_REGEX.test(normalized)) {
    throw new Error(`Invalid file path format: "${filePath}"`);
  }
  return normalized;
}

/**
 * Executes a git command safely using execFile with argument arrays.
 * 
 * @param {string[]} args - Git command arguments array
 * @param {object} options - Options including cwd, timeout, maxBuffer
 * @returns {Promise<{stdout: string, stderr: string}>}
 */
function gitExec(args, options = {}) {
  const {
    cwd,
    timeout = 30000,
    maxBuffer = 10 * 1024 * 1024, // 10MB
    env = {}
  } = options;

  if (cwd && !fs.existsSync(cwd)) {
    throw new Error(`Repository directory does not exist: ${cwd}`);
  }

  const execEnv = {
    ...process.env,
    LC_ALL: 'C',
    GIT_TERMINAL_PROMPT: '0',
    GIT_CONFIG_NOSYSTEM: '1',
    ...env
  };

  return new Promise((resolve, reject) => {
    execFile(
      'git',
      args,
      {
        cwd,
        timeout,
        maxBuffer,
        env: execEnv,
        shell: false
      },
      (error, stdout, stderr) => {
        if (error) {
          const enhancedError = new Error(
            `Git command failed: git ${args.join(' ')}\nError: ${error.message}\nStderr: ${stderr}`
          );
          enhancedError.code = error.code;
          enhancedError.stderr = stderr;
          enhancedError.stdout = stdout;
          return reject(enhancedError);
        }
        resolve({ stdout: stdout.toString(), stderr: stderr.toString() });
      }
    );
  });
}

module.exports = {
  gitExec,
  validateBranchName,
  validateFilePath
};
