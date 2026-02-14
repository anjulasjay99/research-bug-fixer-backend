import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import simpleGit from "simple-git";

dotenv.config();

const REPO_URL = process.env.REPO_URL;
const LOCAL_PATH =
    "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip";

export const pullRepository = async (issueKey) => {
    try {
        await deleteGitRepository();
        console.log("📥 Cloning repository...");

        const git = simpleGit();
        await git.clone(REPO_URL, LOCAL_PATH);

        const repo = simpleGit(LOCAL_PATH);

        await repo.pull("origin", "HEAD");

        console.log("✅ Repository ready");
    } catch (err) {
        console.error("❌ Git error:", err.message);
        throw err;
    }
};

const ALLOWED_EXTENSIONS = new Set([
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
    ".java",
    ".py",
    ".go",
    ".rb",
    ".php",
    ".cs",
    ".cpp",
    ".c",
    ".h",
    ".hpp",
    ".swift",
    ".kt",
    ".rs",
    ".scala",
    ".html",
    ".css",
    ".scss",
    ".json",
    ".yaml",
    ".yml",
    ".sh",
]);

const EXCLUDED_DIRS = new Set([
    "node_modules",
    "dist",
    "build",
    "coverage",
    ".git",
    ".github",
    "__tests__",
    "tests",
    "test",
]);

export const getFileList = async (dirPath) => {
    let files = [];

    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
        // Skip hidden files & folders
        if (entry.name.startsWith(".")) continue;

        const fullPath = path.join(dirPath, entry.name);

        // Skip excluded directories
        if (entry.isDirectory() && EXCLUDED_DIRS.has(entry.name)) continue;

        if (entry.isDirectory()) {
            const subFiles = await getFileList(fullPath);
            files = files.concat(subFiles);
        } else {
            const ext = path.extname(entry.name).toLowerCase();

            // Skip if not allowed extension
            if (!ALLOWED_EXTENSIONS.has(ext)) continue;

            // Skip test files
            if (
                entry.name.includes(".test.") ||
                entry.name.includes(".spec.") ||
                entry.name.endsWith(".test.js") ||
                entry.name.endsWith(".spec.js")
            )
                continue;

            const relativePath = path.relative(process.cwd(), fullPath);
            files.push(relativePath);
        }
    }

    return [
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\zerver\\data_import\\mattermost.py",
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\web\\e2e-tests\\realm-playground.test.ts",
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\confirmation\\migrations\\0004_remove_confirmationmanager.py",
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\web\\styles\\buttons.css",
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\web\\src\\unread.ts",
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\scripts\\lib\\setup_path.py",
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\zerver\\lib\\string_validation.py",
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\zerver\\lib\\thumbnail.py",
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\zerver\\lib\\export.py",
        "D:\\Me\\Msc - SLIIT\\Y6S1\\Research\\Application\\eval-repos\\zulip\\zproject\\__init__.py",
    ];
};

export const readFileAsString = async (filePath) => {
    try {
        const content = await fs.promises.readFile(filePath, "utf-8");
        return content;
    } catch (error) {
        console.error(`❌ Failed to read file: ${filePath}`, error);
        throw error;
    }
};

export const writeFileContent = async (filePath, content) => {
    try {
        // Ensure the directory exists before writing
        const dir = path.dirname(filePath);
        await fs.promises.mkdir(dir, { recursive: true });

        await fs.promises.writeFile(filePath, content, "utf-8");
        console.log(`✅ File written successfully: ${filePath}`);
    } catch (error) {
        console.error(`❌ Failed to write file: ${filePath}`, error);
        throw error;
    }
};

export const pushCodeChanges = async (issueKey, issueTitle) => {
    const repo = simpleGit(LOCAL_PATH);

    const branchName = `bug-fixer-bot-${issueKey}-${issueTitle
        .toLowerCase()
        .split(" ")
        .join("-")}`;
    await repo.checkoutLocalBranch(branchName);
    console.log(`🌿 Created branch: ${branchName}`);

    await repo.add(".");
    await repo.commit(`🪲 auto: fix ${issueKey}-${issueTitle}`);
    console.log("💾 Committed changes");

    await repo.push("origin", branchName);
    console.log(`🚀 Pushed '${branchName}' branch`);
};

export const deleteGitRepository = async () => {
    if (fs.existsSync(LOCAL_PATH)) {
        console.log("🧹 Removing existing repo folder...");
        fs.rmSync(LOCAL_PATH, { recursive: true, force: true });
    }
};
