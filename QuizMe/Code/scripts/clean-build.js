#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'fs';
import { join } from 'path';

console.log('🧹 Creating clean build with only essential files...');

try {
  // Step 1: Clean previous build
  console.log('🗑️  Cleaning previous build...');
  try {
    rmSync('dist', { recursive: true, force: true });
  } catch (error) {
    // Directory might not exist, that's fine
  }
  
  // Step 2: Build the application
  console.log('🔨 Building application...');
  execSync('npm run build', { stdio: 'inherit' });
  
  // Step 3: Create clean deployment package
  console.log('📁 Creating clean deployment package...');
  
  const deployDir = 'dist-clean';
  mkdirSync(deployDir, { recursive: true });
  
  // Copy only essential files
  const essentialFiles = [
    { src: 'dist/server.js', dest: 'server.js' },
    { src: 'dist/quiz-generator.js', dest: 'quiz-generator.js' },
    { src: 'dist/quiz-storage.js', dest: 'quiz-storage.js' },
    { src: 'dist/ui/ui/quiz.html', dest: 'quiz.html' },
    { src: 'package.json', dest: 'package.json' }
  ];
  
  essentialFiles.forEach(({ src, dest }) => {
    try {
      copyFileSync(src, join(deployDir, dest));
      console.log(`✅ Copied ${src} → ${dest}`);
    } catch (error) {
      console.log(`⚠️  ${src} not found, skipping...`);
    }
  });
  
  // Create deployment instructions
  const instructions = `# Quiz Me - Clean Deployment

## 🎯 Essential Files Only

This package contains only the files you need to deploy:

### 📁 Files Included:
- **server.js** - Main server file
- **quiz-generator.js** - Quiz logic
- **quiz-storage.js** - Storage logic  
- **quiz.html** - Complete UI (React inlined)
- **package.json** - Dependencies

### 🚀 Deployment Steps:

1. **Upload all files** to your web hosting root directory
2. **Run on your hosting**: \`npm install\`
3. **Start server**: \`node server.js\`
4. **Test**: Visit \`https://yourdomain.com/quiz.html\`

### 🔧 Hosting Configuration:

- **Main file**: server.js
- **Start command**: node server.js
- **Port**: Auto-detected (usually 3000)

### 📱 URLs:

- **Root**: https://yourdomain.com/ (redirects to quiz)
- **Quiz**: https://yourdomain.com/quiz.html

### 🎉 Success!

Once deployed, you can:
- Create quizzes on any topic
- Integrate with ChatGPT
- Track progress and results
- Use from anywhere with internet access

### 🆘 Troubleshooting:

- **Module not found**: Run \`npm install\` on your hosting
- **Permission denied**: Check file permissions (755 for scripts)
- **Port issues**: Most hosting auto-detects port
- **HTTPS required**: ChatGPT needs HTTPS for security
`;

  writeFileSync(join(deployDir, 'README.md'), instructions);
  
  console.log(`
✅ Clean build completed!

📁 Essential files in '${deployDir}/':
${essentialFiles.map(f => `   - ${f.dest}`).join('\n')}
   - README.md

🚀 Ready to deploy:
1. Upload all files from '${deployDir}/' to your hosting
2. Run: npm install
3. Start: node server.js
4. Test: https://yourdomain.com/quiz.html

💡 No more unnecessary files! Just the essentials.
`);
  
} catch (error) {
  console.error('❌ Clean build failed:', error.message);
  process.exit(1);
}
