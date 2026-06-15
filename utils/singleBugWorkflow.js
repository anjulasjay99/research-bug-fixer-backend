import { readFileAsString, writeFileContent } from "../utils/gitRepoUtils.js";
import { fixBuggyFiles } from "../utils/openaiUtils.js";
import { getBuggyFiles } from "../utils/bugFinderUtil.js";
import dotenv from "dotenv";
dotenv.config();

export async function handleSingleBug(
    issueKey,
    issueTitle,
    issueDescription,
    fileList,
    isLocalizationEnabled = false,
) {
    let processingFile = null;

    const effectiveFileList = Array.isArray(fileList) ? fileList : [];

    let buggyFileList;
    if (isLocalizationEnabled) {
        buggyFileList = await getBuggyFiles(
            issueTitle,
            issueDescription,
            effectiveFileList,
            10,
        );
    } else {
        buggyFileList = effectiveFileList.map((file) => ({ file, confidence: null }));
    }

    console.log(`buggyFiles: ${JSON.stringify(buggyFileList)}`);

    try {
        for (let i = 0; i < buggyFileList.length; i++) {
            const filePath = buggyFileList[i].file;
            processingFile = filePath;

            const fileContent = await readFileAsString(filePath);
            console.log(`Trying file: ${filePath}`);

            const result = await fixBuggyFiles(issueDescription, fileContent);

            if (result !== false) {
                await writeFileContent(filePath, result);
                return {
                    fixed_file: filePath,
                    issueKey,
                    candidates: buggyFileList,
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
