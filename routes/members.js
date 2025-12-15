const express = require('express');
const multer = require('multer');
const router = express.Router();
const Members = require('../models/Members');

// Setup multer for handling file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const cloudinary = require("../config/cloudinary");

// POST route to handle member form submission
router.post('/', upload.single('profileImage'), async (req, res) => {
    try {
        const { name, designation, url } = req.body;

        // if (req.file) {
        //   newData.profileImage = {
        //     data: req.file.buffer,
        //     contentType: req.file.mimetype,
        //     filename: req.file.originalname
        //   }
        // }

        const profileImgUrl = req.file
          ? await cloudinary.uploadToCloudinary(req.file.buffer, 'team/profile_images')
          : null;

        const profileImage = req.file ? {
              public_id: profileImgUrl.public_id,
              url: profileImgUrl[cloudinary.urlType],
              contentType: req.file.mimetype,
              filename: req.file.originalname
        } : null;

        const newData = {
          name,
          designation,
          url,
          profileImage
        }

        const member = new Members(newData);

        await member.save();
        res.status(201).json({ message: 'Member added Successfully!' });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to post project' });
    }
});

// GET route to fetch members details
router.get('/', async (req, res) => {
    try {
        const member = await Members.find().lean();
        res.status(200).json(member);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch Members' })
    }
});

// GET route to fetch single member's details
router.get('/:title', async (req, res) => {
    try {
      const { title } = req.params;
      const member = await Members.findOne({ title: decodeURIComponent(title) }).lean();
      res.status(200).json(member);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch project details' });
    }
});

// GET route to fetch the member's details
router.get('/image/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const member = await Members.findById(id);
        if (!member || !member.profileImage) {
            return res.status(404).send(`Member's details not found `);
        }
        res.set('Content-Type', member.profileImage.contentType);
        res.send(member.profileImage.data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch image' })
    }
});

// PUT route to update a member's details by ID
router.put('/:id', upload.single('profileImage'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, designation, url } = req.body;

    const existingMem = await Members.findById(id).select('profileImage').lean();
    if (!existingMem) {
      return res.status(404).json({ error: 'Member not found' })
    }

    const updateData = {
      name,
      designation,
      url,
    };

    // Only add profileImage if a file is uploaded
    // if (req.file) {
    //   updateData.profileImage = {
    //     data: req.file.buffer,
    //     contentType: req.file.mimetype,
    //     filename: req.file.originalname
    //   };
    // }

    if (req.file) {
      if (existingMem.profileImage?.public_id) {
        await cloudinary.deleteFromCloudinary(existingMem.profileImage.public_id)
      }
      const profileImgUrl = await cloudinary.uploadToCloudinary(req.file.buffer, 'team/profile_images')
      updateData.profileImage = {
        public_id: profileImgUrl.public_id,
        url: profileImgUrl[cloudinary.urlType],
        contentType: req.file.mimetype,
        filename: req.file.originalname
      };
    }

    const updatedMem = await Members.findByIdAndUpdate(id, updateData, {
      new: true, // return the updated document
      runValidators: true // ensure it respects schema
    });
    if (!updatedMem) {
      return res.status(404).json({ error: 'Member not found' });
    }
    res.status(200).json({ message: `Member's details updated Successfully!`, member: updatedMem });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: `Failed to update member's details` });
  }
});

// DELETE route to remove a member by ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedMem = await Members.findByIdAndDelete(id);
    if (deletedMem.profileImage?.public_id) {
      await cloudinary.deleteFromCloudinary(deletedMem.profileImage.public_id)
    }
    if (!deletedMem) {
      return res.status(404).json({ error: 'Member not found' });
    }
    res.status(200).json({ message: `Member's details deleted Successfully!` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Member' });
  }
});

// DELETE route to remove all members details
router.delete('/', async (req, res) => {
  try {
    const member = await Members.find();
    const allPublicIds = [];
    member.forEach(curMem => {
      if (curMem.profileImage?.public_id) {
        allPublicIds.push(curMem.profileImage.public_id)
      }
    })

    await Promise.all(
      allPublicIds.map(pid => cloudinary.deleteFromCloudinary(pid))
    )
    await Members.deleteMany();
    res.status(200).json({ message: 'All Members details deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Members details' });
  }
});

module.exports = router;