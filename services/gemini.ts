import { GoogleGenAI } from "@google/genai";

// Initialize Gemini Client
// Note: API Key is expected to be in process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getJungleWisdom = async (score: number): Promise<string> => {
  try {
    if (!process.env.API_KEY) {
      return "Джунгли молчат... (Нет ключа API)";
    }

    const modelId = 'gemini-2.5-flash';
    const prompt = `
      Представь, что ты мудрый дух джунглей. Игрок по имени Алик только что закончил игру, собрав ${score} бананов.
      Напиши короткую, смешную или ободряющую фразу на русском языке (максимум 15 слов).
      Если мало бананов (меньше 10) - пошути по-доброму.
      Если много (больше 50) - похвали эпично.
    `;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });

    return response.text?.trim() || "Джунгли зовут!";
  } catch (error) {
    console.error("Ошибка духа джунглей:", error);
    return "Бананы - это сила! Попробуй еще раз.";
  }
};
