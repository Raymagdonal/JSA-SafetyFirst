
import { GoogleGenAI, Type } from "@google/genai";
import { AICompletionResponse } from '../types';

export const generateJSAContent = async (jobTitle: string): Promise<AICompletionResponse | null> => {
  const apiKey = process.env.API_KEY;
  
  if (!apiKey) {
    console.error("API Key is missing");
    return null;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    // We want structured JSON output for the table rows
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Create a Job Safety Analysis (JSA) table for the position of: "${jobTitle}".
      Provide 4-6 key work steps. For each step:
      1. List potential hazards.
      2. List preventive control measures.
      3. Estimate Risk Probability (1=Low/Rare, 2=Medium/Occasional, 3=High/Frequent).
      4. Estimate Risk Severity (1=Low/Minor, 2=Medium/Medical Treatment, 3=High/Fatal or Major Damage).
      
      Ensure the language is in Thai (ภาษาไทย).
      The output must be a structured list.
      Hazards and Controls should be formatted as bullet points (using - ) if there are multiple.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.STRING, description: "The work step description" },
                  hazards: { type: Type.STRING, description: "Potential hazards" },
                  controls: { type: Type.STRING, description: "Control measures" },
                  riskProbability: { type: Type.INTEGER, description: "1, 2, or 3" },
                  riskSeverity: { type: Type.INTEGER, description: "1, 2, or 3" }
                },
                required: ["step", "hazards", "controls", "riskProbability", "riskSeverity"]
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return null;

    return JSON.parse(text) as AICompletionResponse;

  } catch (error) {
    console.error("Error generating JSA content:", error);
    throw error;
  }
};
