#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const contentDir = path.join(rootDir, 'content', 'docs');

const brokenLinks = [];
const checkedFiles = [];
const allLinks = [];
const validDocsLinks = [];

// Get all MDX files recursively
function getMdxFiles(dir) {
  const files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getMdxFiles(fullPath));
    } else if (entry.name.endsWith('.mdx') || entry.name.endsWith('.md')) {
      files.push(fullPath);
    }
  }
  return files;
}

// Extract all internal links from content
function extractLinks(content) {
  const links = [];
  const prose = content.replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[ \t]*\r?$/gm, '');
  
  // Match href="/..." patterns (JSX/MDX)
  const hrefRegex = /href=["']([^"']+)["']/g;
  let match;
  while ((match = hrefRegex.exec(prose)) !== null) {
    links.push({ url: match[1], type: 'href' });
  }
  
  // Match [text](url) markdown links
  const mdLinkRegex = /\[([^\]]*)\]\(([^)]+)\)/g;
  while ((match = mdLinkRegex.exec(prose)) !== null) {
    links.push({ url: match[2], type: 'markdown' });
  }
  
  return links;
}

// Check if a docs path exists
function doesDocPathExist(urlPath) {
  const docPath = urlPath.replace(/^\/docs(?=\/|$)/, '').replace(/^\/|\/$/g, '');
  
  // Handle root docs path
  if (!docPath) {
    return fs.existsSync(path.join(contentDir, 'index.mdx')) || 
           fs.existsSync(path.join(contentDir, 'index.md'));
  }
  
  const possiblePaths = [
    path.join(contentDir, docPath + '.mdx'),
    path.join(contentDir, docPath + '.md'),
    path.join(contentDir, docPath, 'index.mdx'),
    path.join(contentDir, docPath, 'index.md'),
  ];
  
  return possiblePaths.some(p => fs.existsSync(p));
}

// Check links in a file
function checkFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const links = extractLinks(content);
  const relativePath = path.relative(rootDir, filePath);
  
  checkedFiles.push(relativePath);
  
  for (const link of links) {
    const { url } = link;
    const [urlPath] = url.split(/[?#]/, 1);
    if (!urlPath.startsWith('/') || urlPath.startsWith('//')) continue;

    const publicPath = urlPath.replace(/^\/docs(?=\/|$)/, '');
    if (publicPath && publicPath !== '/' && fs.existsSync(path.join(rootDir, 'public', publicPath))) continue;

    allLinks.push({ file: relativePath, url });
    if (doesDocPathExist(urlPath)) {
      validDocsLinks.push({ file: relativePath, url });
    } else {
      brokenLinks.push({
        file: relativePath,
        url,
        type: link.type,
        reason: 'Target page does not exist'
      });
    }
  }
}

// Main
console.log('🔍 Checking links in documentation...\n');

const mdxFiles = getMdxFiles(contentDir);

for (const file of mdxFiles) {
  checkFile(file);
}

console.log(`📄 Checked ${checkedFiles.length} files`);
console.log(`🔗 Found ${allLinks.length} internal documentation links`);
console.log(`✓  ${validDocsLinks.length} valid links\n`);

if (brokenLinks.length === 0) {
  console.log('✅ All links are valid!');
} else {
  console.log(`❌ Found ${brokenLinks.length} broken/suspicious link(s):\n`);
  
  for (const link of brokenLinks) {
    console.log(`  File: ${link.file}`);
    console.log(`  Link: ${link.url}`);
    if (link.reason) {
      console.log(`  Reason: ${link.reason}`);
    }
    console.log('');
  }
  
  process.exit(1);
}
