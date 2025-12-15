const express = require('express');
const multer = require('multer');
const router = express.Router();
const Review = require('../models/Review');

// Setup multer for handling file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const cloudinary = require("../config/cloudinary");

// POST route to handle review form submission
router.post('/', upload.single('profileImage'), async (req, res) => {
  try {
    const { reviewBy, reviewText } = req.body;

    // const profileImage = {
    //   data: req.file.buffer,
    //   contentType: req.file.mimetype,
    //   filename: req.file.originalname
    // };

    const profileImgUrl = req.file
      ? await cloudinary.uploadToCloudinary(req.file.buffer, 'testimonials/profile_images')
      : null;

    const profileImage = req.file ? {
          public_id: profileImgUrl.public_id,
          url: profileImgUrl[cloudinary.urlType],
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

// GET route to fetch review image
router.get('/image/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const review = await Review.findById(id);

    if (!review || !review.profileImage) return res.status(404).send("Image not found");

    res.set('Content-Type', review.profileImage.contentType);
    res.send(review.profileImage.data);
  } catch (err) {
    res.status(500).send(err);
  }
});

// PUT route to update a review by ID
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

    // Only add profileImage if a file is uploaded
    // if (req.file) {
    //   updateData.profileImage = {
    //     data: req.file.buffer,
    //     contentType: req.file.mimetype,
    //     filename: req.file.originalname,
    //   };
    // }

    if (req.file) {
      if (existingRev.profileImage?.public_id) {
        await cloudinary.deleteFromCloudinary(existingRev.profileImage.public_id)
      }
      const profileImgUrl = await cloudinary.uploadToCloudinary(req.file.buffer, 'testimonials/profile_images')
      updateData.profileImage = {
        public_id: profileImgUrl.public_id,
        url: profileImgUrl[cloudinary.urlType],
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
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedReview = await Review.findByIdAndDelete(id);
    if (deletedReview.profileImage?.public_id) {
      await cloudinary.deleteFromCloudinary(deletedReview.profileImage.public_id)
    }
    if (!deletedReview) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.status(200).json({ message: 'Review deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

// DELETE route to remove all reviews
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