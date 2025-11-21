
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Pick a random region/country to ensure variety.
 * We don't generate images anymore, we just want a seed location.
 */
export const pickRandomSeedLocation = async (): Promise<{ lat: number; lng: number; regionName: string }> => {
  const model = "gemini-2.5-flash";
  
  // We ask Gemini for a random populous city or interesting landmark region
  // to avoid landing in the middle of the ocean too often.
  const prompt = `
    Generate a random lat/lng coordinate for a location that is likely to have Google Street View coverage.
    Focus on interesting, diverse parts of the world (e.g. Europe, Americas, Asia, Australia, South Africa).
    Avoid open oceans.
    Return JSON: { "lat": number, "lng": number, "regionName": string }
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                lat: { type: Type.NUMBER },
                lng: { type: Type.NUMBER },
                regionName: { type: Type.STRING }
            },
            required: ["lat", "lng", "regionName"]
        },
        temperature: 1.2, // High temperature for variety
      }
    });

    const data = JSON.parse(response.text || "{}");
    return {
      lat: data.lat || 48.8566,
      lng: data.lng || 2.3522,
      regionName: data.regionName || "Paris, France"
    };
  } catch (e) {
    console.error("Seed generation failed", e);
    return { lat: 40.7128, lng: -74.0060, regionName: "New York, USA" };
  }
};
