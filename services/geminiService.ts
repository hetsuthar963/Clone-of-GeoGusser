
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Massive curated list of diverse locations to ensure variety when AI is slow or fails.
// Includes specific districts, rural areas, and landmarks across all continents.
const BACKUP_LOCATIONS = [
    // --- NORTH AMERICA ---
    { lat: 40.7128, lng: -74.0060, regionName: "New York City, USA" },
    { lat: 36.1699, lng: -115.1398, regionName: "Las Vegas, Nevada, USA" },
    { lat: 29.9511, lng: -90.0715, regionName: "New Orleans, Louisiana, USA" },
    { lat: 51.1784, lng: -115.5708, regionName: "Banff, Alberta, Canada" },
    { lat: 19.4326, lng: -99.1332, regionName: "Mexico City, Mexico" },
    { lat: 46.8139, lng: -71.2080, regionName: "Quebec City, Canada" },
    { lat: 25.7617, lng: -80.1918, regionName: "Miami, Florida, USA" },
    { lat: 64.2008, lng: -149.4937, regionName: "Nenana, Alaska, USA" },
    { lat: 17.0732, lng: -96.7266, regionName: "Oaxaca, Mexico" },
    
    // --- SOUTH AMERICA ---
    { lat: -22.9068, lng: -43.1729, regionName: "Rio de Janeiro, Brazil" },
    { lat: -13.1631, lng: -72.5450, regionName: "Machu Picchu Pueblo, Peru" },
    { lat: -34.6037, lng: -58.3816, regionName: "Buenos Aires, Argentina" },
    { lat: -54.8019, lng: -68.3030, regionName: "Ushuaia, Argentina" },
    { lat: -16.5000, lng: -68.1193, regionName: "La Paz, Bolivia" },
    { lat: 4.7110, lng: -74.0721, regionName: "Bogota, Colombia" },
    { lat: -33.4489, lng: -70.6693, regionName: "Santiago, Chile" },

    // --- EUROPE ---
    { lat: 51.5074, lng: -0.1278, regionName: "London, UK" },
    { lat: 48.8566, lng: 2.3522, regionName: "Paris, France" },
    { lat: 41.9028, lng: 12.4964, regionName: "Rome, Italy" },
    { lat: 64.1466, lng: -21.9426, regionName: "Reykjavik, Iceland" },
    { lat: 52.5200, lng: 13.4050, regionName: "Berlin, Germany" },
    { lat: 59.3293, lng: 18.0686, regionName: "Stockholm, Sweden" },
    { lat: 50.0755, lng: 14.4378, regionName: "Prague, Czech Republic" },
    { lat: 37.9838, lng: 23.7275, regionName: "Athens, Greece" },
    { lat: 41.3851, lng: 2.1734, regionName: "Barcelona, Spain" },
    { lat: 45.4408, lng: 12.3155, regionName: "Venice, Italy" },
    { lat: 55.9533, lng: -3.1883, regionName: "Edinburgh, Scotland" },
    { lat: 42.6507, lng: 18.0944, regionName: "Dubrovnik, Croatia" },
    { lat: 47.4979, lng: 19.0402, regionName: "Budapest, Hungary" },

    // --- ASIA ---
    { lat: 35.6895, lng: 139.6917, regionName: "Tokyo, Japan" },
    { lat: 13.7563, lng: 100.5018, regionName: "Bangkok, Thailand" },
    { lat: 1.3521, lng: 103.8198, regionName: "Singapore" },
    { lat: 37.5665, lng: 126.9780, regionName: "Seoul, South Korea" },
    { lat: 22.3193, lng: 114.1694, regionName: "Hong Kong" },
    { lat: 28.6139, lng: 77.2090, regionName: "New Delhi, India" },
    { lat: 35.0116, lng: 135.7681, regionName: "Kyoto, Japan" },
    { lat: 27.7172, lng: 85.3240, regionName: "Kathmandu, Nepal" },
    { lat: 25.0320, lng: 121.5654, regionName: "Taipei, Taiwan" },
    { lat: 31.2304, lng: 121.4737, regionName: "Shanghai, China" },
    { lat: 14.5995, lng: 120.9842, regionName: "Manila, Philippines" },
    { lat: 11.5564, lng: 104.9282, regionName: "Phnom Penh, Cambodia" },
    { lat: 39.9042, lng: 116.4074, regionName: "Beijing, China" },

    // --- AFRICA ---
    { lat: -33.9249, lng: 18.4241, regionName: "Cape Town, South Africa" },
    { lat: 30.0444, lng: 31.2357, regionName: "Cairo, Egypt" },
    { lat: 31.6295, lng: -7.9811, regionName: "Marrakesh, Morocco" },
    { lat: -1.2921, lng: 36.8219, regionName: "Nairobi, Kenya" },
    { lat: 5.6037, lng: -0.1870, regionName: "Accra, Ghana" },
    { lat: 14.6928, lng: -17.4467, regionName: "Dakar, Senegal" },
    { lat: -18.9137, lng: 47.5361, regionName: "Antananarivo, Madagascar" },

    // --- OCEANIA ---
    { lat: -33.8688, lng: 151.2093, regionName: "Sydney, Australia" },
    { lat: -45.0312, lng: 168.6626, regionName: "Queenstown, New Zealand" },
    { lat: -37.8136, lng: 144.9631, regionName: "Melbourne, Australia" },
    { lat: -17.7134, lng: 178.0650, regionName: "Singatoka, Fiji" },
    { lat: -42.8821, lng: 147.3272, regionName: "Hobart, Tasmania" }
];

/**
 * Pick a random region/country to ensure variety.
 * Uses a mix of AI generation and a massive static database to ensure 
 * true global variety and prevent "same-y" locations.
 */
export const pickRandomSeedLocation = async (): Promise<{ lat: number; lng: number; regionName: string }> => {
  const model = "gemini-2.5-flash";
  
  // 30% chance to SKIP AI and strictly use the curated list for speed and guaranteed variety
  if (Math.random() < 0.3) {
      const randomIdx = Math.floor(Math.random() * BACKUP_LOCATIONS.length);
      return BACKUP_LOCATIONS[randomIdx];
  }

  const prompt = `
    Generate a random lat/lng coordinate for a Street View location.
    CRITICAL RULES:
    1. Do NOT return major capitals (No London, No Tokyo, No NYC).
    2. Pick obscure or interesting locations: rural roads, small districts, coastal towns, or mountain passes.
    3. Diverse Regions: Ensure it could be South America, Eastern Europe, SE Asia, or Africa.
    4. Avoid open oceans.
    Return JSON with keys: lat, lng, regionName.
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
        temperature: 1.2, // High temperature for maximum randomness
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");

    const data = JSON.parse(text);
    
    // Validate coordinates
    if (typeof data.lat !== 'number' || typeof data.lng !== 'number') {
        throw new Error("Invalid coordinates received");
    }

    return {
      lat: data.lat,
      lng: data.lng,
      regionName: data.regionName || "Unknown Region"
    };
  } catch (e) {
    console.warn("Seed generation failed, using massive backup list.", e);
    // Fallback to our large curated list
    const backup = BACKUP_LOCATIONS[Math.floor(Math.random() * BACKUP_LOCATIONS.length)];
    return backup;
  }
};
