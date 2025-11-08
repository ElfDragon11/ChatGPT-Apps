const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { SSEServerTransport } = require("@modelcontextprotocol/sdk/server/sse.js");
const { 
  CallToolRequestSchema, 
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema
} = require("@modelcontextprotocol/sdk/types.js");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { createServer } = require("node:http");


// Create an MCP server
const server = new Server(
  {
    name: "todo-fullscreen-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {}
    }
  }
);

console.error("MCP: Todo fullscreen server initialized");

// In-memory storage for todos
let todos = [];
let lists = [];

// Load locally built assets
const TODO_JS = readFileSync(join(__dirname, "assets/todo.js"), "utf8");
const TODO_CSS = readFileSync(join(__dirname, "assets/todo.css"), "utf8");

// Helper functions
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function formatDate(date) {
  if (!date) return null;
  return new Date(date).toISOString().split('T')[0];
}

// Register the widget resource
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  console.error("MCP: ListResourcesRequestSchema called");
  return {
    resources: [
      {
        uri: "ui://widget/todo-widget.html",
        name: "todo-widget",
        description: "Todo management widget (fullscreen)",
        mimeType: "text/html+skybridge",
        _meta: {
          "openai/widgetDescription": "Renders an interactive todo management interface with create, update, delete, and complete functionality in fullscreen mode.",
          "openai/widgetCSP": {
            connect_domains: [],
            resource_domains: []
          }
        }
      }
    ]
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.uri === "ui://widget/todo-widget.html") {
    return {
      contents: [
        {
          uri: "ui://widget/todo-widget.html",
          mimeType: "text/html+skybridge",
          text: `
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>${TODO_CSS}</style>
</head>
<body>
  <div id="todo-root"></div>
  <script type="module">${TODO_JS}</script>
</body>
</html>
          `.trim()
        }
      ]
    };
  }
  throw new Error(`Resource not found: ${request.uri}`);
});

// Register tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  console.error("MCP: ListToolsRequestSchema called");
  return {
    tools: [
      {
        name: "create-todo",
        description: "Create a new todo item",
        inputSchema: {
          type: "object",
          properties: {
            title: { type: "string", description: "The title of the todo" },
            note: { type: "string", description: "Optional note for the todo" },
            dueDate: { type: "string", description: "Due date in YYYY-MM-DD format" },
            listId: { type: "string", description: "ID of the list to add the todo to" }
          },
          required: ["title"]
        },
        _meta: {
          "openai/outputTemplate": "ui://widget/todo-widget.html",
          "openai/toolInvocation/invoking": "Creating todo...",
          "openai/toolInvocation/invoked": "Todo created successfully"
        }
      },
      {
        name: "update-todo",
        description: "Update an existing todo item",
        inputSchema: {
          type: "object",
          properties: {
            id: { type: "string", description: "ID of the todo to update" },
            title: { type: "string", description: "New title for the todo" },
            note: { type: "string", description: "New note for the todo" },
            isComplete: { type: "boolean", description: "Completion status" },
            dueDate: { type: "string", description: "Due date in YYYY-MM-DD format" }
          },
          required: ["id"]
        },
        _meta: {
          "openai/outputTemplate": "ui://widget/todo-widget.html",
          "openai/toolInvocation/invoking": "Updating todo...",
          "openai/toolInvocation/invoked": "Todo updated successfully"
        }
      },
      {
        name: "delete-todo",
        description: "Delete a todo item",
        inputSchema: {
          type: "object",
          properties: {
            id: { type: "string", description: "ID of the todo to delete" }
          },
          required: ["id"]
        },
        _meta: {
          "openai/outputTemplate": "ui://widget/todo-widget.html",
          "openai/toolInvocation/invoking": "Deleting todo...",
          "openai/toolInvocation/invoked": "Todo deleted successfully"
        }
      },
      {
        name: "get-todos",
        description: "Get all todos",
        inputSchema: {
          type: "object",
          properties: {}
        },
        _meta: {
          "openai/outputTemplate": "ui://widget/todo-widget.html",
          "openai/toolInvocation/invoking": "Loading todos...",
          "openai/toolInvocation/invoked": "Todos loaded"
        }
      }
    ]
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  console.error("MCP: CallToolRequestSchema called with tool:", request.params.name);
  const { name, arguments: args } = request.params;

  switch (name) {
    case "create-todo": {
      const { title, note = "", dueDate, listId } = args;
      const newTodo = {
        id: generateId(),
        title,
        note,
        dueDate: formatDate(dueDate),
        listId: listId || null,
        isComplete: false,
        createdAt: new Date().toISOString()
      };

      todos.push(newTodo);

      return {
        content: [{ type: "text", text: `Created todo: "${title}"` }],
        structuredContent: {
          todos: todos.slice(-10),
          lists: lists
        }
      };
    }

    case "update-todo": {
      const { id, title, note, isComplete, dueDate } = args;
      const todoIndex = todos.findIndex(todo => todo.id === id);
      if (todoIndex === -1) {
        throw new Error(`Todo with ID ${id} not found`);
      }

      const updates = {};
      if (title !== undefined) updates.title = title;
      if (note !== undefined) updates.note = note;
      if (isComplete !== undefined) updates.isComplete = isComplete;
      if (dueDate !== undefined) updates.dueDate = formatDate(dueDate);

      todos[todoIndex] = { ...todos[todoIndex], ...updates };

      return {
        content: [{ type: "text", text: `Updated todo: "${todos[todoIndex].title}"` }],
        structuredContent: {
          todos: todos.slice(-10),
          lists: lists
        }
      };
    }

    case "delete-todo": {
      const { id } = args;
      const todoIndex = todos.findIndex(todo => todo.id === id);
      if (todoIndex === -1) {
        throw new Error(`Todo with ID ${id} not found`);
      }

      const deletedTodo = todos[todoIndex];
      todos.splice(todoIndex, 1);

      return {
        content: [{ type: "text", text: `Deleted todo: "${deletedTodo.title}"` }],
        structuredContent: {
          todos: todos.slice(-10),
          lists: lists
        }
      };
    }

    case "get-todos": {
      return {
        content: [{ type: "text", text: `Found ${todos.length} todos` }],
        structuredContent: {
          todos: todos.slice(-10),
          lists: lists
        }
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

// Start the server
const port = process.env.PORT || 8000;

// Create HTTP server
const httpServer = createServer();

// Handle HTTP requests
httpServer.on('request', (req, res) => {
  console.error("MCP: HTTP request received:", req.method, req.url);
  
  // Handle CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    console.error("MCP: Handling OPTIONS request");
    res.writeHead(200);
    res.end();
    return;
  }

  // Handle MCP JSON-RPC requests
  if (req.method === 'POST' && req.url === '/mcp') {
    console.error("MCP: Handling POST /mcp request");
    
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', () => {
      try {
        console.error("MCP: Request body:", body);
        const request = JSON.parse(body);
        console.error("MCP: Parsed request:", JSON.stringify(request, null, 2));
        
        const { method, params, id } = request;
        console.error("MCP: JSON-RPC method=", method, "id=", id);
        
        if (method === 'initialize') {
          console.error("MCP: Handling initialize");
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: '2024-11-05',
              capabilities: {
                tools: {},
                resources: {}
              },
              serverInfo: {
                name: 'todo-fullscreen-server',
                version: '1.0.0'
              }
            }
          }));
        } else if (method === 'notifications/initialized') {
          console.error("MCP: Handling notifications/initialized");
          res.writeHead(200);
          res.end();
        } else if (method === 'tools/list') {
          console.error("MCP: Handling tools/list");
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            jsonrpc: '2.0',
            id,
            result: {
              tools: [
                {
                  name: "create-todo",
                  description: "Create a new todo item or multiple todo items at once. Pass a single title or an array of titles.",
                  inputSchema: {
                    type: "object",
                    properties: {
                      title: { type: "string", description: "The title of the todo (use this for single todo)" },
                      titles: { type: "array", items: { type: "string" }, description: "Array of todo titles (use this for multiple todos at once)" },
                      note: { type: "string", description: "Optional note for the todo" },
                      dueDate: { type: "string", description: "Due date in YYYY-MM-DD format" },
                      listId: { type: "string", description: "ID of the list to add the todo to" }
                    }
                  },
                  _meta: {
                    "openai/outputTemplate": "ui://widget/todo-widget.html",
                    "openai/toolInvocation/invoking": "Creating todo...",
                    "openai/toolInvocation/invoked": "Todo created successfully",
                    "openai/widgetAccessible": true
                  }
                },
                {
                  name: "update-todo",
                  description: "Update an existing todo item",
                  inputSchema: {
                    type: "object",
                    properties: {
                      id: { type: "string", description: "ID of the todo to update" },
                      title: { type: "string", description: "New title for the todo" },
                      note: { type: "string", description: "New note for the todo" },
                      isComplete: { type: "boolean", description: "Completion status" },
                      dueDate: { type: "string", description: "Due date in YYYY-MM-DD format" }
                    },
                    required: ["id"]
                  },
                  _meta: {
                    "openai/outputTemplate": "ui://widget/todo-widget.html",
                    "openai/toolInvocation/invoking": "Updating todo...",
                    "openai/toolInvocation/invoked": "Todo updated successfully"
                  }
                },
                {
                  name: "delete-todo",
                  description: "Delete a todo item",
                  inputSchema: {
                    type: "object",
                    properties: {
                      id: { type: "string", description: "ID of the todo to delete" }
                    },
                    required: ["id"]
                  },
                  _meta: {
                    "openai/outputTemplate": "ui://widget/todo-widget.html",
                    "openai/toolInvocation/invoking": "Deleting todo...",
                    "openai/toolInvocation/invoked": "Todo deleted successfully"
                  }
                },
                {
                  name: "get-todos",
                  description: "Get all todos",
                  inputSchema: {
                    type: "object",
                    properties: {}
                  },
                  _meta: {
                    "openai/outputTemplate": "ui://widget/todo-widget.html",
                    "openai/toolInvocation/invoking": "Loading todos...",
                    "openai/toolInvocation/invoked": "Todos loaded"
                  }
                }
              ]
            }
          }));
        } else if (method === 'resources/list') {
          console.error("MCP: Handling resources/list");
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            jsonrpc: '2.0',
            id,
            result: {
              resources: [
                {
                  uri: "ui://widget/todo-widget.html",
                  name: "todo-widget",
                  description: "Todo management widget (fullscreen)",
                  mimeType: "text/html+skybridge",
                  _meta: {
                    "openai/widgetDescription": "Renders an interactive todo management interface with create, update, delete, and complete functionality in fullscreen mode.",
                    "openai/widgetCSP": {
                      connect_domains: [],
                      resource_domains: []
                    }
                  }
                }
              ]
            }
          }));
        } else if (method === 'resources/read') {
          console.error("MCP: Handling resources/read");
          const { uri } = params || {};
          if (uri !== 'ui://widget/todo-widget.html') {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              jsonrpc: '2.0',
              id,
              error: { code: -32601, message: `Resource not found: ${uri}` }
            }));
            return;
          }
          const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>${TODO_CSS}</style>
  <meta http-equiv="Content-Security-Policy" content="script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'">
</head>
<body>
  <div id="todo-root"></div>
  <script type="module">${TODO_JS}</script>
</body>
</html>`;
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            jsonrpc: '2.0',
            id,
            result: {
              contents: [
                {
                  uri: 'ui://widget/todo-widget.html',
                  mimeType: 'text/html+skybridge',
                  text: html
                }
              ]
            }
          }));
        } else if (method === 'tools/call') {
          console.error("MCP: Handling tools/call");
          const { name, arguments: args } = params;
          
          // Handle tool calls with proper todo functionality
          let result;
          
          switch (name) {
            case "create-todo": {
              const { title, titles, note = "", dueDate, listId } = args;
              
              // Handle both single and batch creation
              const todoTitles = titles || (title ? [title] : []);
              
              const newTodos = todoTitles.map(titleText => ({
                id: Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
                title: titleText,
                note,
                dueDate: dueDate || null,
                listId: listId || null,
                isComplete: false,
                createdAt: new Date().toISOString()
              }));
              
              // Store todos (in real app, this would be persistent)
              todos.push(...newTodos);
              
              const createdCount = newTodos.length;
              const createdText = createdCount === 1 
                ? `Created todo: "${newTodos[0].title}"`
                : `Created ${createdCount} todos`;
              
              result = {
                content: [{
                  type: 'text',
                  text: createdText
                }],
                structuredContent: {
                  todos: todos.slice(-10),
                  lists: []
                },
                _meta: {
                  "openai/outputTemplate": "ui://widget/todo-widget.html"
                }
              };
              break;
            }
            
            case "get-todos": {
              result = {
                content: [{
                  type: 'text',
                  text: `Found ${todos.length} todos`
                }],
                structuredContent: {
                  todos: todos.slice(-10),
                  lists: []
                },
                _meta: {
                  "openai/outputTemplate": "ui://widget/todo-widget.html"
                }
              };
              break;
            }
            
            case "update-todo": {
              const { id, title, note, isComplete, dueDate } = args;
              const todoIndex = todos.findIndex(todo => todo.id === id);
              if (todoIndex === -1) {
                result = {
                  content: [{
                    type: 'text',
                    text: `Todo with ID ${id} not found`
                  }],
                  isError: true
                };
              } else {
                const updates = {};
                if (title !== undefined) updates.title = title;
                if (note !== undefined) updates.note = note;
                if (isComplete !== undefined) updates.isComplete = isComplete;
                if (dueDate !== undefined) updates.dueDate = dueDate;
                
                todos[todoIndex] = { ...todos[todoIndex], ...updates };
                
                result = {
                  content: [{
                    type: 'text',
                    text: `Updated todo: "${todos[todoIndex].title}"`
                  }],
                  structuredContent: {
                    todos: todos.slice(-10),
                    lists: []
                  },
                  _meta: {
                    "openai/outputTemplate": "ui://widget/todo-widget.html"
                  }
                };
              }
              break;
            }
            
            case "delete-todo": {
              const { id } = args;
              const todoIndex = todos.findIndex(todo => todo.id === id);
              if (todoIndex === -1) {
                result = {
                  content: [{
                    type: 'text',
                    text: `Todo with ID ${id} not found`
                  }],
                  isError: true
                };
              } else {
                const deletedTodo = todos[todoIndex];
                todos.splice(todoIndex, 1);
                
                result = {
                  content: [{
                    type: 'text',
                    text: `Deleted todo: "${deletedTodo.title}"`
                  }],
                  structuredContent: {
                    todos: todos.slice(-10),
                    lists: []
                  },
                  _meta: {
                    "openai/outputTemplate": "ui://widget/todo-widget.html"
                  }
                };
              }
              break;
            }
            
            default:
              result = {
                content: [{
                  type: 'text',
                  text: `Unknown tool: ${name}`
                }],
                isError: true
              };
          }
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            jsonrpc: '2.0',
            id,
            result
          }));
        } else {
          console.error("MCP: Unknown method:", method);
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            jsonrpc: '2.0',
            id,
            error: { code: -32601, message: 'Method not found' }
          }));
        }
      } catch (error) {
        console.error("MCP: Error handling request:", error);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32603, message: 'Internal error' }
        }));
      }
    });
  } else {
    // Handle other requests
    res.writeHead(404);
    res.end('Not found');
  }
});

// Start the HTTP server
httpServer.listen(port, () => {
  console.log(`Todo Fullscreen MCP Server running on port ${port}`);
  console.log(`SSE endpoint: http://localhost:${port}/mcp`);
});


