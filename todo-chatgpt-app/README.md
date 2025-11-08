# Todo ChatGPT App

A complete todo management application built for ChatGPT integration using the Model Context Protocol (MCP) and React.

## Features

- ✅ **Todo Management**: Create, read, update, and delete todos
- ✅ **Multiple Lists**: Organize todos into different lists
- ✅ **Due Dates**: Set and track due dates for todos
- ✅ **Real-time Updates**: Live synchronization across sessions
- ✅ **Responsive Design**: Works on desktop and mobile devices
- ✅ **ChatGPT Integration**: Full MCP server implementation
- ✅ **Modern UI**: Clean, intuitive interface with animations

## Architecture

This application consists of three main components:

1. **MCP Server** (`server.js`): Node.js server implementing the Model Context Protocol
2. **React Widget** (`src/index.jsx`): Frontend todo management interface
3. **Styling** (`src/todo-widget.css`): Comprehensive CSS for the widget

## Deployment Guide for cPanel Shared Hosting

### Prerequisites

- Shared hosting account with Node.js support
- cPanel access
- Node.js 18.0.0 or higher enabled on your hosting

### Step 1: Prepare Files Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build the application:**
   ```bash
   npm run build
   ```

3. **Verify build output:**
   - Check that `assets/` folder contains: `todo.html`, `todo.js`, `todo.css`
   - Verify `server.js` exists in root directory

### Step 2: Upload to cPanel

1. **Login to cPanel** and open **File Manager**

2. **Navigate to your domain's root directory** (usually `public_html` or `www`)

3. **Upload the following files:**
   - `server.js` (main server file)
   - `package.json` (dependencies)
   - `assets/` folder (contains built widget files)
   - `node_modules/` folder (if your hosting doesn't auto-install)

### Step 3: Configure Node.js App in cPanel

1. **Open "Node.js" section** in cPanel

2. **Create a new application:**
   - **Application Root**: `/public_html` (or your domain root)
   - **Application URL**: `/` (or subdomain if preferred)
   - **Application Startup File**: `server.js`
   - **Node.js Version**: 18.0.0 or higher

3. **Install dependencies:**
   - Click "Install Dependencies" or run `npm install` via SSH if available

4. **Start the application:**
   - Click "Start" button
   - Note the port number assigned (usually 3000-8000)

### Step 4: Configure Domain/DNS

1. **If using subdomain:**
   - Create subdomain in cPanel (e.g., `todo.yourdomain.com`)
   - Point it to your Node.js application

2. **If using main domain:**
   - Your app will be available at `yourdomain.com:PORT`
   - Consider setting up reverse proxy in cPanel if supported

### Step 5: Test Your Deployment

1. **Test the widget directly:**
   - Visit `yourdomain.com/assets/todo.html`
   - Should show the todo interface

2. **Test the MCP server:**
   - Visit `yourdomain.com:PORT/mcp`
   - Should return MCP server response

3. **Test ChatGPT integration:**
   - Add your server to ChatGPT MCP configuration
   - Test creating todos via ChatGPT

### Step 6: ChatGPT Integration (Optional)

If you want ChatGPT integration, add this to your MCP configuration:

```json
{
  "mcpServers": {
    "todo-app": {
      "command": "node",
      "args": ["server.js"],
      "cwd": "/path/to/your/app"
    }
  }
}
```

Or use the HTTP endpoint:
```json
{
  "mcpServers": {
    "todo-app": {
      "url": "https://yourdomain.com:PORT/mcp"
    }
  }
}
```

## Troubleshooting

### Common cPanel Issues

1. **Node.js app won't start:**
   - Check Node.js version (must be 18.0.0+)
   - Verify `server.js` is in the correct directory
   - Check cPanel error logs
   - Ensure port is available

2. **Widget not loading:**
   - Verify `assets/` folder uploaded correctly
   - Check file permissions (should be 644 for files, 755 for folders)
   - Test direct access to `yourdomain.com/assets/todo.html`

3. **MCP server not responding:**
   - Check if Node.js app is running
   - Verify port number in cPanel
   - Test `yourdomain.com:PORT/mcp` endpoint
   - Check firewall settings

4. **Dependencies not installing:**
   - Try manual install via SSH: `npm install`
   - Check Node.js version compatibility
   - Verify `package.json` uploaded correctly

### File Structure After Upload

Your cPanel directory should look like:
```
public_html/
├── server.js
├── package.json
├── assets/
│   ├── todo.html
│   ├── todo.js
│   └── todo.css
└── node_modules/ (if not auto-installed)
```

### Environment Variables

Set these in cPanel Node.js settings if needed:
- `PORT=8000` (or your assigned port)
- `NODE_ENV=production`

## Usage Options

### Option 1: Standalone Widget
- Users can access `yourdomain.com/assets/todo.html` directly
- No server required for basic functionality
- Todos stored in browser localStorage

### Option 2: ChatGPT Integration
- Requires MCP server running
- Users can manage todos via ChatGPT chat
- Server provides persistent storage

### Option 3: Embedded Widget
- Include widget in existing website
- Use iframe or direct integration
- Customize styling as needed

## Support

For deployment issues:
1. Check cPanel error logs
2. Verify file permissions
3. Test Node.js app startup
4. Contact hosting support if needed

## License

MIT License - see LICENSE file for details
