
import { GoogleGenAI } from "@google/genai";
import { AutomationTask, ProxyConfig, IGCredentials } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const generateAutomationScript = async (task: AutomationTask, credentials: IGCredentials, proxy?: ProxyConfig) => {
  const prompt = `
    You are a Senior Automation Engineer. Generate a production-ready Node.js script using Playwright to automate Instagram DMs.
    
    TASK DETAILS:
    - Recipient: ${task.recipient}
    - Message: ${task.message}
    - Has Image: ${task.imagePreview ? 'Yes (Base64 data provided in task)' : 'No'}
    - Timezone: ${task.timezone}
    - Scheduled: ${task.scheduledTime}
    
    AUTHENTICATION:
    - Username: ${credentials.username}
    - Password: [REDACTED_IN_LOGS_USE_ENV_VAR]
    
    PROXY CONFIG:
    - ${proxy ? `Type: ${proxy.type}, Host: ${proxy.host}:${proxy.port}` : 'None'}
    
    REQUIREMENTS:
    1. Modular separation (Auth, Proxy, Sender).
    2. Persist cookies to 'sessions/${credentials.username}_auth.json'.
    3. Precise scheduling logic using 'node-schedule' or 'cron' targeting ${task.timezone}.
    4. SOCKS5 Proxy implementation for Playwright.
    5. Error handling for checkpoints, 2FA, and login failures.
    6. Send text first, then upload the image.
    7. For the image: provide instructions on how to decode the base64 string provided in the metadata and upload it as a temporary file.
    
    Return only the functional, well-commented code in Markdown.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 4000 }
      }
    });
    return response.text;
  } catch (error) {
    console.error("Script generation failed:", error);
    return "Error generating script. Please check API configuration.";
  }
};

export const getSystemInsights = async (logs: string[]) => {
  const prompt = `Analyze these automation logs and provide a short executive summary and recommendations for stability:
  ${logs.join('\n')}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text;
  } catch {
    return "Unable to analyze logs at this moment.";
  }
};
