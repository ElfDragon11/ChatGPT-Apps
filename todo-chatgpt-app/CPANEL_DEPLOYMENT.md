# cPanel Deployment Guide for Todo ChatGPT App

## Complete Deployment Checklist

### ✅ Files Fixed
- `server.js` converted from ES modules to CommonJS
- `package.json` updated (removed `"type": "module"`)
- `__dirname` issue resolved (now uses Node's built-in)
- **Import paths fixed** - Mixed approach: package exports for main modules, direct paths for sub-modules

---

## 📦 What to Upload to cPanel

You need to upload **ALL** of these files/folders:

### Required Files & Folders:
```
todo-chatgpt-app/
├── server.js                    ← Main server file (CommonJS)
├── package.json                 ← Dependencies list
├── package-lock.json            ← Lock file for dependencies
├── assets/                      ← Built widget files
│   ├── todo.html
│   ├── todo.js
│   ├── todo.css
│   └── todo.js.map
└── node_modules/                ← ALL dependencies (IMPORTANT!)
    └── @modelcontextprotocol/
    └── react/
    └── ... (all other packages)
```

---

## 🚀 Step-by-Step Deployment

### Step 1: Build Locally (if not already done)
```bash
cd todo-chatgpt-app
npm install
npm run build
```

### Step 2: Upload to cPanel

**Option A: Upload via cPanel File Manager**
1. Login to cPanel
2. Open **File Manager**
3. Navigate to your target directory (e.g., `/home/calvevav/todo/`)
4. Upload these files/folders:
   - `server.js`
   - `package.json`
   - `package-lock.json`
   - `assets/` (entire folder)
   - `node_modules/` (entire folder) ← **This is critical!**

**Option B: Upload via FTP/SFTP**
1. Connect to your server via FTP client (FileZilla, WinSCP, etc.)
2. Upload the same files as listed above

**Option C: Upload a ZIP and Extract**
1. Create a ZIP of the folder locally
2. Upload the ZIP via File Manager
3. Right-click and "Extract" in cPanel

### Step 3: Verify File Structure on Server

SSH into your server and verify:
```bash
cd /home/calvevav/todo/
ls -la
```

You should see:
```
server.js
package.json
package-lock.json
assets/
node_modules/
```

### Step 4: Test Node.js Version

```bash
node --version
```

Should be **v18.0.0 or higher**. If not, ask your hosting provider to enable a newer version.

### Step 5: Install/Verify Dependencies

If you **didn't upload node_modules**, run:
```bash
cd /home/calvevav/todo/
npm install --production
```

If you **did upload node_modules**, verify the MCP SDK exists:
```bash
ls -la node_modules/@modelcontextprotocol/sdk/
```

### Step 6: Test the Server

```bash
node server.js
```

You should see:
```
Todo MCP Server running on port 8000
SSE endpoint: http://localhost:8000/mcp
```

Press `Ctrl+C` to stop.

### Step 7: Configure Node.js Application in cPanel

1. Go to cPanel → **Setup Node.js App** (or similar)
2. Click **Create Application**
3. Configure:
   - **Node.js version**: 18.0.0 or higher
   - **Application mode**: Production
   - **Application root**: `/home/calvevav/todo` (your actual path)
   - **Application URL**: Choose your domain/subdomain
   - **Application startup file**: `server.js`
   - **Environment variables**:
     - `PORT`: 8000 (or your assigned port)
     - `NODE_ENV`: production

4. Click **Create**

### Step 8: Start the Application

In the Node.js App interface:
1. Click **Start** or **Restart**
2. Check the status - should show "Running"

---

## 🧪 Testing Your Deployment

### Test 1: Check Server is Running
```bash
curl http://localhost:8000/mcp
```

### Test 2: Access the Widget
Open in browser:
```
http://yourdomain.com/assets/todo.html
```

### Test 3: Check MCP Endpoint
```
http://yourdomain.com:8000/mcp
```

---

## 🐛 Troubleshooting

### Error: "Cannot find module '@modelcontextprotocol/sdk'"

**Cause**: Dependencies not installed

**Solution**:
```bash
cd /home/calvevav/todo/
npm install --production
```

Or upload the complete `node_modules/` folder from your local machine.

### Error: "require is not defined in ES module scope"

**Cause**: Server is still being treated as ES module

**Solution**: Verify `package.json` does NOT have `"type": "module"`

### Error: "__dirname has already been declared"

**Cause**: Manual __dirname declaration conflicts with Node's built-in

**Solution**: Already fixed in the updated `server.js`

### Error: "EADDRINUSE: Port already in use"

**Cause**: Another process is using port 8000

**Solution**:
1. Find the process: `lsof -i :8000` or `netstat -tulpn | grep :8000`
2. Kill it: `kill -9 <PID>`
3. Or change the port in environment variables

### Server Starts But Widget Doesn't Load

**Cause**: Assets folder not uploaded or wrong path

**Solution**:
1. Verify `assets/` folder exists: `ls -la assets/`
2. Check file permissions: `chmod 644 assets/*`
3. Verify path in browser matches your upload location

---

## 📝 Important Notes

1. **node_modules is LARGE**: The `node_modules/` folder can be 100MB+. 
   - If upload is slow, use ZIP compression
   - Or install via `npm install` on the server

2. **File Permissions**: Ensure files are readable
   ```bash
   chmod 644 server.js package.json
   chmod 755 assets/
   chmod 644 assets/*
   ```

3. **Port Configuration**: cPanel may assign a different port than 8000. Check your Node.js app settings.

4. **Domain Configuration**: You may need to configure a reverse proxy or use the assigned port in URLs.

---

## 🔄 Redeployment (When You Make Changes)

When you update the code:

1. **Build locally**: `npm run build`
2. **Upload changed files**:
   - If only widget changed: Upload `assets/` folder only
   - If server changed: Upload `server.js`
   - If dependencies changed: Run `npm install` on server or re-upload `node_modules/`
3. **Restart the app** in cPanel Node.js interface

---

## 📞 Support

If you continue to have issues:

1. Check cPanel error logs (usually in `logs/` or via cPanel interface)
2. Check Node.js app logs in cPanel
3. Run `node server.js` directly via SSH to see immediate errors
4. Contact your hosting provider for Node.js support

---

## ✅ Quick Reference: What's Different from Original

| Issue | Original | Fixed |
|-------|----------|-------|
| Module system | ES modules (`import`) | CommonJS (`require`) |
| package.json | Had `"type": "module"` | Removed |
| __dirname | Manual declaration | Uses Node's built-in |
| Dependencies | May not be installed | Upload or `npm install` |

Your server is now ready for cPanel deployment! 🎉

