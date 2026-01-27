// const cloudinary = require("cloudinary").v2;
// const { CloudinaryStorage } = require("multer-storage-cloudinary");
// const multer = require("multer");

// // Cloudinary config
// cloudinary.config({
//   cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//   api_key: process.env.CLOUDINARY_API_KEY,
//   api_secret: process.env.CLOUDINARY_API_SECRET,
// });

// // Multer storage with Cloudinary
// const storage = new CloudinaryStorage({
//   cloudinary: cloudinary,
//   params: {
//     folder: "portfolio",
//     allowed_formats: ["jpg", "png", "jpeg", "webp"],
//   },
// });

// const upload = multer({ storage });

// module.exports = { cloudinary, upload };



const cloudinary = require("cloudinary").v2;
const streamifier = require("streamifier");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// const urlType = process.env.CLOUDINARY_LINK_TYPE;

async function uploadToCloudinary(fileBuffer, folder, resource_type = "image") {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type },
      (error, result) => {
        if (error) reject(error);
        else resolve({public_id: result.public_id, url: result.secure_url});
        // else resolve({...result, optimized_url: result.secure_url.replace('/upload/', '/upload/f_auto,q_auto/')});
      }
    );
    console.log("stream: ", stream);
    streamifier.createReadStream(fileBuffer).pipe(stream);
  });
}

async function deleteFromCloudinary(publicId, resource_type = "image") {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(publicId, {resource_type}, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });
}

// module.exports = { cloudinary, uploadToCloudinary, deleteFromCloudinary, urlType };
module.exports = { cloudinary, uploadToCloudinary, deleteFromCloudinary };