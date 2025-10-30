import express from "express";
import bodyParser from "body-parser";
import simpleGit from "simple-git";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(bodyParser.json());
dotenv.config();

const REPO_URL = process.env.REPO_URL;
const LOCAL_PATH = path.join(process.cwd(), "local-repo"); // Local repo clone path

// Initialize simple-git
const git = simpleGit();

app.post("/jira-webhook", (req, res) => {
    try {
        const issue = req.body.issue;

        // Ensure payload has issue data
        if (!issue) {
            return res.status(400).send("Invalid webhook payload");
        }

        const issueType = issue.fields?.issuetype?.name;
        const issueKey = issue.key;
        const issueTitle = issue.fields?.summary;
        const issueDescription = issue.fields?.description;

        // Only process Bugs
        if (issueType === "Bug") {
            console.log("🐞 New/Updated Bug Issue Received:");
            console.log("Key:", issueKey);
            console.log("Title:", issueTitle);
            console.log("Description:", issueDescription);

            // Here you could store in DB, send to Slack, etc.
        } else {
            console.log(`Ignored issue of type: ${issueType}`);
        }

        res.status(200).send("Webhook processed");
    } catch (err) {
        console.error("Error handling Jira webhook:", err);
        res.status(500).send("Server error");
    }
});

app.post("/create-branch", async (req, res) => {
    const { branchName, readmeUpdate } = req.body; // you can pass a custom update string too

    if (!branchName) {
        return res.status(400).json({ error: "branchName is required" });
    }

    // ✅ Prefix with 'bug-fixer-bot-'
    const finalBranchName = `bug-fixer-bot-${branchName}`;

    try {
        // Step 1: Remove old repo if exists
        if (fs.existsSync(LOCAL_PATH)) {
            console.log("🧹 Removing existing repo folder...");
            fs.rmSync(LOCAL_PATH, { recursive: true, force: true });
        }

        // Step 2: Clone repo fresh
        console.log("📥 Cloning repository...");
        const git = simpleGit();
        await git.clone(REPO_URL, LOCAL_PATH);

        // Step 3: Init git for local repo
        const repo = simpleGit(LOCAL_PATH);
        await repo.fetch();
        await repo.pull("origin", "main"); // adjust if your default branch is 'master'

        // Step 4: Create new branch
        await repo.checkoutLocalBranch(finalBranchName);
        console.log(`🌿 Created branch: ${finalBranchName}`);

        // Step 5: Modify README.md
        const readmePath = path.join(LOCAL_PATH, "README.md");
        let content = "";
        if (fs.existsSync(readmePath)) {
            content = fs.readFileSync(readmePath, "utf8");
        }

        const timestamp = new Date().toISOString();
        const updateText =
            readmeUpdate ||
            `\n\n🪲 Update by bug-fixer-bot on ${timestamp}\nBranch: ${finalBranchName}\n`;

        fs.writeFileSync(readmePath, content + updateText, "utf8");
        console.log("📝 Updated README.md file");

        // Step 6: Commit and push changes
        await repo.add("README.md");
        await repo.commit(`🪲 auto: update README.md for ${finalBranchName}`);
        console.log("💾 Committed README.md changes");

        await repo.push("origin", finalBranchName);
        console.log(
            `🚀 Pushed '${finalBranchName}' branch with updated README.md`
        );

        // Step 7: Wait briefly before cleanup (for Windows)
        await new Promise((resolve) => setTimeout(resolve, 1000));

        // Step 8: Delete local repo
        try {
            fs.rmSync(LOCAL_PATH, { recursive: true, force: true });
            console.log("🧹 Deleted local repo folder after push");
        } catch (e) {
            console.warn("⚠️ Repo folder busy, retrying in 1s...");
            setTimeout(() => {
                try {
                    fs.rmSync(LOCAL_PATH, { recursive: true, force: true });
                    console.log("✅ Deleted local repo folder on retry");
                } catch (err) {
                    console.error(
                        "❌ Failed to delete repo folder:",
                        err.message
                    );
                }
            }, 1000);
        }

        res.json({
            success: true,
            message: `Branch '${finalBranchName}' created, README.md updated, committed, pushed, and cleaned up.`,
        });
    } catch (err) {
        console.error("❌ Git error:", err.message);

        if (fs.existsSync(LOCAL_PATH)) {
            fs.rmSync(LOCAL_PATH, { recursive: true, force: true });
            console.log("🧹 Cleaned up repo folder after error");
        }

        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`✅ Jira Webhook listener running on port ${PORT}`);
});
