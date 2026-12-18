import type { ProjectIdea, AIAnalysisResult } from '../types';

/**
 * Client for the server-side Gemini proxy (/api/gemini).
 *
 * The Gemini API key lives only on the server (Vercel env var GEMINI_API_KEY).
 * Nothing in this file may reference the key. If the server is unavailable
 * (e.g. running plain `vite` without `vercel dev`, or the key is not set),
 * each function falls back to demo/placeholder output as before.
 */

// Keep in sync with api/gemini.ts (the server enforces these too).
const MAX_SUBMISSIONS = 100;
const MAX_CHAT_HISTORY = 20;

const callGemini = async <T>(task: string, input: unknown): Promise<T> => {
  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, input }),
  });
  if (!res.ok) {
    throw new Error(`AI service error (${res.status})`);
  }
  return (await res.json()) as T;
};

const FALLBACK_ANALYSIS: AIAnalysisResult = {
  topPriorities: [
    { topic: 'Water Access', count: 3, description: 'Citizens are requesting new boreholes and wells for clean water.', cost: 2400000 },
    { topic: 'Roads & Infrastructure', count: 2, description: 'Requests focus on repairing roads and bridges for better transport.', cost: 10000000 },
    { topic: 'Healthcare', count: 2, description: 'Submissions highlight the need for better hospital facilities and equipment.', cost: 6500000 },
  ],
  sentiment: { positive: 4, neutral: 6, negative: 2 },
};

export const analyzeSubmissions = async (submissions: ProjectIdea[]): Promise<AIAnalysisResult> => {
  // 1. Check Cache
  // Create a simple cache key based on the number of items and the ID of the most recent item (assuming list is sorted or prepended)
  // If the list is empty, key is 'empty'. If not, we use the length + first item ID as a fingerprint.
  const cacheKey = `homa_bay_analysis_cache_${submissions.length}_${submissions[0]?.id || 'empty'}`;

  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      return JSON.parse(cached) as AIAnalysisResult;
    }
  } catch (e) {
    console.warn("Failed to read from cache", e);
  }

  try {
    const { result } = await callGemini<{ result: AIAnalysisResult }>('analyze', {
      submissions: submissions.slice(0, MAX_SUBMISSIONS).map(s => ({
        title: s.title,
        description: s.description,
        location: s.location,
        category: s.category,
      })),
    });

    if (result && result.topPriorities && result.sentiment) {
        // 2. Save to Cache
        try {
            localStorage.setItem(cacheKey, JSON.stringify(result));
        } catch (e) {
            console.warn("Failed to save to cache (likely quota exceeded)", e);
        }
        return result;
    }
    throw new Error("Invalid JSON structure from Gemini API");
  } catch (error) {
    console.error("Error analyzing submissions with Gemini API:", error);
    return FALLBACK_ANALYSIS;
  }
};

export const getConciergeResponse = async (newIdea: ProjectIdea, allIdeas: ProjectIdea[]): Promise<string> => {
    const similarIdeas = allIdeas.filter(idea => {
        const titleWords = new Set(idea.title.toLowerCase().split(' '));
        const newTitleWords = newIdea.title.toLowerCase().split(' ');
        return newTitleWords.some(word => titleWords.has(word) && word.length > 3);
    }).length;

    try {
        const { text } = await callGemini<{ text: string }>('concierge', {
          title: newIdea.title,
          description: newIdea.description,
          location: newIdea.location,
          similarCount: similarIdeas,
        });
        if (!text) throw new Error('Empty response');
        return text;
    } catch(error) {
        console.error("Error generating concierge response:", error);
        return `Thank you for your submission about "${newIdea.title}". We've received it and our team will review it. We found ${similarIdeas} other similar submission(s) from your fellow citizens. This helps us understand the priorities of the community. You can track the overall community priorities on the main dashboard.`;
    }
};

export const enhanceDescription = async (description: string): Promise<string> => {
  try {
    const { text } = await callGemini<{ text: string }>('enhance', { description });
    return text || description;
  } catch(error) {
    console.error("Error enhancing description:", error);
    return description; // Return original on error
  }
};

export const getChatResponse = async (
    history: { role: string; parts: { text: string }[] }[],
    newMessage: string,
    groundingContext: string | null
): Promise<string> => {
  try {
    const { text } = await callGemini<{ text: string }>('chat', {
      history: history.slice(-MAX_CHAT_HISTORY).map(h => ({
        role: h.role === 'model' ? 'model' : 'user',
        text: h.parts.map(p => p.text).join('\n'),
      })),
      message: newMessage,
      groundingContext,
    });
    if (!text) throw new Error('Empty response');
    return text;
  } catch (error) {
    console.error("Error getting chat response:", error);
    return "I'm sorry, I encountered an error and cannot respond at the moment. Please try again later.";
  }
};
