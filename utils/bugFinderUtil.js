import dotenv from "dotenv";

dotenv.config();

const baseUrl = process.env.FLASK_SERVER;
/**
 * Call bug-finder Flask service
 */
export async function getBuggyFiles(bugTitle, bugDescription, files, topK = 5) {
    const response = await fetch(`${baseUrl}/predict`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            bug_title: bugTitle,
            bug_description: bugDescription,
            files,
            top_k: topK,
        }),
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Bug Finder API error: ${error}`);
    }

    const data = await response.json();
    // Defensive sort (descending confidence)
    return (data.predictions || [])
        .slice() // avoid mutating original
        .sort((a, b) => b.confidence - a.confidence);
}
