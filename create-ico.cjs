// Script to create a minimal ICO file
const fs = require('fs');

// Create a minimal ICO file with one 32x32 image entry
const icoData = Buffer.from([
  // ICONDIR structure
  0x00, 0x00,           // Reserved (must be 0)
  0x01, 0x00,           // Image type (1 = icon)
  0x01, 0x00,           // Number of images

  // ICONDIRENTRY structure (for 1st image)
  0x20,                 // Width (32px)
  0x20,                 // Height (32px)
  0x00,                 // Colors (0 = >256 colors)
  0x00,                 // Reserved
  0x01, 0x00,           // Color planes
  0x20, 0x00,           // Bits per pixel
  0x46, 0x00, 0x00, 0x00, // Size of image data (70 bytes)
  0x16, 0x00, 0x00, 0x00, // Offset of image data from beginning (22 bytes)

  // BITMAPINFOHEADER structure (first 16 bytes of 40-byte header)
  0x28, 0x00, 0x00, 0x00, // Header size (40 bytes)
  0x20, 0x00, 0x00, 0x00, // Image width (32)
  0x20, 0x00, 0x00, 0x00, // Image height (32)
  0x01, 0x00,           // Planes
  0x20, 0x00,           // Bits per pixel
  0x00, 0x00, 0x00, 0x00, // Compression (0 = none)
  0x20, 0x00, 0x00, 0x00, // Image size (32 bytes)
  0x00, 0x00, 0x00, 0x00, // Horizontal resolution
  0x00, 0x00, 0x00, 0x00, // Vertical resolution
  0x00, 0x00, 0x00, 0x00, // Colors in palette
  0x00, 0x00, 0x00, 0x00  // Important colors
]);

fs.writeFileSync('C:\\Users\\AK\\Desktop\\CCR_Client_Test\\my-tauri-app\\src-tauri\\icons\\icon.ico', icoData);

console.log('Created minimal ICO file');