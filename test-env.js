// Quick test script to verify environment variables are loading
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('\n=== Testing Environment Variable Loading ===\n');

// Try loading from root .env
dotenv.config({ path: join(__dirname, '.env') });
console.log('Attempted to load .env from root directory');

// Try loading from server .env
dotenv.config({ path: join(__dirname, 'server', '.env') });
console.log('Attempted to load .env from server directory\n');

const apiKey = process.env.OPENAI_API_KEY;

if (apiKey) {
  console.log('✅ OPENAI_API_KEY found!');
  console.log(`   Key preview: ${apiKey.substring(0, 7)}...${apiKey.substring(apiKey.length - 4)}`);
  console.log(`   Key length: ${apiKey.length} characters`);
  
  if (apiKey === 'your_openai_api_key_here') {
    console.log('   ⚠️  WARNING: This is still the placeholder value!');
  } else if (apiKey.startsWith('sk-')) {
    console.log('   ✅ Format looks correct (starts with sk-)');
  } else {
    console.log('   ⚠️  WARNING: API key should start with "sk-"');
  }
} else {
  console.log('❌ OPENAI_API_KEY NOT FOUND!');
  console.log('   Make sure your .env file exists and contains:');
  console.log('   OPENAI_API_KEY=your_actual_api_key_here');
}

console.log('\n');




