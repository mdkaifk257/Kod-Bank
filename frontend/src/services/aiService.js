import { HfInference } from '@huggingface/inference';

// Hugging Face API token - stored in frontend/.env as VITE_HF_TOKEN
const HF_TOKEN = import.meta.env.VITE_HF_TOKEN;
const hf = new HfInference(HF_TOKEN);


// Using Mistral-7B as the AI model (same as the DeepSeek AI project)
const DEFAULT_MODEL = 'mistralai/Mistral-7B-Instruct-v0.2';

const SYSTEM_PROMPT = `You are a helpful and knowledgeable AI assistant integrated into KodBank, a digital banking application. 
Your role is to help users with banking questions, financial planning advice, transaction queries, and general questions. 
Keep responses concise, friendly, and relevant to banking and finance when appropriate. 
You can also assist with general questions outside of banking.`;

export const sendMessageToAI = async (messages) => {
    try {
        // Format messages for the model
        const formattedMessages = [
            { role: 'system', content: SYSTEM_PROMPT },
            ...messages.map((msg) => ({
                role: msg.role,
                content: msg.content,
            })),
        ];

        const response = await hf.chatCompletion({
            model: DEFAULT_MODEL,
            messages: formattedMessages,
            max_tokens: 800,
            temperature: 0.7,
        });

        return response.choices[0].message.content || "I'm sorry, I couldn't generate a response. Please try again.";
    } catch (error) {
        console.error('AI Service Error:', error);
        throw new Error('Failed to connect to AI. Please try again later.');
    }
};
