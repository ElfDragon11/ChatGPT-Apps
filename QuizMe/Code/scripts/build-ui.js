import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

// Read the built HTML file
const htmlPath = join(process.cwd(), 'dist/ui/ui/quiz.html');
const jsPath = join(process.cwd(), 'dist/ui/quiz.js');

try {
  let html = readFileSync(htmlPath, 'utf8');
  const js = readFileSync(jsPath, 'utf8');
  
  // Remove any external script tags that reference quiz.js
  html = html.replace(
    /<script type="module"[^>]*src="[^"]*quiz\.js"[^>]*><\/script>/g,
    ''
  );
  
  // Remove any other external script tags
  html = html.replace(
    /<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/g,
    ''
  );
  
  // Add the inlined script tag
  html = html.replace(
    '</body>',
    `<script type="module">${js}</script>\n  </body>`
  );
  
  // Write the final HTML file
  writeFileSync(htmlPath, html);
  
  // Copy package.json to dist/ for deployment
  const packageJsonPath = join(process.cwd(), 'package.json');
  const distPackageJsonPath = join(process.cwd(), 'dist/package.json');
  try {
    const packageJson = readFileSync(packageJsonPath, 'utf8');
    writeFileSync(distPackageJsonPath, packageJson);
    console.log('✅ Copied package.json to dist/');
  } catch (error) {
    console.log('⚠️  Could not copy package.json');
  }
  
  console.log('✅ UI build completed successfully');
  console.log('📁 Output: dist/ui/ui/quiz.html');
} catch (error) {
  console.error('❌ Error building UI:', error.message);
  process.exit(1);
}
