import dotenv from "dotenv";
dotenv.config();

const FLASK_SERVER = process.env.FLASK_SERVER || "http://localhost:5000";

export async function analyzeBugScenarios(title, description) {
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

    return await response.json();
    // { isMultipleBugs: boolean, bugs: [...] }
}
