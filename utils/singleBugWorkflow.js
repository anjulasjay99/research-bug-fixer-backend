import {
    commitCodeChanges,
    resolveRepoRoot,
    getFileList,
    readFileAsString,
    writeFileContent,
} from "../utils/gitRepoUtils.js";
import { fixBuggyFiles } from "../utils/openaiUtils.js";
import { getBuggyFiles } from "../utils/bugFinderUtil.js";
import dotenv from "dotenv";
dotenv.config();

export async function handleSingleBug(
    issueKey,
    issueTitle,
    issueDescription,
    fileList,
    errorLogs,
) {
    const repoRoot = resolveRepoRoot();
    let processingFile = null;

    const effectiveFileList =
        Array.isArray(fileList) && fileList.length > 0
            ? fileList
            : await getFileList(repoRoot);
    const buggyFileList = await getBuggyFiles(
        issueTitle,
        issueDescription,
        effectiveFileList,
        10,
    );
    console.log(`buggfiles: ${JSON.stringify(buggyFileList)}`);

    const logs = Array.isArray(errorLogs) ? errorLogs : [];

    try {
        for (let i = 0; i < buggyFileList.length; i++) {
            const filePath = buggyFileList[i].file;
            processingFile = filePath;

            const fileLogs =
                logs.find((log) => {
                    const rel = filePath
                        .replace(repoRoot, "")
                        .replace(/^[\\/]/, "")
                        .replace(/\\/g, "/");
                    return log.file === rel;
                })?.logs || [];

            const fileContent = await readFileAsString(filePath);

            console.log(`Trying file: ${filePath}`);

            const result = await fixBuggyFiles(
                issueDescription,
                fileContent,
                fileLogs,
            );

            if (result !== false) {
                await writeFileContent(filePath, result);
                const branch = await commitCodeChanges(
                    repoRoot,
                    issueKey,
                    issueTitle,
                );
                return {
                    repository: process.env.REPO,
                    repoRoot,
                    fixed_file: filePath,
                    issueKey,
                    title: issueTitle,
                    description: issueDescription,
                    branch,
                    candidates: buggyFileList,
                    providedFileList: Array.isArray(fileList)
                        ? fileList.length
                        : 0,
                    providedErrorLogs: Array.isArray(errorLogs)
                        ? errorLogs.length
                        : 0,
                    logs,
                };
            }
        }
    } catch (error) {
        if (!error.processingFile) {
            error.processingFile = processingFile;
        }
        throw error;
    }

    const noFixError = new Error("No fix found for single bug");
    noFixError.processingFile = processingFile;
    throw noFixError;
}
