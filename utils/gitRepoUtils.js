import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import simpleGit from "simple-git";

dotenv.config();

const REPO_URL = process.env.REPO_URL;
const LOCAL_PATH = path.join(process.cwd(), "git-repos");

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

export const getFileList = async (dirPath) => {
    let files = [];

    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
        // Skip hidden files and directories (starting with '.')
        if (entry.name.startsWith(".")) continue;

        const fullPath = path.join(dirPath, entry.name);

        // Skip .git and .github explicitly
        if (entry.isDirectory() && [".git", ".github"].includes(entry.name))
            continue;

        if (entry.isDirectory()) {
            const subFiles = await getFileList(fullPath);
            files = files.concat(subFiles);
        } else {
            // Convert to relative path from current working directory
            const relativePath = path.relative(process.cwd(), fullPath);
            files.push(relativePath);
        }
    }

    return files;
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
