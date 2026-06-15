import { handleSingleBug } from "./singleBugWorkflow.js";

export async function handleMultipleBugs(
    issueKey,
    issueTitle,
    bugScenarios,
    fileList,
    isLocalizationEnabled = false,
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
            isLocalizationEnabled,
        );
        results.push(result);
    }
    return results;
}
