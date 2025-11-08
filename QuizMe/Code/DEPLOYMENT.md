# Quiz Me - Deployment Guide

## Overview

The Quiz Me app needs to be deployed as an MCP (Model Context Protocol) server that ChatGPT can connect to. Here are the deployment options and requirements.

## Requirements

### 1. **HTTPS Hosting** (Required)
- ChatGPT requires HTTPS for security
- Cannot use localhost or HTTP-only hosting
- Need a domain with SSL certificate

### 2. **Node.js Runtime**
- Node.js 18+ required
- Server runs on any port (default 3000)

### 3. **MCP Server Configuration**
- Must expose the MCP server endpoint
- UI component served at `/quiz.html`

## Deployment Options

### Option 1: Fly.io (Recommended - Free Tier Available)

1. **Install Fly CLI**
   ```bash
   # Windows (PowerShell)
   iwr https://fly.io/install.ps1 -useb | iex
   
   # Or download from: https://fly.io/docs/hands-on/install-flyctl/
   ```

2. **Create Fly App**
   ```bash
   # In your project directory
   fly launch
   # Choose: No Dockerfile (we'll create one)
   # Choose: No database needed
   ```

3. **Create Dockerfile**
   ```dockerfile
   FROM node:18-alpine
   
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci --only=production
   
   COPY dist/ ./dist/
   
   EXPOSE 3000
   CMD ["node", "dist/server.js"]
   ```

4. **Deploy**
   ```bash
   fly deploy
   ```

### Option 2: Render (Free Tier Available)

1. **Connect GitHub Repository**
   - Push your code to GitHub
   - Connect to Render dashboard

2. **Create Web Service**
   - Choose "Web Service"
   - Connect your GitHub repo
   - Build Command: `npm run build`
   - Start Command: `npm start`
   - Environment: Node.js

3. **Environment Variables**
   - `NODE_ENV=production`
   - `PORT=3000`

### Option 3: Railway (Free Tier Available)

1. **Install Railway CLI**
   ```bash
   npm install -g @railway/cli
   railway login
   ```

2. **Deploy**
   ```bash
   railway init
   railway up
   ```

### Option 4: Google Cloud Run

1. **Create Dockerfile** (same as Fly.io)
2. **Build and Deploy**
   ```bash
   gcloud builds submit --tag gcr.io/PROJECT-ID/quiz-me
   gcloud run deploy --image gcr.io/PROJECT-ID/quiz-me --platform managed
   ```

## Local Development Setup

### 1. **Install Dependencies**
```bash
npm install
```

### 2. **Build the App**
```bash
npm run build
```

### 3. **Start the Server**
```bash
npm start
```

### 4. **Test Locally**
- Server runs on `http://localhost:3000`
- UI available at `http://localhost:3000/quiz.html`
- MCP server runs on stdio (for ChatGPT connection)

## ChatGPT Integration

### 1. **MCP Server Configuration**
Create a configuration file for ChatGPT to connect to your deployed server:

```json
{
  "mcpServers": {
    "quiz-me": {
      "command": "node",
      "args": ["dist/server.js"],
      "env": {
        "NODE_ENV": "production"
      }
    }
  }
}
```

### 2. **Alternative: HTTP MCP Server**
If you want to use HTTP instead of stdio, modify the server:

```typescript
// Add to src/server.ts
app.post('/mcp', async (req, res) => {
  // Handle MCP requests over HTTP
  // This requires additional MCP HTTP transport setup
});
```

## Environment Variables

Create a `.env` file for production:

```env
NODE_ENV=production
PORT=3000
```

## Security Considerations

1. **CORS Configuration**: Already configured for ChatGPT
2. **Rate Limiting**: Consider adding rate limiting for production
3. **Input Validation**: Quiz generator validates all inputs
4. **Error Handling**: Graceful error responses

## Monitoring and Logs

### Fly.io
```bash
fly logs
fly status
```

### Render
- Check dashboard for logs
- Set up monitoring alerts

### Railway
```bash
railway logs
railway status
```

## Troubleshooting

### Common Issues

1. **Build Failures**
   - Check Node.js version (18+)
   - Ensure all dependencies installed
   - Verify TypeScript compilation

2. **MCP Connection Issues**
   - Ensure HTTPS is enabled
   - Check firewall settings
   - Verify MCP server is running

3. **UI Not Loading**
   - Check if `/quiz.html` endpoint is accessible
   - Verify build output in `dist/ui/ui/`
   - Check browser console for errors

### Debug Commands

```bash
# Check if server is running
curl https://your-domain.com/quiz.html

# Test MCP server
node dist/server.js --help

# Check build output
ls -la dist/ui/ui/
```

## Cost Estimates

### Free Tiers
- **Fly.io**: 3 small VMs free
- **Render**: 750 hours/month free
- **Railway**: $5 credit monthly
- **Google Cloud**: $300 credit for new users

### Paid Options
- **Fly.io**: ~$2-5/month for small app
- **Render**: $7/month for standard plan
- **Railway**: $5/month for hobby plan
- **Google Cloud Run**: Pay per use

## Next Steps

1. **Choose a deployment platform**
2. **Set up the deployment**
3. **Test the deployed app**
4. **Configure ChatGPT to connect**
5. **Test the full integration**

## Support

If you encounter issues:
1. Check the logs for error messages
2. Verify all environment variables are set
3. Ensure the build completed successfully
4. Test the endpoints manually
