import OpenAI from 'openai';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';

export class ChatGPTService {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error('OpenAI API key is required');
    }
    this.client = new OpenAI({
      apiKey: apiKey
    });
    this.md = new MarkdownIt({
      html: true,
      linkify: true,
      typographer: true,
      breaks: true,
      highlight: function (str, lang) {
        if (lang && hljs.getLanguage(lang)) {
          try {
            return `<pre class="hljs"><code class="${lang}">${hljs.highlight(str, { language: lang }).value}</code></pre>`;
          } catch (__) {}
        }
        return `<pre class="hljs"><code>${str}</code></pre>`;
      }
    });
    
    // Additional plugins and configurations for better formatting
    this.md.renderer.rules.paragraph_open = () => '<p class="mb-4">';
    this.md.renderer.rules.heading_open = (tokens, idx) => {
      const level = tokens[idx].tag;
      return `<${level} class="text-xl font-bold mb-4 text-purple-600 dark:text-purple-400">`;
    };
    this.md.renderer.rules.list_item_open = () => '<li class="mb-2">';
  }

  formatResponse(text, status) {
    // Pre-process text to ensure proper markdown formatting
    let processedText = text
      // Ensure proper spacing around headings
      .replace(/(?<!#)(#{1,6})\s/g, '\n\n$1 ')
      // Ensure proper spacing around lists
      .replace(/(?<!\n)\n([*-])/g, '\n\n$1')
      // Add spacing between paragraphs
      .replace(/\n(?!\n)/g, '\n\n')
      // Format code blocks properly
      .replace(/```(\w+)?\n/g, '\n```$1\n');

    const formattedText = this.md.render(processedText);
    
    return {
      content: `<div class="gemini-content">${formattedText}</div>`,
      status: status,
      timestamp: new Date().toISOString(),
      metadata: {
        format: 'markdown',
        wordCount: text.split(/\s+/).length,
        charCount: text.length,
        sections: (text.match(/#{1,6}\s[^\n]+/g) || []).length
      }
    };
  }

  buildPrompt(message, subject, learningRate, chatHistory, context) {
    return `
      You are Ilm, an AI tutor specialized in personalized learning.

      Student Context:
      - Subject: ${subject}
      - Learning Rate: ${learningRate}% (1-100 scale)
      - Chat History Summary: ${chatHistory.join('; ')}
      - Additional Context: ${context || 'None'}

      Learning Rate Guidelines:
      - If learning rate > 80: Provide concise, challenging content
      - If learning rate 60-80: Provide balanced explanations with examples
      - If learning rate < 60: Provide detailed, step-by-step explanations

      Student Question: ${message}

      Provide a helpful, personalized response that matches the student's learning level.
    `;
  }

  async generateResponse({ message, subject, learningRate, chatHistory, context }) {
    try {
      const prompt = this.buildPrompt(message, subject, learningRate, chatHistory, context);
      
      const completion = await this.client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are Ilm, an AI tutor specialized in personalized learning. Provide clear, educational, and helpful responses."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      });

      const rawText = completion.choices[0].message.content;
      
      return this.formatResponse(rawText, 'success');
    } catch (error) {
      console.error('ChatGPT API error:', error);
      throw new Error('Failed to generate AI response: ' + (error.message || 'Unknown error'));
    }
  }

  async generateContent({ topic, difficulty, contentType, targetAudience }) {
    try {
      const prompt = `
You are Ilm, an expert educator. Create ${contentType} content on "${topic}".

Constraints and style guidelines:
- Audience: ${targetAudience}
- Difficulty: ${difficulty}
- Structure the output with clear markdown headings (H1-H3)
- Start with a concise learning objectives section
- Provide a short prerequisite checklist (if any)
- Explain concepts with concrete examples and analogies
- Include at least one worked example with steps
- Add a short practice section (3-5 questions) with answers hidden below a spoiler hint label
- Conclude with a summary and 3-5 key takeaways
- Keep total length around 700-900 words

Formatting rules:
- Use bullet lists for steps and key points
- Use tables when comparing items (if applicable)
- Use inline math or code formatting where relevant
- Avoid overly verbose prose; prioritize clarity and pedagogy

IMPORTANT: Generate comprehensive, detailed, and educational content about "${topic}". Do not use placeholder text or generic responses. Provide actual information, examples, explanations, and practice questions relevant to the topic.
`;

      const completion = await this.client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are Ilm, an expert educator. Create comprehensive, detailed educational content. Always provide real information, examples, and explanations - never use placeholder text."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2500
      });

      const rawText = completion.choices[0].message.content;

      return this.formatResponse(rawText, 'success');
    } catch (error) {
      console.error('ChatGPT API error:', error);
      throw new Error('Failed to generate AI content: ' + (error.message || 'Unknown error'));
    }
  }

  async analyzePerformance({ studentData, subject }) {
    try {
      const prompt = `
        You are Ilm, an AI performance analyst. Analyze the following student data and provide detailed insights:

        Subject: ${subject}
        Student Data: ${JSON.stringify(studentData)}

        Please provide a comprehensive analysis including:
        1. Overall Performance Assessment
        2. Strengths Identified
        3. Areas for Improvement
        4. Specific Recommendations
        5. Study Strategies

        Format your response using markdown with proper headings, bullet points, and emphasis where appropriate.
      `;
      
      const completion = await this.client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are Ilm, an AI performance analyst. Provide detailed, actionable insights."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      });

      const rawText = completion.choices[0].message.content;

      return this.formatResponse(rawText, 'analysis_complete');
    } catch (error) {
      console.error('ChatGPT API error:', error);
      throw new Error('Failed to analyze student performance: ' + (error.message || 'Unknown error'));
    }
  }
}




