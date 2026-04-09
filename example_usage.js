// Example of how to call the sidecar execution from the frontend
import { invoke } from '@tauri-apps/api/tauri';

// Function to execute the sidecar binary
async function executeCCRAgent() {
  try {
    const result = await invoke('execute_sidecar');
    console.log('Sidecar executed:', result);
    return result;
  } catch (error) {
    console.error('Error executing sidecar:', error);
    throw error;
  }
}

// Example usage
executeCCRAgent()
  .then(result => {
    console.log('CCR Agent executed successfully:', result);
  })
  .catch(error => {
    console.error('Failed to execute CCR Agent:', error);
  });