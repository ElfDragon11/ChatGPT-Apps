import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import { QuizGenerator } from './quiz-generator.js';
import { QuizStorage } from './quiz-storage.js';
const app = express();
app.use(cors());
// Simple JSON parser
app.use(express.json({ limit: '10mb' }));
// Initialize storage and generator
const storage = new QuizStorage();
const generator = new QuizGenerator();
// Serve the quiz UI component
app.get('/quiz.html', (req, res) => {
    res.sendFile('quiz.html', { root: './ui' });
});
// Serve the quiz component as a resource for MCP
app.get('/ui/widget/quiz.html', (req, res) => {
    console.error('MCP: Resource endpoint called - /ui/widget/quiz.html');
    console.error('MCP: Request headers:', JSON.stringify(req.headers, null, 2));
    console.error('MCP: User-Agent:', req.headers['user-agent']);
    res.setHeader('Content-Type', 'text/html+skybridge');
    res.setHeader('Content-Security-Policy', "script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';");
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    console.error('MCP: Response headers set:', {
        'Content-Type': 'text/html+skybridge',
        'CSP': "script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';",
        'CORS': '*'
    });
    res.sendFile('quiz.html', { root: './ui' }, (err) => {
        if (err) {
            console.error('MCP: Error sending quiz.html file:', err);
        }
        else {
            console.error('MCP: Successfully sent quiz.html file');
        }
    });
});
// Root route - serve a simple message
app.get('/', (req, res) => {
    res.send('Quiz Me MCP Server is running. Use ChatGPT to start a quiz.');
});
// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'quiz-me-mcp',
        version: '1.0.0',
        timestamp: new Date().toISOString()
    });
});
// MCP HTTP endpoints for ChatGPT integration
app.post('/mcp', async (req, res) => {
    try {
        // Add CORS headers for ChatGPT
        res.header('Access-Control-Allow-Origin', '*');
        res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.header('Access-Control-Allow-Credentials', 'true');
        res.header('Cache-Control', 'no-cache');
        res.header('Connection', 'keep-alive');
        if (req.method === 'OPTIONS') {
            return res.status(200).end();
        }
        // Debug: Log the request data to stderr
        console.error('=== MCP Request Debug ===');
        console.error('Content-Type:', req.get('Content-Type'));
        console.error('Raw body type:', typeof req.body);
        console.error('Raw body:', req.body);
        console.error('Body stringified:', JSON.stringify(req.body, null, 2));
        console.error('========================');
        if (!req.body) {
            console.error('ERROR: No request body received');
            return res.status(400).json({
                jsonrpc: '2.0',
                id: null,
                error: { code: -32600, message: 'Invalid Request - No body' }
            });
        }
        if (!req.body.method) {
            console.error('ERROR: Invalid request body - missing method');
            return res.status(400).json({
                jsonrpc: '2.0',
                id: null,
                error: { code: -32600, message: 'Invalid Request - Missing method' }
            });
        }
        const { method, params, id } = req.body;
        if (method === 'initialize') {
            console.error('MCP: Handling initialize');
            res.json({
                jsonrpc: '2.0',
                id,
                result: {
                    protocolVersion: '2024-11-05',
                    capabilities: {
                        tools: {}
                    },
                    serverInfo: {
                        name: 'quiz-me',
                        version: '1.0.0'
                    }
                }
            });
        }
        else if (method === 'notifications/initialized') {
            console.error('MCP: Handling notifications/initialized (no response needed)');
            // Notifications don't need a response
            res.status(200).end();
        }
        else if (method === 'tools/list') {
            console.error('MCP: Handling tools/list');
            res.json({
                jsonrpc: '2.0',
                id,
                result: {
                    tools: [
                        {
                            name: 'display_quiz',
                            description: 'Display an interactive quiz component on a topic. You MUST generate the questions yourself and provide them in the questions parameter as an array of question objects with stem_markdown, choices, correct_index, explanation_markdown, tags, and difficulty.',
                            inputSchema: {
                                type: 'object',
                                properties: {
                                    topic: { type: 'string', description: 'Optional subject or topic for the quiz (for context only)' },
                                    questions: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            properties: {
                                                stem_markdown: { type: 'string', description: 'The question text in markdown format' },
                                                choices: { type: 'array', items: { type: 'string' }, minItems: 4, maxItems: 4, description: 'Array of exactly 4 answer choices' },
                                                correct_index: { type: 'integer', minimum: 0, maximum: 3, description: 'Index of the correct answer (0-3)' },
                                                explanation_markdown: { type: 'string', description: 'Explanation of the correct answer in markdown format' },
                                                tags: { type: 'array', items: { type: 'string' }, description: 'Tags for categorizing the question' },
                                                difficulty: { type: 'string', description: 'Difficulty level of this specific question' }
                                            },
                                            required: ['stem_markdown', 'choices', 'correct_index', 'explanation_markdown', 'tags', 'difficulty']
                                        },
                                        description: 'Array of question objects. Each question must have stem_markdown, choices (4 strings), correct_index (0-3), explanation_markdown, tags, and difficulty.'
                                    }
                                },
                                required: ['questions']
                            }
                        }
                    ]
                }
            });
        }
        else if (method === 'tools/call') {
            console.error('MCP: Handling tools/call');
            const { name, arguments: args } = params;
            if (name === 'display_quiz' || name === 'generate_quiz') {
                console.error('MCP: Tool called:', name);
                console.error('MCP: Args received:', JSON.stringify(args, null, 2));
                const { topic, questions } = args;
                try {
                    // Check if questions were provided
                    if (!questions || questions.length === 0) {
                        console.error('MCP: No questions provided, returning guidance');
                        res.json({
                            jsonrpc: '2.0',
                            id,
                            result: {
                                content: [{
                                        type: 'text',
                                        text: `To display a quiz, please provide the questions in the 'questions' parameter. Each question should be an object with: stem_markdown, choices (array of 4 strings), correct_index (0-3), explanation_markdown, tags, and difficulty. Please call the display_quiz tool again with properly formatted questions.`
                                    }]
                            }
                        });
                        return;
                    }
                    const quizId = uuidv4();
                    const items = await generator.generateQuiz({
                        topic: topic || 'Quiz',
                        subtopics: [],
                        difficulty: 'medium',
                        numQuestions: questions.length,
                        questions: questions
                    });
                    // Store quiz in memory
                    storage.storeQuiz(quizId, {
                        id: quizId,
                        topic: topic || 'Quiz',
                        subtopics: [],
                        difficulty: 'medium',
                        items,
                        createdAt: new Date().toISOString(),
                        results: []
                    });
                    console.error('MCP: Quiz generated successfully with', items.length, 'questions');
                    // Read the component HTML file
                    const fs = await import('fs');
                    const path = await import('path');
                    const componentPath = path.join(process.cwd(), 'ui', 'ui', 'quiz.html');
                    console.error('MCP: Looking for component at:', componentPath);
                    try {
                        // Check if file exists
                        if (!fs.existsSync(componentPath)) {
                            console.error('MCP: Component file not found at:', componentPath);
                            throw new Error(`Component file not found at ${componentPath}`);
                        }
                        const componentHTML = fs.readFileSync(componentPath, 'utf8');
                        console.error('MCP: Successfully read component HTML, length:', componentHTML.length);
                        // Return the UI component for ChatGPT to render
                        const response = {
                            jsonrpc: '2.0',
                            id,
                            result: {
                                content: [{
                                        type: 'text',
                                        text: `🎯 **${topic || 'Quiz'} Quiz Ready!**\n\n${items.length} questions prepared. Starting interactive quiz...`
                                    }],
                                structuredContent: {
                                    quizId,
                                    topic: topic || 'Quiz',
                                    items
                                },
                                _meta: {
                                    "openai/outputTemplate": "https://quizme.calvinblood.com/ui/widget/quiz.html"
                                },
                                isError: false
                            }
                        };
                        console.error('MCP: Sending response with _meta:', JSON.stringify(response.result._meta, null, 2));
                        console.error('MCP: structuredContent keys:', Object.keys(response.result.structuredContent));
                        console.error('MCP: Full response:', JSON.stringify(response, null, 2));
                        res.json(response);
                    }
                    catch (error) {
                        console.error('MCP: Error reading component HTML:', error);
                        res.json({
                            jsonrpc: '2.0',
                            id,
                            result: {
                                content: [{
                                        type: 'text',
                                        text: `🎯 **${topic} Quiz Ready!**\n\nQuiz ID: ${quizId}\nQuestions: ${items.length}\n\n**Start the interactive quiz:**\n\nVisit: https://quizme.calvinblood.com/quiz.html?quiz_id=${quizId}`
                                    }]
                            }
                        });
                    }
                }
                catch (error) {
                    console.error('MCP: Error generating quiz:', error);
                    res.json({
                        jsonrpc: '2.0',
                        id,
                        result: {
                            content: [{
                                    type: 'text',
                                    text: `Error generating quiz: ${error instanceof Error ? error.message : 'Unknown error'}`
                                }]
                        }
                    });
                }
            }
            else {
                res.json({
                    jsonrpc: '2.0',
                    id,
                    result: {
                        content: [{ type: 'text', text: `Unknown tool: ${name}` }]
                    }
                });
            }
        }
        else {
            res.status(400).json({
                jsonrpc: '2.0',
                id,
                error: { code: -32601, message: 'Method not found' }
            });
        }
    }
    catch (error) {
        res.status(500).json({
            jsonrpc: '2.0',
            id: req.body?.id || null,
            error: {
                code: -32603,
                message: error instanceof Error ? error.message : 'Internal error'
            }
        });
    }
});
// MCP Server setup
const server = new Server({
    name: 'quiz-me',
    version: '1.0.0',
});
// Note: Resource registration will be handled by the HTTP endpoint
// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: 'display_quiz',
                description: 'Use this when the user asks to start a quiz on a topic.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        topic: {
                            type: 'string',
                            description: 'Subject or topic for the quiz (e.g., "Python Programming", "World History", "Organic Chemistry")'
                        },
                        questions: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    id: { type: 'string' },
                                    stem_markdown: { type: 'string' },
                                    choices: {
                                        type: 'array',
                                        items: { type: 'string' },
                                        minItems: 4,
                                        maxItems: 4
                                    },
                                    correct_index: { type: 'integer', minimum: 0, maximum: 3 },
                                    explanation_markdown: { type: 'string' },
                                    tags: { type: 'array', items: { type: 'string' } },
                                    difficulty: { type: 'string' }
                                },
                                required: ['stem_markdown', 'choices', 'correct_index', 'explanation_markdown']
                            },
                            description: '5-50 Questions generated by ChatGPT that will be displayed in the quiz.'
                        }
                    },
                    required: ['questions']
                },
                _meta: {
                    "openai/outputTemplate": "ui://widget/quiz.html",
                    "openai/toolInvocation/invoking": "Preparing quiz...",
                    "openai/toolInvocation/invoked": "Quiz ready!"
                }
            },
        ]
    };
});
// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        switch (name) {
            case 'display_quiz': {
                const { topic, subtopics = [], difficulty = 'medium', num_questions = 20, questions } = args;
                const quizId = uuidv4();
                const items = await generator.generateQuiz({
                    topic,
                    subtopics,
                    difficulty: difficulty,
                    numQuestions: num_questions,
                    questions: questions
                });
                // Store quiz in memory
                storage.storeQuiz(quizId, {
                    id: quizId,
                    topic,
                    subtopics,
                    difficulty,
                    items,
                    createdAt: new Date().toISOString(),
                    results: []
                });
                return {
                    content: [
                        {
                            type: 'text',
                            text: `🎯 **${topic || 'Quiz'} Quiz Ready!**\n\n${items.length} questions prepared. Starting interactive quiz...`
                        }
                    ],
                    structuredContent: {
                        quizId,
                        topic: topic || 'Quiz',
                        items
                    }
                };
            }
            default:
                throw new Error(`Unknown tool: ${name}`);
        }
    }
    catch (error) {
        return {
            content: [
                {
                    type: 'text',
                    text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
                }
            ],
            isError: true
        };
    }
});
// Start the server
const transport = new StdioServerTransport();
server.connect(transport);
// Start HTTP server for UI
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Quiz Me server running on port ${PORT}`);
});
