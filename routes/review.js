const express = require('express');
const router = express.Router();
const Review = require('../models/Review');

// Setup multerUpload for handling file uploads in the public folder
// const fs = require('fs/promises');
// const path = require('path');
// const createUploader = require('../utils/multerUpload');
// const uploadRevImage = createUploader('testimonials');

// Setup multer for handling file uploads
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
const cloudinary = require("../config/cloudinary");

// POST route to handle review form submission
// Use this method if you want to store image in public folder
// router.post('/', uploadRevImage.single('profileImage'), async (req, res) => {
//   try {
//     const { reviewBy, reviewText } = req.body;

//     const profileImage = req.file ? {
//       path: `images/testimonials/${req.file.filename}`,
//       contentType: req.file.mimetype,
//       filename: req.file.originalname
//     } : null;

//     const review = new Review({
//       reviewBy,
//       reviewText,
//       profileImage
//     });

//     await review.save();
//     res.status(201).json({ message: 'Review added Successfully!' });
//   } catch (error) {
//     console.error('Upload error:', error);
//     res.status(500).json({ error: 'Failed to publish review' });
//   }
// });

// POST route to handle review form submission
// Use this method if you want to store image in cloudinary
router.post('/', upload.single('profileImage'), async (req, res) => {
  try {
    const { reviewBy, reviewText } = req.body;

    const profileImgUrl = req.file
      ? await cloudinary.uploadToCloudinary(req.file.buffer, 'testimonials/profile_images')
      : null;

    const profileImage = req.file ? {
          public_id: profileImgUrl.public_id,
          url: profileImgUrl.url,
          contentType: req.file.mimetype,
          filename: req.file.originalname
    } : null;

    const review = new Review({
      reviewBy,
      reviewText,
      profileImage
    });

    await review.save();
    res.status(201).json({ message: 'Review added Successfully!' });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to publish review' });
  }
});

// GET route to fetch review details
router.get('/', async (req, res) => {
    try {
      const reviews = await Review.find().select('reviewBy reviewText profileImage').lean();
      res.status(200).json(reviews);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch reviews' });
    }
});

// GET route to fetch admin review details
router.get('/admin-review', async (req, res) => {
    try {
      const reviews = await Review.find().lean();
      res.status(200).json(reviews);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch reviews' });
    }
});

// PUT route to update a review by ID
// Use this method if image is stored in public folder
// router.put('/:id', uploadRevImage.single('profileImage'), async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { reviewBy, reviewText } = req.body;

//     const existingRev = await Review.findById(id).select('profileImage').lean();
//     if (!existingRev) {
//       return res.status(404).json({ error: 'Review not found' })
//     }

//     const updateData = {
//       reviewBy,
//       reviewText,
//     };

//     if (req.file) {
//       if (existingRev.profileImage?.path) {
//         const oldImagePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           existingRev.profileImage.path
//         );
//         try {
//           await fs.unlink(oldImagePath);
//         } catch (error) {
//           if (error.code !== 'ENOENT') {
//             throw error
//           }
//         }
//       }
//       updateData.profileImage = {
//         path: `images/testimonials/${req.file.filename}`,
//         contentType: req.file.mimetype,
//         filename: req.file.originalname
//       };
//     }

//     const updatedReview = await Review.findByIdAndUpdate(id, updateData, {
//       new: true, // return the updated document
//       runValidators: true // ensure it respects schema
//     });
//     if (!updatedReview) {
//       return res.status(404).json({ error: 'Review not found' });
//     }
//     res.status(200).json({ message: 'Review updated Successfully!', review: updatedReview });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to update review' });
//   }
// });

// PUT route to update a review by ID
// Use this method if image is stored in cloudinary
router.put('/:id', upload.single('profileImage'), async (req, res) => {
  try {
    const { id } = req.params;
    const { reviewBy, reviewText } = req.body;

    const existingRev = await Review.findById(id).select('profileImage').lean();
    if (!existingRev) {
      return res.status(404).json({ error: 'Review not found' })
    }

    const updateData = {
      reviewBy,
      reviewText,
    };

    if (req.file) {
      if (existingRev.profileImage?.public_id) {
        await cloudinary.deleteFromCloudinary(existingRev.profileImage.public_id)
      }
      const profileImgUrl = await cloudinary.uploadToCloudinary(req.file.buffer, 'testimonials/profile_images')
      updateData.profileImage = {
        public_id: profileImgUrl.public_id,
        url: profileImgUrl.url,
        contentType: req.file.mimetype,
        filename: req.file.originalname
      };
    }

    const updatedReview = await Review.findByIdAndUpdate(id, updateData, {
      new: true, // return the updated document
      runValidators: true // ensure it respects schema
    });
    if (!updatedReview) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.status(200).json({ message: 'Review updated Successfully!', review: updatedReview });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update review' });
  }
});

// DELETE route to remove a review by ID
// Use this method if image is stored in public folder
// router.delete('/:id', async (req, res) => {
//   try {
//     const { id } = req.params;

//     const review = await Review.findById(id);
//     if (!review) {
//       return res.status(404).json({ error: 'Review not found' });
//     }

//     if (review.profileImage?.path) {
//       const absolutePath = path.resolve(
//         process.cwd(),
//         'public',
//         'uploads',
//         review.profileImage.path
//       );
//       try {
//         await fs.unlink(absolutePath);
//       } catch (error) {
//         if (error.code !== 'ENOENT') {
//           throw error
//         }
//       }
//     }
//     await Review.findByIdAndDelete(id);
//     res.status(200).json({ message: 'Review deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete review' });
//   }
// });

// DELETE route to remove a review by ID
// Use this method if image is stored in cloudinary
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    if (review.profileImage?.public_id) {
      await cloudinary.deleteFromCloudinary(review.profileImage.public_id)
    }
    await Review.findByIdAndDelete(id);
    res.status(200).json({ message: 'Review deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

// DELETE route to remove all reviews
// Use this method if image is stored in public folder
// router.delete('/', async (req, res) => {
//   try {
//     const review = await Review.find();

//     await Promise.all(
//       review.map(async(curRev)=>{
//         const absolutePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           curRev.profileImage.path
//         );
//         try {
//           await fs.unlink(absolutePath);
//         } catch (error) {
//           if (error.code !== 'ENOENT') {
//             throw error
//           }
//         }
//       })
//     );

//     await Review.deleteMany();
//     res.status(200).json({ message: 'All Reviews deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete All Reviews' });
//   }
// });

// DELETE route to remove all reviews
// Use this method if image is stored in cloudinary
router.delete('/', async (req, res) => {
  try {
    const review = await Review.find();

    const allPublicIds = [];
    review.forEach(curRev => {
      if (curRev.profileImage?.public_id) {
        allPublicIds.push(curRev.profileImage.public_id)
      }
    })

    await Promise.all(
      allPublicIds.map(pid => cloudinary.deleteFromCloudinary(pid))
    )

    await Review.deleteMany();
    res.status(200).json({ message: 'All Reviews deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Reviews' });
  }
});

module.exports = router;