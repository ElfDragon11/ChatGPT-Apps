#!/usr/bin/env node

import { writeFileSync, readFileSync } from 'fs';
import { join } from 'path';

console.log('🔧 Fixing dependencies for hosting deployment...');

try {
  // Read the current package.json
  const packageJson = JSON.parse(readFileSync('package.json', 'utf8'));
  
  // Create a production package.json with only the essential dependencies
  const productionPackageJson = {
    "name": "quiz-me-app",
    "version": "1.0.0",
    "description": "Quiz Me - A focused education app for ChatGPT",
    "main": "server.js",
    "type": "module",
    "scripts": {
      "start": "node server.js"
    },
    "dependencies": {
      "@modelcontextprotocol/sdk": "^0.4.0",
      "express": "^4.18.2",
      "cors": "^2.8.5",
      "uuid": "^9.0.1"
    },
    "engines": {
      "node": ">=18.0.0"
    }
  };
  
  // Write the production package.json
  writeFileSync('deploy-package/package.json', JSON.stringify(productionPackageJson, null, 2));
  
  // Create installation instructions
  const installInstructions = `# Dependencies Installation

## Option 1: Install on your hosting (Recommended)

SSH into your hosting and run:
\`\`\`bash
cd /path/to/your/quizme/directory
npm install
\`\`\`

## Option 2: Upload node_modules (Alternative)

If you can't run npm install on your hosting:

1. Run locally: \`npm install\`
2. Upload the \`node_modules\` folder to your hosting
3. Make sure it's in the same directory as \`server.js\`

## Option 3: Use a different approach

If MCP SDK is causing issues, we can modify the server to work without it.

## Files needed:
- server.js
- quiz-generator.js  
- quiz-storage.js
- package.json
- quiz.html
- node_modules/ (after npm install)`;

  writeFileSync('deploy-package/INSTALL_DEPENDENCIES.md', installInstructions);
  
  console.log('✅ Fixed dependencies issue!');
  console.log('');
  console.log('📁 Updated files in deploy-package/:');
  console.log('   - package.json (production version)');
  console.log('   - INSTALL_DEPENDENCIES.md (installation guide)');
  console.log('');
  console.log('🚀 Next steps:');
  console.log('1. Upload the updated files to your hosting');
  console.log('2. Run: npm install (on your hosting)');
  console.log('3. Start: node server.js');
  console.log('');
  console.log('💡 Alternative: If npm install doesn\'t work on your hosting,');
  console.log('   run \'npm install\' locally and upload the node_modules folder too.');
  
} catch (error) {
  console.error('❌ Error fixing dependencies:', error.message);
  process.exit(1);
}