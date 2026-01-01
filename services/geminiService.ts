
import { GoogleGenAI, Type } from "@google/genai";
import { PromptTemplate } from "../types";

const API_KEY = process.env.API_KEY || '';

export const getGeminiClient = () => {
    if (!API_KEY) return null;
    return new GoogleGenAI({ apiKey: API_KEY });
};

export const generateFinancialReport = async (
    promptTemplate: PromptTemplate,
    telemetryData: string
) => {
    const ai = getGeminiClient();
    if (!ai) {
        throw new Error("Gemini API key is not configured.");
    }

    const finalPrompt = promptTemplate.template.replace('{{gameData}}', telemetryData);

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{ role: 'user', parts: [{ text: finalPrompt }] }],
            config: {
                responseMimeType: "application/json",
                responseSchema: promptTemplate.schema
            }
        });

        const text = response.text;
        if (!text) throw new Error("Empty response from Gemini");
        return JSON.parse(text);
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
};

export const refineFinancialSuggestion = async (
    originalIssue: string,
    originalSuggestion: string,
    context: string
): Promise<string> => {
    const ai = getGeminiClient();
    if (!ai) return originalSuggestion;

    const prompt = `
        Original Issue: ${originalIssue}
        Original Suggestion: ${originalSuggestion}
        User Context: ${context}
        
        Task: Refine the financial suggestion based on the context. 
        Return ONLY the refined suggestion string, keep it professional and numerical where applicable.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
        });
        return response.text?.trim() || originalSuggestion;
    } catch (error) {
        return originalSuggestion;
    }
};
