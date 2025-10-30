import { Router } from "express";
import {
    deleteGitRepository,
    getFileList,
    pullRepository,
    pushCodeChanges,
    readFileAsString,
    writeFileContent,
} from "../utils/gitRepoUtils.js";
import path from "path";
import { fixBuggyFiles, predictBuggyFiles } from "../utils/openaiUtils.js";

const router = Router();

const LOCAL_PATH = path.join(process.cwd(), "git-repos");

router.post("/jira-webhook", async (req, res) => {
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

            await pullRepository(issueKey);
            const fileList = await getFileList(LOCAL_PATH);
            console.log("Files:", fileList);

            const openaiRes = await predictBuggyFiles(
                issueDescription,
                fileList
            );
            console.log("Buggy File:", openaiRes);

            const fileContent = await readFileAsString(openaiRes);
            console.log("File Content:", fileContent);

            const generatedFix = await fixBuggyFiles(
                issueDescription,
                fileContent
            );

            console.log("Generated Fix:", generatedFix);

            await writeFileContent(openaiRes, generatedFix);
            await pushCodeChanges(issueKey, issueTitle);
            //await deleteGitRepository();
        } else {
            console.log(`Ignored issue of type: ${issueType}`);
        }

        res.status(200).send("Webhook processed");
    } catch (err) {
        console.error("Error handling Jira webhook:", err);
        res.status(500).send("Server error");
    }
});

export default router;
