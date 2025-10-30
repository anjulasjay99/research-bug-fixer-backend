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
Given a bug report and code that causes it, fix the bug in the code considering the given report.
Generate the whole code fixing the bug. 
Only update necessary parts of the code to fix the bug. 
Return only the generated code as a text not as a code snippet.

Bug description:
${bugDescription}

Code:
${content}
`;

    const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.4,
    });

    return response.choices[0].message.content;
};
