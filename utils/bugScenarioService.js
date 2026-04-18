import dotenv from "dotenv";
dotenv.config();

const FLASK_SERVER = process.env.FLASK_SERVER || "http://localhost:5000";

export async function analyzeBugScenarios(title, description) {
    try {
        const response = await fetch(`${FLASK_SERVER}/analyze-ticket`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                title,
                description,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(
                `Bug scenario analysis failed with status ${response.status}: ${errorText}`,
            );
        }

        return await response.json();
    } catch (error) {
        throw new Error(
            `Unable to reach bug scenario analysis service at ${FLASK_SERVER}: ${error.message}`,
            { cause: error },
        );
    }
    // { isMultipleBugs: boolean, bugs: [...] }
}
