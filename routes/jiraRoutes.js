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
import { getBuggyFiles } from "../utils/bugFinderUtil.js";
import { getLogs } from "../utils/logFinderUtil.js";
import dotenv from "dotenv";

dotenv.config();

const router = Router();

const LOCAL_PATH = path.join(process.cwd(), "git-repos");
const INCLUDE_LOGS = process.env.INCLUDE_LOGS == "true" ? true : false;

router.post("/jira-webhook", async (req, res) => {
    try {
        const issue = req.body.issue;

        // Ensure payload has issue data
        if (!issue) {
            return res.status(400).send("Invalid webhook payload");
        } else {
            res.status(200).send("Webhook processed");
        }

        const issueType = issue.fields?.issuetype?.name;
        const issueKey = issue.key;
        const issueTitle = issue.fields?.summary;
        const issueDescription = issue.fields?.description;

        // Only process Bugs
        if (issueType === "Bug" && Boolean(issueDescription)) {
            console.log("🐞 New/Updated Bug Issue Received:");
            console.log("Key:", issueKey);
            console.log("Title:", issueTitle);
            console.log("Description:", issueDescription);

            await pullRepository(issueKey);
            const fileList = await getFileList(LOCAL_PATH);
            console.log("Files:", fileList);

            const buggyFileList = await getBuggyFiles(
                issueTitle,
                issueDescription,
                fileList,
                10,
            );
            console.log("Buggy Files:", JSON.stringify(buggyFileList));

            let generatedFix = false;
            let fixedFileIndex = -1;
            let logs = [];

            if (INCLUDE_LOGS) {
                logs = await getLogs(
                    buggyFileList.map(
                        ({ file }) =>
                            file
                                .replace(/^git-repos[\\/]/, "") // remove leading "git-repos\" or "git-repos/"
                                .replace(/\\/g, "/"), // convert Windows slashes to Unix
                    ),
                );
            } else {
                console.log("ignoring logs");
            }

            for (let i = 0; i < buggyFileList.length; i++) {
                const filePath = buggyFileList[i].file;

                let fileLogs = [];

                if (INCLUDE_LOGS) {
                    // Find the corresponding logs for this file
                    const fileLog = logs.find(
                        (log) =>
                            log.file ===
                            filePath
                                .replace(/^git-repos[\\/]/, "")
                                .replace(/\\/g, "/"),
                    ); // convert Windows slashes to Unix);
                    fileLogs = fileLog ? fileLog.logs : [];
                }

                console.log(`logs: ${JSON.stringify(fileLogs)}`);

                const fileContent = await readFileAsString(filePath);
                console.log("Trying file:", filePath);

                const result = await fixBuggyFiles(
                    issueDescription,
                    fileContent,
                    fileLogs,
                );

                if (result !== false) {
                    generatedFix = result;
                    fixedFileIndex = i;
                    break;
                }
            }

            if (!generatedFix) {
                console.log("No fix found in any file");
                return false; // or throw error
            }

            await writeFileContent(
                buggyFileList[fixedFileIndex].file,
                generatedFix,
            );

            await pushCodeChanges(issueKey, issueTitle);
            await deleteGitRepository();
        } else {
            console.log(`Ignored issue of type: ${issueType}`);
        }
    } catch (err) {
        console.error("Error handling Jira webhook:", err);
        res.status(500).send("Server error");
    }
});

export default router;
