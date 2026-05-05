#!/usr/bin/env node
/**
 * OpenAI API Key Configuration Helper
 * 
 * This script helps you configure your OpenAI API key.
 * Run: node configure-openai.js
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function configureOpenAI() {
  console.log('\n=== OpenAI API Key Configuration ===\n');
  
  // Check for .env file in root
  const envPath = join(__dirname, '.env');
  const serverEnvPath = join(__dirname, 'server', '.env');
  
  let envFile = null;
  let envPathToUse = null;
  
  if (existsSync(envPath)) {
    envFile = readFileSync(envPath, 'utf8');
    envPathToUse = envPath;
    console.log('✓ Found .env file in root directory');
  } else if (existsSync(serverEnvPath)) {
    envFile = readFileSync(serverEnvPath, 'utf8');
    envPathToUse = serverEnvPath;
    console.log('✓ Found .env file in server directory');
  } else {
    console.log('⚠ No .env file found. Creating one in root directory...');
    envPathToUse = envPath;
    envFile = 'OPENAI_API_KEY=your_openai_api_key_here\n';
  }
  
  // Check current value
  const currentKey = envFile.match(/OPENAI_API_KEY=(.+)/)?.[1];
  
  if (currentKey && currentKey !== 'your_openai_api_key_here' && currentKey.trim() !== '') {
    console.log(`\nCurrent API key: ${currentKey.substring(0, 7)}...${currentKey.substring(currentKey.length - 4)}`);
    const update = await question('\nDo you want to update it? (y/n): ');
    if (update.toLowerCase() !== 'y' && update.toLowerCase() !== 'yes') {
      console.log('\n✓ Keeping existing API key');
      rl.close();
      return;
    }
  }
  
  console.log('\nTo get your OpenAI API key:');
  console.log('1. Visit https://platform.openai.com/api-keys');
  console.log('2. Sign in or create an account');
  console.log('3. Click "Create new secret key"');
  console.log('4. Copy the key (it starts with sk-)\n');
  
  const apiKey = await question('Enter your OpenAI API key (or press Enter to skip): ');
  
  if (!apiKey || apiKey.trim() === '') {
    console.log('\n⚠ No API key provided. Skipping configuration.');
    console.log('You can manually edit the .env file later.');
    rl.close();
    return;
  }
  
  // Validate API key format
  if (!apiKey.startsWith('sk-')) {
    console.log('\n⚠ Warning: API key should start with "sk-"');
    const continueAnyway = await question('Continue anyway? (y/n): ');
    if (continueAnyway.toLowerCase() !== 'y' && continueAnyway.toLowerCase() !== 'yes') {
      console.log('\n✗ Configuration cancelled.');
      rl.close();
      return;
    }
  }
  
  // Update .env file
  let newEnvContent;
  if (envFile.includes('OPENAI_API_KEY=')) {
    newEnvContent = envFile.replace(/OPENAI_API_KEY=.*/, `OPENAI_API_KEY=${apiKey.trim()}`);
  } else {
    newEnvContent = envFile + `\nOPENAI_API_KEY=${apiKey.trim()}\n`;
  }
  
  writeFileSync(envPathToUse, newEnvContent, 'utf8');
  
  console.log(`\n✅ API key configured successfully in ${envPathToUse}`);
  console.log('\n⚠ IMPORTANT: Restart your server for the changes to take effect!');
  console.log('   Run: npm run server (or restart your server)');
  
  rl.close();
}

configureOpenAI().catch(console.error);




