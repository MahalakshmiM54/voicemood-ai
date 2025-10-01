
// scripts/download-models.js
const https = require('https'');
const fs = require('fs'');
const path = require('path'');

const models = [
  'tiny_face_detector_model-weights_manifest.json',
  'tiny_face_detector_model.weights',
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model.weights',
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model.weights',
  'face_expression_model-weights_manifest.json',
  'face_expression_model.weights',
];

const BASE_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/';
const DEST_DIR = path.join(process.cwd(), 'public/models');

if (!fs.existsSync(DEST_DIR)) {
  fs.mkdirSync(DEST_DIR, { recursive: true });
}

const downloadFile = (url, dest) => {
  return new Promise((resolve, reject) => {
    // Check if file already exists
    if (fs.existsSync(dest)) {
        console.log(`Skipping download, ${path.basename(dest)} already exists.`);
        resolve();
        return;
    }

    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        // Handle redirects
        if (response.statusCode === 302 || response.statusCode === 301) {
          console.log(`Following redirect for ${path.basename(dest)}...`);
          downloadFile(response.headers.location, dest).then(resolve).catch(reject);
          return;
        }
        reject(new Error(`Failed to get '${url}' (${response.statusCode})`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
        console.log(`Downloaded ${path.basename(dest)}`);
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => reject(err.message));
    });
  });
};

const downloadAllModels = async () => {
  console.log('Downloading face-api.js models...');
  try {
    for (const modelFile of models) {
      const url = BASE_URL + modelFile;
      const dest = path.join(DEST_DIR, modelFile);
      await downloadFile(url, dest);
    }
    console.log('All models downloaded successfully!');
  } catch (error) {
    console.error('Error downloading models:', error);
    process.exit(1);
  }
};

downloadAllModels();
