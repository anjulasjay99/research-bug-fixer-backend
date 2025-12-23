import OpenAI from "openai";
import dotenv from "dotenv";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

dotenv.config();

export const predictBuggyFiles = async (bugDescription, fileList) => {
    const prompt = `
You are an experienced software engineer. 
Given a bug report and a list of source files, predict which files are most likely to contain the bug.
Return only the name of the file where bug is probably located.

Bug description:
${bugDescription}

Files:
${fileList.join("\n")}
`;

    const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.4,
    });

    return response.choices[0].message.content;
};

export const fixBuggyFiles = async (bugDescription, content) => {
    const prompt = `
You are an experienced software engineer.

Task:
- Analyze the bug description and the provided code.
- If the bug CAN be identified and fixed in the given code:
  - Return the FULL corrected code.
  - Only modify what is necessary.
- If the bug CANNOT be identified in the given code:
  - Return EXACTLY the word: false

Rules:
- Do NOT explain anything.
- Do NOT return code snippets or markdown.
- Either return the full fixed code OR the exact word: false.

Bug description:
${bugDescription}

Code:
${content}
`;

    const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.2,
    });

    const output = response.choices[0].message.content?.trim();

    // Defensive validation
    if (!output || output.toLowerCase() === "false") {
        return false;
    }

    return output;
};
