const { GoogleGenerativeAI } = require("@google/generative-ai");

// Load environment variables
require('dotenv').config();

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  
  try {
    // Note: This lists models available to your specific API Key
    const modelResponse = await genAI.getGenerativeModel({ model: "gemini-1.5-flash" }).apiKey; // trick to init
    // Actually, we need to use the listModels endpoint:
    
    // Since the SDK varies, here is the raw fetch method which is fail-safe:
    const apiKey = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      console.error("Error:", data.error.message);
      return;
    }

    console.log("\n✅ AVAILABLE MODELS FOR YOUR KEY:");
    console.log("---------------------------------");
    data.models.forEach(model => {
      // Filter for models that support "generateContent"
      if (model.supportedGenerationMethods.includes("generateContent")) {
        console.log(`Name: ${model.name.replace('models/', '')}`);
      }
    });
    console.log("---------------------------------\n");
    console.log("Copy one of the names above into your config.js");

  } catch (error) {
    console.error("Script failed:", error);
  }
}

listModels();