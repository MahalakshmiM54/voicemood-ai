// scripts/download-models.js
const https = require('https');
const fs = require('fs');
const path = require('path');
const decompress = require('decompress');

const MODELS_URL = 'https://storage.googleapis.com/firebase-studio-bots-public/face-api-js-models-0.22.2.zip';
const DEST_DIR = path.join(process.cwd(), 'public');
const MODELS_DIR = path.join(DEST_DIR, 'models');
const ZIP_PATH = path.join(DEST_DIR, 'models.zip');


const downloadFile = (url, dest) => {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(MODELS_DIR)) {
        console.log('Skipping download, models directory already exists.');
        resolve();
        return;
    }

    if (!fs.existsSync(DEST_DIR)) {
      fs.mkdirSync(DEST_DIR, { recursive: true });
    }

    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to get '${url}' (${response.statusCode})`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
        console.log(`Downloaded models archive to ${dest}`);
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => reject(err.message));
    });
  });
};

const unzipModels = async () => {
    if (!fs.existsSync(ZIP_PATH)) {
        console.log('No archive to decompress.');
        return;
    }
    console.log(`Decompressing models to ${DEST_DIR}...`);
    try {
        await decompress(ZIP_PATH, DEST_DIR);
        console.log('Models decompressed successfully!');
        fs.unlinkSync(ZIP_PATH); // Clean up the zip file
    } catch (error) {
        console.error('Error decompressing models:', error);
        throw error;
    }
}

const downloadAllModels = async () => {
  console.log('Checking for face-api.js models...');
  try {
    await downloadFile(MODELS_URL, ZIP_PATH);
    await unzipModels();
    console.log('Model setup complete!');
  } catch (error) {
    console.error('Error during model setup:', error);
    process.exit(1);
  }
};

downloadAllModels();
