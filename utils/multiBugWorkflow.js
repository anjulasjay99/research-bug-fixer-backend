import { handleSingleBug } from "./singleBugWorkflow.js";

/**
 * Resolves bugs one-by-one using decomposed bug scenarios
 */
export async function handleMultipleBugs(
    issueKey,
    issueTitle,
    bugScenarios,
    fileList,
    errorLogs,
) {
    const results = [];
    for (let i = 0; i < bugScenarios.length; i++) {
        const bugDescription = bugScenarios[i]
            .filter((line) => !line.startsWith("[context]"))
            .join(". ");

        console.log(`🧩 Resolving bug ${i + 1}/${bugScenarios.length}`);
        console.log(bugDescription);

        const result = await handleSingleBug(
            `${issueKey}-BUG-${i + 1}`,
            `${issueTitle} (Bug ${i + 1})`,
            bugDescription,
            fileList,
            errorLogs,
        );
        results.push(result);
    }
    return results;
}
