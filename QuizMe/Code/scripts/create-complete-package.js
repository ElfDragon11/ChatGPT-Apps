#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'fs';
import { join } from 'path';

console.log('📦 Creating complete deployment package with dependencies...');

try {
  // Step 1: Build the application
  console.log('🔨 Building application...');
  execSync('npm run build', { stdio: 'inherit' });
  
  // Step 2: Create complete deployment package
  console.log('📁 Creating complete package...');
  
  const deployDir = 'deploy-package-complete';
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
  
  // Copy node_modules (if it exists)
  try {
    console.log('📦 Copying node_modules...');
    execSync(`cp -r node_modules ${deployDir}/`, { stdio: 'inherit' });
    console.log('✅ Copied node_modules');
  } catch (error) {
    console.log('⚠️  node_modules not found, will need to install on hosting');
  }
  
  // Create installation instructions
  const instructions = `# Quiz Me - Complete Deployment Package

## 🎉 Ready to Deploy!

This package includes all necessary files:

### 📁 Files Included:
- server.js (main server)
- quiz-generator.js (quiz logic)
- quiz-storage.js (storage logic)
- package.json (dependencies)
- quiz.html (UI component)
- node_modules/ (dependencies - if included)

### 🚀 Deployment Steps:

1. **Upload all files** to your web hosting root directory
2. **Set main file**: server.js
3. **Set start command**: node server.js
4. **Test**: Visit https://yourdomain.com/quiz.html

### 🔧 If node_modules is missing:

Run this on your hosting:
\`\`\`bash
npm install
\`\`\`

### 📱 Test Your Deployment:

1. Visit: https://yourdomain.com/quiz.html
2. You should see the Quiz Me interface
3. Try creating a quiz

### 🔗 ChatGPT Integration:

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

### 🆘 Troubleshooting:

- **Module not found**: Run \`npm install\` on your hosting
- **Permission denied**: Check file permissions (755 for scripts)
- **Port issues**: Most hosting auto-detects port
- **HTTPS required**: ChatGPT needs HTTPS for security

### 🎉 Success!

Once deployed, you can:
- Create quizzes on any topic
- Integrate with ChatGPT
- Track progress and results
- Use from anywhere with internet access
`;
  
  writeFileSync(join(deployDir, 'README.md'), instructions);
  
  console.log(`
✅ Complete deployment package created in '${deployDir}/' folder

📁 Files ready for upload:
${filesToCopy.map(f => `   - ${f.replace('dist/', '')}`).join('\n')}
   - quiz.html
   - node_modules/ (if available)
   - README.md

🚀 Next steps:
1. Upload ALL files from '${deployDir}/' to your web hosting
2. Configure your hosting to run 'server.js' as the main file
3. Test at: https://yourdomain.com/quiz.html

💡 If node_modules is missing, run 'npm install' on your hosting
`);
  
} catch (error) {
  console.error('❌ Package creation failed:', error.message);
  process.exit(1);
}
