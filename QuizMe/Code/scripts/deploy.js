#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const platform = process.argv[2];

if (!platform) {
  console.log(`
🚀 Quiz Me Deployment Script

Usage: node scripts/deploy.js <platform>

Supported platforms:
  fly      - Deploy to Fly.io
  render   - Deploy to Render
  railway  - Deploy to Railway
  local    - Test locally

Examples:
  node scripts/deploy.js fly
  node scripts/deploy.js render
  node scripts/deploy.js local
`);
  process.exit(1);
}

console.log(`🚀 Deploying Quiz Me to ${platform}...`);

try {
  // Build the application first
  console.log('📦 Building application...');
  execSync('npm run build', { stdio: 'inherit' });
  
  switch (platform) {
    case 'fly':
      console.log('🪰 Deploying to Fly.io...');
      execSync('fly deploy', { stdio: 'inherit' });
      break;
      
    case 'render':
      console.log('🎨 Deploying to Render...');
      console.log('📝 Push your code to GitHub and connect to Render dashboard');
      console.log('🔗 https://dashboard.render.com');
      break;
      
    case 'railway':
      console.log('🚂 Deploying to Railway...');
      execSync('railway up', { stdio: 'inherit' });
      break;
      
    case 'local':
      console.log('🏠 Starting local server...');
      execSync('npm start', { stdio: 'inherit' });
      break;
      
    default:
      console.error(`❌ Unknown platform: ${platform}`);
      process.exit(1);
  }
  
  console.log('✅ Deployment completed!');
  
} catch (error) {
  console.error('❌ Deployment failed:', error.message);
  process.exit(1);
}
