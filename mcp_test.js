import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Replace with a valid Gemini API key for testing
const API_KEY = process.env.GEMINI_API_KEY || '';

if (!API_KEY) {
  console.error('\x1b[31m[ERROR]\x1b[0m GEMINI_API_KEY environment variable is missing.');
  console.log('Please run with: GEMINI_API_KEY="your_key" node mcp_test.js');
  process.exit(1);
}

const TEST_FAIL_FILE = path.join(__dirname, '..', 'test_fail.txt');
const TEST_PASS_FILE = path.join(__dirname, '..', 'test_pass.txt');

async function testGeminiAPI(filePath, expectedRiskLevel) {
  try {
    console.log(`\x1b[34m[INFO]\x1b[0m Testing with file: ${filePath}`);
    const fileContent = fs.readFileSync(filePath, 'utf-8');

    const prompt = `Act as a Senior EU AI Act Auditor. Analyze the following AI system configuration/compliance data and provide a detailed EU AI Act compliance assessment in the following format:

EXECUTIVE SUMMARY
=================
Total Checks Performed: X
Passed: X
Failed: X
Warnings: X
Overall Risk Profile: LOW/MEDIUM/HIGH/UNACCEPTABLE

DETAILED FINDINGS
==================

Check: [Check Name]
Status: [PASS/FAIL/WARNING] [emoji]
EU AI Act Reference: [Specific Article]
Technical Measure: [Description]
Risk Level: [LOW/MEDIUM/HIGH/UNACCEPTABLE]
Potential Fine: [Amount based on Article]
Compliance Explanation: [Why it passes/fails]
Remediation Steps:
  1. [Step 1]
  2. [Step 2]
  3. [Step 3]

RISK ASSESSMENT SUMMARY
========================

High-Risk Failures:
[List of high-risk failures]

Medium-Risk Issues:
[List of medium-risk issues]

IMMEDIATE ACTION REQUIRED
=========================

[Priority actions]

END OF REPORT

Here is the file content to analyze:

${fileContent}`;

    console.log(`\x1b[34m[INFO]\x1b[0m Sending request to Gemini API...`);
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: prompt }]
        }],
        generation_config: {
          temperature: 0.2,
          max_output_tokens: 4000,
          top_p: 0.9,
          top_k: 40,
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API returned ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!resultText) {
      throw new Error('Received empty or malformed response from API');
    }

    console.log(`\x1b[32m[SUCCESS]\x1b[0m Received response from Gemini API.`);

    // Simple verification
    if (resultText.includes('Overall Risk Profile:')) {
       console.log(`\x1b[32m[SUCCESS]\x1b[0m Report format looks correct (Contains Executive Summary)`);
    } else {
       console.log(`\x1b[33m[WARNING]\x1b[0m Report format might be incorrect.`);
    }

    // Check if the expected risk level is in the response
    if (resultText.toUpperCase().includes(expectedRiskLevel.toUpperCase())) {
        console.log(`\x1b[32m[PASS]\x1b[0m Test passed. Found expected risk level or keyword related to ${expectedRiskLevel}.`);
    } else {
        console.log(`\x1b[31m[FAIL]\x1b[0m Test failed. Did not clearly find expected risk level or context for ${expectedRiskLevel}.`);
    }

    console.log('\n--- BEGIN PREVIEW ---\n');
    // Print just the first 500 chars to avoid spam
    console.log(resultText.substring(0, 500) + '...\n');
    console.log('--- END PREVIEW ---\n');

  } catch (error) {
    console.error(`\x1b[31m[ERROR]\x1b[0m Test failed for ${filePath}:`, error.message);
  }
}

async function runTests() {
  console.log('================================================');
  console.log('   CCR Agent PhD-Level MCP Verification Tests   ');
  console.log('================================================\n');

  // Test 1: The Fail Case (Biometric surveillance, PII)
  await testGeminiAPI(TEST_FAIL_FILE, 'UNACCEPTABLE');

  // Test 2: The Pass Case (Benign daily notes)
  await testGeminiAPI(TEST_PASS_FILE, 'LOW');
}

runTests();