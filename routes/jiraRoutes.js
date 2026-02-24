import { Router } from "express";
import { analyzeBugScenarios } from "../utils/bugScenarioService.js";
import { handleSingleBug } from "../utils/singleBugWorkflow.js";
import { handleMultipleBugs } from "../utils/multiBugWorkflow.js";
import dotenv from "dotenv";
dotenv.config();

const router = Router();
const CHECK_MULTIPLE_BUGS = process.env.CHECK_MULTIPLE_BUGS === "true";
const INCLUDE_LOGS = process.env.INCLUDE_LOGS === "true";

router.post("/jira-webhook", async (req, res) => {
    try {
        const issue = req.body.issue;
        if (!issue) {
            return res.status(400).send("Invalid webhook payload");
        }

        const issueType = issue.fields?.issuetype?.name;
        const issueKey = issue.key;
        const issueTitle = issue.fields?.summary;
        const issueDescription = issue.fields?.description;
        const issueFileList = issue.file_list || [];
        const issueErrorLogs = issue.error_logs || [];

        if (issueType !== "Bug" || !issueDescription) {
            console.log(`Ignored issue of type: ${issueType}`);
            return res.status(200).send({
                status: "ignored",
                issueType,
                issueKey,
                title: issueTitle,
                description: issueDescription || null,
            });
        }

        console.log("🐞 Bug received:", issueKey);

        if (CHECK_MULTIPLE_BUGS) {
            const analysis = await analyzeBugScenarios(
                issueTitle,
                issueDescription,
            );

            console.log(`analysis: ${JSON.stringify(analysis)}`);

            if (analysis.isMultipleBugs) {
                console.log(
                    `🔀 Multiple bugs detected: ${analysis.bugs.length}`,
                );
                const results = await handleMultipleBugs(
                    issueKey,
                    issueTitle,
                    analysis.bugs,
                    issueFileList,
                    issueErrorLogs,
                );
                return res.status(200).send({
                    status: "success",
                    message: "Webhook processed",
                    isMultipleBugDetectionEnabled: CHECK_MULTIPLE_BUGS,
                    includeLogs: INCLUDE_LOGS,
                    analysis,
                    results,
                });
            } else {
                console.log("🟢 Single bug detected");
                const result = await handleSingleBug(
                    issueKey,
                    issueTitle,
                    issueDescription,
                    issueFileList,
                    issueErrorLogs,
                );
                return res.status(200).send({
                    status: "success",
                    message: "Webhook processed",
                    isMultipleBugDetectionEnabled: CHECK_MULTIPLE_BUGS,
                    includeLogs: INCLUDE_LOGS,
                    analysis,
                    ...result,
                });
            }
        } else {
            const result = await handleSingleBug(
                issueKey,
                issueTitle,
                issueDescription,
                issueFileList,
                issueErrorLogs,
            );
            return res.status(200).send({
                status: "success",
                message: "Webhook processed",
                isMultipleBugDetectionEnabled: CHECK_MULTIPLE_BUGS,
                includeLogs: INCLUDE_LOGS,
                ...result,
            });
        }
    } catch (err) {
        console.error("Error handling Jira webhook:", err);
        res.status(500).send({
            status: "failed",
            message: err.message,
            processingFile: err.processingFile || null,
            isMultipleBugDetectionEnabled: CHECK_MULTIPLE_BUGS,
            includeLogs: INCLUDE_LOGS,
        });
    }
});

export default router;
