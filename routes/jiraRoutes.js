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

        // res.status(200).send("Webhook processed");

        const issueType = issue.fields?.issuetype?.name;
        const issueKey = issue.key;
        const issueTitle = issue.fields?.summary;
        const issueDescription = issue.fields?.description;

        if (issueType !== "Bug" || !issueDescription) {
            console.log(`Ignored issue of type: ${issueType}`);
            return;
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
                await handleMultipleBugs(issueKey, issueTitle, analysis.bugs);
            } else {
                console.log("🟢 Single bug detected");
                await handleSingleBug(issueKey, issueTitle, issueDescription);
            }
        } else {
            await handleSingleBug(issueKey, issueTitle, issueDescription);
        }
        res.status(200).send({
            status: "success",
            message: "Webhook processed",
            isMultipleBugDetectionEnabled: CHECK_MULTIPLE_BUGS,
            includeLogs: INCLUDE_LOGS,
        });
    } catch (err) {
        console.error("Error handling Jira webhook:", err);
        res.status(500).send({
            status: "failed",
            message: err.message,
            isMultipleBugDetectionEnabled: CHECK_MULTIPLE_BUGS,
            includeLogs: INCLUDE_LOGS,
        });
    }
});

export default router;
