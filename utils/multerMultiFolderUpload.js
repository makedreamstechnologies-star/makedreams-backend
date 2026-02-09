const multer = require("multer");
const path = require("path");
const fs = require("fs");

function createMultiUploader({ baseFolder, fieldMap }) {
    const BASE_DIR = path.join(
        process.cwd(),
        "public",
        "uploads",
        "images",
        baseFolder
    );

    const storage = multer.diskStorage({
        destination: (req, file, cb) => {
        const subFolder = fieldMap[file.fieldname];

        if (!subFolder) {
            return cb(new Error(`Invalid field name: ${file.fieldname}`));
        }

        const uploadDir = path.join(BASE_DIR, subFolder);

        // Ensure directory exists
        fs.mkdirSync(uploadDir, { recursive: true });

        cb(null, uploadDir);
        },

        filename: (req, file, cb) => {
        const uniqueName =
            Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueName + path.extname(file.originalname));
        }
    });

    return multer({ storage });
}

module.exports = createMultiUploader;