# CCR Security Auditor - Google Gemini API Integration

## Setup Instructions

1. **Get Your Gemini API Key**:
   - Go to [Google AI Studio](https://aistudio.google.com/)
   - Create an account or sign in
   - Get your API key from the credentials page

2. **Configure the API Key**:
   - Open the `.env` file in the project root
   - Replace `your_api_key_here` with your actual Gemini API key:

   ```
   GEMINI_API_KEY=your_actual_api_key_here
   ```

3. **API Model**:
   - The application uses Gemini 1.5 Flash model for fast, accurate analysis
   - The model is configured with low temperature (0.2) for consistent, factual responses

## How It Works

1. **File Upload**: Users upload AI system configuration files through the "Browse Configuration" button
2. **AI Analysis**: The file content is sent to Google Gemini API with a detailed prompt
3. **Legal Expertise**: Gemini acts as a "Senior EU AI Act Auditor" and provides comprehensive analysis
4. **Professional Report**: Returns results in the standardized format with:
   - Executive Summary
   - Detailed Findings with Legal Citations
   - Risk Assessment and Potential Fines
   - Remediation Steps
   - Priority Actions

## Security

- API key is stored securely in the `.env` file and never exposed to the frontend
- The key is loaded at runtime using the `dotenv` crate
- All API communications happen securely through the backend

## Error Handling

- If the API key is not set, the application will return an error message
- Network errors during API calls are handled gracefully
- Invalid responses from the API are caught and reported appropriately

## Troubleshooting

If you encounter issues:
1. Verify your API key is correct and has billing enabled
2. Check your internet connection
3. Ensure the .env file is in the correct location (project root)
4. Confirm the API key has access to the Gemini 1.5 Flash model