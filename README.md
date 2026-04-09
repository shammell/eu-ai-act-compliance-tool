# CCR Security Auditor

A professional EU AI Act compliance auditing tool that leverages Google Gemini AI for advanced legal analysis.

## Features

- **Professional UI**: Clean, modern "Legal Suite" theme with Slate/Zinc color palette
- **EU AI Act Compliance**: Comprehensive analysis following EU AI Act regulations
- **Gemini-Powered Analysis**: Advanced AI-powered legal assessment using Google Gemini
- **Native File Dialogs**: User-controlled export functionality
- **Complete Data Rendering**: Full display of audit results without truncation

## Setup

### Prerequisites

- Node.js (v16 or higher)
- Rust (latest stable)
- Google Gemini API Key

### Installation

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd ccr-security-auditor
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. **Configure Gemini API Key**:
   - Get your API key from [Google AI Studio](https://aistudio.google.com/)
   - Update the `.env` file with your API key:
     ```
     GEMINI_API_KEY=your_actual_api_key_here
     ```

4. Run the application:
   ```bash
   npm run tauri dev
   ```

### Production Build

To build the application for distribution:

```bash
npm run tauri build
```

## Usage

1. **Upload Configuration**: Click "Browse Configuration" to select your AI system configuration file
2. **Run Audit**: Click "Run Security Audit" to initiate the EU AI Act compliance analysis
3. **Review Results**: Examine the detailed compliance report with legal citations and risk assessment
4. **Export Report**: Click "Export to PDF" to save the report using the native file dialog

## Architecture

- **Frontend**: Vite + TypeScript
- **Backend**: Rust with Tauri
- **AI Engine**: Google Gemini 1.5 Flash
- **File Handling**: Native OS dialogs for secure file operations

## Security

- API keys are stored securely in environment variables
- All AI analysis happens server-side for data privacy
- No user data is stored or transmitted outside the analysis process

## License

[Your license here]