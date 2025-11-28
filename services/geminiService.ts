
import { GoogleGenAI } from "@google/genai";
import { Order, Product } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.warn("Gemini API key not found. AI features will be disabled.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

export const analyzeSalesData = async (orders: Order[], products: Product[]): Promise<string> => {
    if (!API_KEY) {
        return "AI features are disabled because the API key is not configured.";
    }
    
    try {
        const simplifiedOrders = orders.map(o => ({
            date: o.order_date,
            total: o.total_amount,
            items: o.items.map(i => ({
                productName: products.find(p => p.id === i.product_id)?.name || 'Unknown Product',
                quantity: i.quantity,
                price: i.price,
            })),
        }));

        const prompt = `
            Analyze the following JSON sales data for GFC Cash & Carry. Provide a concise summary of key business insights.
            Focus on:
            1.  Overall sales performance (total revenue, number of orders).
            2.  Top-selling products by quantity and revenue.
            3.  Any noticeable trends or patterns.
            Present the analysis in clean, readable markdown format.

            Sales Data:
            ${JSON.stringify(simplifiedOrders, null, 2)}
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("Error analyzing sales data with Gemini:", error);
        return "An error occurred while analyzing the sales data. Please check the console for details.";
    }
};

export const generateProductDescription = async (productName: string, category: string): Promise<string> => {
     if (!API_KEY) {
        return "AI features are disabled because the API key is not configured.";
    }
    
    try {
        const prompt = `
            Generate a short, appealing, one-sentence product description for an e-commerce store.
            The product is "${productName}" in the "${category}" category.
            The tone should be fresh and enticing for a grocery shopper.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        
        return response.text.trim();
    } catch (error) {
        console.error("Error generating product description with Gemini:", error);
        return "Failed to generate AI description.";
    }
};
