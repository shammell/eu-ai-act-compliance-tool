#![cfg_attr(
  all(not(debug_assertions), target_os = "windows"),
  windows_subsystem = "windows"
)]

use std::fs::File;
use std::io::Write;
use chrono::Local;
use std::path::PathBuf;
use dirs;
use serde::{Deserialize, Serialize};
use reqwest;

// Structures for Gemini API interaction
#[derive(Serialize, Deserialize)]
struct GeminiRequest {
    contents: Vec<Content>,
    generation_config: GenerationConfig,
}

#[derive(Serialize, Deserialize)]
struct Content {
    role: String,
    parts: Vec<Part>,
}

#[derive(Serialize, Deserialize)]
struct Part {
    text: String,
}

#[derive(Serialize, Deserialize)]
struct GenerationConfig {
    temperature: f32,
    max_output_tokens: u32,
    top_p: f32,
    top_k: u32,
}

#[derive(Deserialize)]
struct GeminiResponse {
    candidates: Vec<Candidate>,
}

#[derive(Deserialize)]
struct Candidate {
    content: Content,
}


// Function to call Gemini API for EU AI Act analysis
async fn call_gemini_api(file_content: &str, api_key: &str) -> Result<String, String> {
    let client = reqwest::Client::new();

    // Construct the prompt for the Senior EU AI Act Auditor
    let prompt = format!(
        "Act as a Senior EU AI Act Auditor. Analyze the following AI system configuration/compliance data and provide a detailed EU AI Act compliance assessment in the following format:\n\n\
         EXECUTIVE SUMMARY\n\
         =================\n\
         Total Checks Performed: X\n\
         Passed: X\n\
         Failed: X\n\
         Warnings: X\n\
         Overall Risk Profile: LOW/MEDIUM/HIGH/UNACCEPTABLE\n\n\
         DETAILED FINDINGS\n\
         ==================\n\n\
         Check: [Check Name]\n\
         Status: [PASS/FAIL/WARNING] [emoji]\n\
         EU AI Act Reference: [Specific Article]\n\
         Technical Measure: [Description]\n\
         Risk Level: [LOW/MEDIUM/HIGH/UNACCEPTABLE]\n\
         Potential Fine: [Amount based on Article]\n\
         Compliance Explanation: [Why it passes/fails]\n\
         Remediation Steps:\n\
           1. [Step 1]\n\
           2. [Step 2]\n\
           3. [Step 3]\n\n\
         RISK ASSESSMENT SUMMARY\n\
         ========================\n\n\
         High-Risk Failures:\n\
         [List of high-risk failures]\n\n\
         Medium-Risk Issues:\n\
         [List of medium-risk issues]\n\n\
         IMMEDIATE ACTION REQUIRED\n\
         =========================\n\n\
         [Priority actions]\n\n\
         END OF REPORT\n\n\
         Here is the file content to analyze:\n\n{}",
        file_content
    );

    let request_body = GeminiRequest {
        contents: vec![Content {
            role: "user".to_string(),
            parts: vec![Part {
                text: prompt,
            }],
        }],
        generation_config: GenerationConfig {
            temperature: 0.2, // Low temperature for factual, consistent responses
            max_output_tokens: 4000,
            top_p: 0.9,
            top_k: 40,
        },
    };

    let url = format!("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={}", api_key);

    let response = client
        .post(&url)
        .header("Content-Type", "application/json")
        .header("Accept", "application/json")
        .json(&request_body)
        .send()
        .await
        .map_err(|e| format!("Failed to send request to Gemini API: {}", e))?;

    if !response.status().is_success() {
        let status_code = response.status();
        let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("Gemini API request failed with status: {}. Error: {}", status_code, error_text));
    }

    let gemini_response: GeminiResponse = response
        .json()
        .await
        .map_err(|e| format!("Failed to parse Gemini API response: {}", e))?;

    if let Some(candidate) = gemini_response.candidates.first() {
        if let Some(part) = candidate.content.parts.first() {
            Ok(part.text.clone())
        } else {
            Err("Gemini API returned empty content".to_string())
        }
    } else {
        Err("Gemini API returned no candidates".to_string())
    }
}

// Unused legacy functions removed - using Gemini API for analysis instead

#[tauri::command]
async fn execute_sidecar(config_path: Option<String>, api_key: String) -> Result<String, String> {
    // Validate that API key is provided
    if api_key.is_empty() {
        return Err("Gemini API key is required".to_string());
    }

    // Read the configuration file content if provided
    let file_content = if let Some(config_path) = config_path {
        // Validate the file path to prevent directory traversal
        let path = std::path::Path::new(&config_path);

        // Prevent directory traversal attempts
        if path.components().any(|component| component == std::path::Component::ParentDir) {
            return Err("Invalid file path: path traversal detected".to_string());
        }

        // Check if file exists before attempting to read
        if !path.exists() {
            return Err(format!("Configuration file does not exist: {}", config_path));
        }

        // Ensure we're only reading files (not directories)
        if !path.is_file() {
            return Err(format!("Path is not a file: {}", config_path));
        }

        std::fs::read_to_string(&config_path)
            .map_err(|e| format!("Failed to read configuration file: {}", e))?
    } else {
        "No configuration file provided. Please provide an AI system configuration file for EU AI Act compliance analysis.".to_string()
    };

    // Call the Gemini API for EU AI Act analysis
    let analysis_result = call_gemini_api(&file_content, &api_key).await?;

    // Return the analysis result directly
    Ok(analysis_result)
}

#[tauri::command]
async fn run_audit(file_path: String, api_key: String) -> Result<String, String> {
    // Validate that API key is provided
    if api_key.is_empty() {
        return Err("Gemini API key is required".to_string());
    }

    // Validate the file path to prevent directory traversal
    let path = std::path::Path::new(&file_path);

    // Prevent directory traversal attempts
    if path.components().any(|component| component == std::path::Component::ParentDir) {
        return Err("Invalid file path: path traversal detected".to_string());
    }

    // Check if file exists before attempting to read
    if !path.exists() {
        return Err(format!("Configuration file does not exist: {}", file_path));
    }

    // Ensure we're only reading files (not directories)
    if !path.is_file() {
        return Err(format!("Path is not a file: {}", file_path));
    }

    // Read the configuration file content as bytes to handle various encodings
    let file_content_bytes = std::fs::read(&file_path)
        .map_err(|e| format!("Failed to read configuration file '{}': {}", file_path, e))?;

    // Convert bytes to string using lossy conversion to handle various encodings
    let file_content = String::from_utf8_lossy(&file_content_bytes).to_string();

    // Call the Gemini API for EU AI Act analysis
    let analysis_result = call_gemini_api(&file_content, &api_key).await?;

    // Return the analysis result directly
    Ok(analysis_result)
}

// Unused legacy function removed

#[tauri::command]
async fn save_to_file(content: String, file_path: String) -> Result<String, String> {
    let path = PathBuf::from(file_path);

    // Validate the file path to prevent directory traversal
    if path.components().any(|component| component == std::path::Component::ParentDir) {
        return Err("Invalid file path: path traversal detected".to_string());
    }

    // Validate that the path has a proper extension
    let extension = path.extension()
        .and_then(|ext| ext.to_str())
        .unwrap_or("txt")
        .to_lowercase();

    if extension != "txt" && extension != "pdf" {
        return Err("Invalid file extension. Only .txt and .pdf files are allowed.".to_string());
    }

    // Check if the content already has a timestamp and replace it with current time
    let current_timestamp = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();

    // Find and replace the "Generated on:" line if it exists
    let updated_content = if let Some(start_pos) = content.find("Generated on:") {
        // Find the start of the line containing "Generated on:"
        let start_of_line = content[..start_pos].rfind('\n').map(|p| p + 1).unwrap_or(0);

        // Find the end of that line
        let end_of_line = content[start_pos..].find('\n')
            .map(|p| start_pos + p)
            .unwrap_or(content.len());

        // Replace the "Generated on:" line with the new timestamp
        let mut new_content = content[..start_of_line].to_string();
        new_content.push_str(&format!("Generated on: {}", current_timestamp));
        new_content.push_str(&content[end_of_line..]);

        new_content
    } else {
        // If no timestamp exists, just use the content as is
        content
    };

    // Create a text file with the audit results
    let mut file = File::create(&path)
        .map_err(|e| format!("Failed to create file at {}: {}", path.display(), e))?;

    // The content is already a comprehensive report, so just add headers
    let report_content = format!(
        "EU AI ACT COMPLIANCE AUDIT REPORT\n==================================\nGenerated on: {}\n\n{}\n\nCONFIDENTIAL - Legal Compliance Document\nEnd of Report",
        current_timestamp,
        updated_content
    );

    file.write_all(report_content.as_bytes())
        .map_err(|e| format!("Failed to write to file: {}", e))?;

    let file_path_str = path.to_string_lossy().to_string();
    println!("Audit report saved to: {}", file_path_str);
    Ok(file_path_str)
}

#[tauri::command]
async fn export_to_pdf(content: String, file_extension: Option<String>) -> Result<String, String> {
    // Create the Audit_Reports folder on the desktop (legacy function for other uses)
    let desktop_path = dirs::desktop_dir()
        .ok_or_else(|| "Failed to get desktop directory".to_string())?;

    let reports_folder = desktop_path.join("Audit_Reports");

    // Create the directory, with error handling for permission issues
    std::fs::create_dir_all(&reports_folder)
        .map_err(|e| format!("Failed to create Audit_Reports directory at {}: {}", reports_folder.display(), e))?;

    // Determine file extension - default to .txt if not specified or invalid
    let extension = match file_extension.as_deref() {
        Some(ext) if ext == "txt" || ext == "pdf" => ext,
        _ => "txt"  // default to txt
    };

    // Define the file path with appropriate extension
    let file_path = reports_folder.join(format!("EU_AI_Act_Compliance_Report_{}.{}", Local::now().format("%Y%m%d_%H%M%S"), extension));

    // Create a text file with the audit results
    let mut file = File::create(&file_path)
        .map_err(|e| format!("Failed to create file at {}: {}", file_path.display(), e))?;

    // The content is already a comprehensive report, so just add headers
    let report_content = format!(
        "EU AI ACT COMPLIANCE AUDIT REPORT\n==================================\nGenerated on: {}\n\n{}\n\nCONFIDENTIAL - Legal Compliance Document\nEnd of Report",
        Local::now().format("%Y-%m-%d %H:%M:%S"),
        content
    );

    file.write_all(report_content.as_bytes())
        .map_err(|e| format!("Failed to write to file: {}", e))?;

    let file_path_str = file_path.to_string_lossy().to_string();
    println!("Audit report saved to: {}", file_path_str);
    Ok(file_path_str)
}

fn main() {
  // Load environment variables from .env file (for backward compatibility)
  dotenv::dotenv().ok();

  if let Err(e) = tauri::Builder::default()
    .plugin(tauri_plugin_store::Builder::default().build())
    .invoke_handler(tauri::generate_handler![execute_sidecar, export_to_pdf, save_to_file, run_audit])
    .run(tauri::generate_context!())
  {
    eprintln!("Error while running Tauri application: {}", e);
    std::process::exit(1);
  }
}