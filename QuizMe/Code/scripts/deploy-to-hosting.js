#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'fs';
import { join, dirname } from 'path';

console.log('🚀 Preparing Quiz Me for your existing hosting...');

try {
  // Step 1: Build the application
  console.log('📦 Building application...');
  execSync('npm run build', { stdio: 'inherit' });
  
  // Step 2: Create deployment package
  console.log('📁 Creating deployment package...');
  
  const deployDir = 'deploy-package';
  mkdirSync(deployDir, { recursive: true });
  
  // Copy essential files
  const filesToCopy = [
    'dist/server.js',
    'dist/quiz-generator.js', 
    'dist/quiz-storage.js',
    'package.json'
  ];
  
  filesToCopy.forEach(file => {
    try {
      copyFileSync(file, join(deployDir, file.replace('dist/', '')));
      console.log(`✅ Copied ${file}`);
    } catch (error) {
      console.log(`⚠️  ${file} not found, skipping...`);
    }
  });
  
  // Copy UI files
  try {
    copyFileSync('dist/ui/ui/quiz.html', join(deployDir, 'quiz.html'));
    console.log('✅ Copied UI component');
  } catch (error) {
    console.log('⚠️  UI component not found, check build...');
  }
  
  // Create a simple start script
  const startScript = `#!/bin/bash
echo "🚀 Starting Quiz Me..."
node server.js
`;
  
  writeFileSync(join(deployDir, 'start.sh'), startScript);
  
  // Create deployment instructions
  const instructions = `# Quiz Me - Deployment Instructions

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

\`\`\`json
{
  "mcpServers": {
    "quiz-me": {
      "command": "node",
      "args": ["server.js"],
      "cwd": "/path/to/your/hosting/root"
    }
  }
}
\`\`\`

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
`;
  
  writeFileSync(join(deployDir, 'DEPLOYMENT_INSTRUCTIONS.md'), instructions);
  
  console.log(`
✅ Deployment package created in '${deployDir}/' folder

📁 Files ready for upload:
${filesToCopy.map(f => `   - ${f.replace('dist/', '')}`).join('\n')}
   - quiz.html
   - start.sh
   - DEPLOYMENT_INSTRUCTIONS.md

🚀 Next steps:
1. Upload all files from '${deployDir}/' to your web hosting
2. Configure your hosting to run 'server.js' as the main file
3. Test at: https://yourdomain.com/quiz.html
4. Check DEPLOYMENT_INSTRUCTIONS.md for detailed setup

💡 Pro tip: Test locally first with 'npm start' to make sure everything works!
`);
  
} catch (error) {
  console.error('❌ Deployment preparation failed:', error.message);
  process.exit(1);
}
