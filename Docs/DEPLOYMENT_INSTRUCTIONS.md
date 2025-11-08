# Quiz Me - Deployment Instructions

## 📁 Files to Upload

Upload these files to your web hosting:

1. **server.js** - Main server file
2. **quiz-generator.js** - Quiz logic  
3. **quiz-storage.js** - Storage logic
4. **package.json** - Dependencies
5. **quiz.html** - UI component
6. **start.sh** - Start script (optional)

## 🔧 Hosting Configuration

### For cPanel/WHM:
- Main file: server.js
- Start command: node server.js
- Port: Auto-detected

### For Plesk:
- Application type: Node.js
- Main file: server.js
- Start command: node server.js

### For DirectAdmin:
- Node.js app: Enable
- Main file: server.js
- Start command: node server.js

## 📱 Test Your Deployment

1. Visit: https://yourdomain.com/quiz.html
2. You should see the Quiz Me interface
3. Test creating a quiz

## 🔗 ChatGPT Integration

Add this to your MCP configuration:

```json
{
  "mcpServers": {
    "quiz-me": {
      "command": "node",
      "args": ["server.js"],
      "cwd": "/path/to/your/hosting/root"
    }
  }
}
```

## 🆘 Troubleshooting

- Check if Node.js is enabled on your hosting
- Verify file permissions (755 for scripts)
- Check hosting logs for errors
- Test locally first: npm start

## 🎉 Success!

Once deployed, you can:
- Create quizzes on any topic
- Integrate with ChatGPT
- Track progress and results
- Use from anywhere with internet access
