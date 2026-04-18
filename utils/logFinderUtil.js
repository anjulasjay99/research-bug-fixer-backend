import dotenv from "dotenv";

dotenv.config();

const baseUrl = process.env.FLASK_SERVER;

/**
 * Call logs endpoint in Flask service
 */
export async function getLogs(files) {
    const response = await fetch(`${baseUrl}/logs`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            files,
        }),
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Logs API error: ${error}`);
    }

    const data = await response.json();
    console.log(`Logs received: ${JSON.stringify(data)}`);
    return data;
}
