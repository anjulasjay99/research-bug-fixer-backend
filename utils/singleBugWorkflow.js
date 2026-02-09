import {
    pullRepository,
    pushCodeChanges,
    deleteGitRepository,
    getFileList,
    readFileAsString,
    writeFileContent,
} from "../utils/gitRepoUtils.js";
import { fixBuggyFiles } from "../utils/openaiUtils.js";
import { getBuggyFiles } from "../utils/bugFinderUtil.js";
import { getLogs } from "../utils/logFinderUtil.js";
import path from "path";
import dotenv from "dotenv";
dotenv.config();

const LOCAL_PATH = path.join(process.cwd(), "git-repos");
const INCLUDE_LOGS = process.env.INCLUDE_LOGS === "true";

export async function handleSingleBug(issueKey, issueTitle, issueDescription) {
    await pullRepository(issueKey);

    const fileList = await getFileList(LOCAL_PATH);
    const buggyFileList = await getBuggyFiles(
        issueTitle,
        issueDescription,
        fileList,
        10,
    );

    let logs = [];
    if (INCLUDE_LOGS) {
        logs = await getLogs(
            buggyFileList.map(({ file }) =>
                file.replace(/^git-repos[\\/]/, "").replace(/\\/g, "/"),
            ),
        );
    }

    for (let i = 0; i < buggyFileList.length; i++) {
        const filePath = buggyFileList[i].file;

        const fileLogs = INCLUDE_LOGS
            ? logs.find(
                  (log) =>
                      log.file ===
                      filePath
                          .replace(/^git-repos[\\/]/, "")
                          .replace(/\\/g, "/"),
              )?.logs || []
            : [];

        const fileContent = await readFileAsString(filePath);

        const result = await fixBuggyFiles(
            issueDescription,
            fileContent,
            fileLogs,
        );

        if (result !== false) {
            await writeFileContent(filePath, result);
            await pushCodeChanges(issueKey, issueTitle);
            await deleteGitRepository();
            return;
        }
    }

    throw new Error("No fix found for single bug");
}
