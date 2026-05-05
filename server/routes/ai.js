import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { ChatGPTService } from '../services/ChatGPTService.js';
import { User } from '../models/User.js';

const router = express.Router();

// Instantiate ChatGPTService with ENV key
let chatGPT = null;
let chatGPTInitError = null;

// Debug: Check if API key is loaded
console.log('🔍 Checking OpenAI API key configuration...');
function initializeService() {
  chatGPTInitError = null;
  const key = process.env.OPENAI_API_KEY; // read fresh from env every time
  if (key) {
    // Check if it's still the placeholder
    if (key === 'your_openai_api_key_here' || key.trim() === '') {
      console.warn('⚠️  OPENAI_API_KEY is set but contains placeholder value.');
      console.warn('⚠️  Please update your .env file with a valid OpenAI API key.');
      console.warn('⚠️  Get your API key from: https://platform.openai.com/api-keys');
      return;
    }
    try {
      chatGPT = new ChatGPTService(key);
      console.log('✅ ChatGPT service initialized successfully');
      console.log(`✅ API key loaded: ${key.substring(0, 7)}...${key.substring(key.length - 4)}`);
    } catch (error) {
      chatGPT = null;
      chatGPTInitError = error?.message || String(error);
      console.error('❌ Failed to initialize ChatGPT service:', chatGPTInitError);
      console.error('❌ Please check your API key and network connectivity');
    }
  } else {
    console.warn('⚠️  OPENAI_API_KEY environment variable not found.');
    console.warn('⚠️  Please create a .env file in the project root with:');
    console.warn('⚠️  OPENAI_API_KEY=your_actual_api_key_here');
    console.warn('⚠️  Get your API key from: https://platform.openai.com/api-keys');
  }
}

// Attempt initialization on startup, but we will also lazy-init on first use
initializeService();

// Chat with Ilm AI
router.post('/chat', authenticateToken, async (req, res) => {
  try {
    if (!chatGPT) {
      initializeService();
    }
    const { message, subject, context } = req.body;

    // Get user's learning rate from DB (you might already have it on req.user)
    const user = req.user;
    const userDoc = await User.findById(user.id).select('learningRate');
    const learningRate = userDoc?.learningRate || 80;

    // Example placeholder for chat history (replace with real data if needed)
    const chatHistory = [];

    let response;
    if (chatGPT) {
      response = await chatGPT.generateResponse({ message, subject, learningRate, chatHistory, context });
    } else {
      return res.status(503).json({ 
        error: 'AI service is not configured. Please set OPENAI_API_KEY environment variable.',
        initError: chatGPTInitError || 'Service not initialized'
      });
    }

    res.json({
      response,
      learningRate,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('AI Chat error:', error);
    const message = error?.message || 'Failed to process AI request';
    const details = error?.response?.data || undefined;
    res.status(500).json({ error: message, details });
  }
});

// Generate content for teachers
router.post('/generate-content', authenticateToken, async (req, res) => {
  try {
    if (!chatGPT) {
      initializeService();
    }
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Only teachers can generate content' });
    }

    const { topic, difficulty, contentType, targetAudience } = req.body;

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    let content;
    if (chatGPT) {
      content = await chatGPT.generateContent({ topic, difficulty, contentType, targetAudience });
    } else {
      return res.status(503).json({ 
        error: 'AI service is not configured. Please set OPENAI_API_KEY environment variable.',
        initError: chatGPTInitError || 'Service not initialized'
      });
    }

    res.json({
      content,
      generatedAt: new Date()
    });
  } catch (error) {
    console.error('Content generation error:', error);
    const message = error?.message || 'Failed to generate content';
    const details = error?.response?.data || undefined;
    res.status(500).json({ error: message, details });
  }
});

// Analyze student performance
router.post('/analyze-performance', authenticateToken, async (req, res) => {
  try {
    if (!chatGPT) {
      initializeService();
    }
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Only teachers can analyze performance' });
    }

    const { studentData, subject } = req.body;

    let analysis;
    if (chatGPT) {
      analysis = await chatGPT.analyzePerformance({ studentData, subject });
    } else {
      return res.status(503).json({ 
        error: 'AI service is not configured. Please set OPENAI_API_KEY environment variable.',
        initError: chatGPTInitError || 'Service not initialized'
      });
    }

    res.json({
      analysis,
      analyzedAt: new Date()
    });
  } catch (error) {
    console.error('Performance analysis error:', error);
    const message = error?.message || 'Failed to analyze performance';
    const details = error?.response?.data || undefined;
    res.status(500).json({ error: message, details });
  }
});

// Diagnostics: verify AI configuration without exposing the API key
router.get('/status', (req, res) => {
  try {
    if (!chatGPT) {
      initializeService();
    }
    const configured = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here');
    const preview = process.env.OPENAI_API_KEY
      ? `${process.env.OPENAI_API_KEY.substring(0, 7)}...${process.env.OPENAI_API_KEY.substring(process.env.OPENAI_API_KEY.length - 4)}`
      : null;
    res.json({
      configured,
      hasKey: Boolean(process.env.OPENAI_API_KEY),
      keyPreview: configured ? preview : null,
      service: chatGPT ? 'chatgpt' : 'uninitialized',
      initError: chatGPT ? null : (chatGPTInitError || null)
    });
  } catch (err) {
    res.status(500).json({ error: 'Status check failed', message: err?.message });
  }
});

export default router;
