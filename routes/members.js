const express = require('express');
const router = express.Router();
const Members = require('../models/Members');

// Setup multerUpload for handling file uploads in the public folder
// const fs = require('fs/promises');
// const path = require('path');
// const createUploader = require('../utils/multerUpload');
// const uploadTeamImage = createUploader('team');

// Setup multer for handling file uploads in the cloudinary
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
const cloudinary = require("../config/cloudinary");

// POST route to handle member form submission
// Use this method if you want to store image in public folder
// router.post('/', uploadTeamImage.single('profileImage'), async (req, res) => {
//     try {
//         const { name, designation } = req.body;

//         const profileImage = req.file ? {
//           path: `images/team/${req.file.filename}`,
//           contentType: req.file.mimetype,
//           filename: req.file.originalname
//         } : null;

//         const newData = {
//           name,
//           designation,
//           profileImage
//         }
//         const member = new Members(newData);

//         await member.save();
//         res.status(201).json({ message: 'Member added Successfully!' });
//     } catch (error) {
//         console.error('Upload error:', error);
//         res.status(500).json({ error: 'Failed to post project' });
//     }
// });

// POST route to handle member form submission
// Use this method if you want to store image in cloudinary
router.post('/', upload.single('profileImage'), async (req, res) => {
    try {
        const { name, designation } = req.body;

        const profileImgUrl = req.file
          ? await cloudinary.uploadToCloudinary(req.file.buffer, 'team/profile_images')
          : null;

        const profileImage = req.file ? {
              public_id: profileImgUrl.public_id,
              url: profileImgUrl.url,
              contentType: req.file.mimetype,
              filename: req.file.originalname
        } : null;

        const newData = {
          name,
          designation,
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

// PUT route to update a member's details by ID
// Use this method if image is stored in public folder
// router.put('/:id', uploadTeamImage.single('profileImage'), async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { name, designation } = req.body;

//     const existingMem = await Members.findById(id).select('profileImage').lean();
//     if (!existingMem) {
//       return res.status(404).json({ error: 'Member not found' })
//     }

//     const updateData = {
//       name,
//       designation,
//     };

//     if (req.file) {
//       if (existingMem.profileImage?.path) {
//         const oldImagePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           existingMem.profileImage.path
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
//         path: `images/team/${req.file.filename}`,
//         contentType: req.file.mimetype,
//         filename: req.file.originalname
//       };
//     }

//     const updatedMem = await Members.findByIdAndUpdate(id, updateData, {
//       new: true, // return the updated document
//       runValidators: true // ensure it respects schema
//     });
//     if (!updatedMem) {
//       return res.status(404).json({ error: 'Member not found' });
//     }
//     res.status(200).json({ message: `Member's details updated Successfully!`, member: updatedMem });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ error: `Failed to update member's details` });
//   }
// });

// PUT route to update a member's details by ID
// Use this method if image is stored in cloudinary
router.put('/:id', upload.single('profileImage'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, designation } = req.body;

    const existingMem = await Members.findById(id).select('profileImage').lean();
    if (!existingMem) {
      return res.status(404).json({ error: 'Member not found' })
    }

    const updateData = {
      name,
      designation,
    };

    if (req.file) {
      if (existingMem.profileImage?.public_id) {
        await cloudinary.deleteFromCloudinary(existingMem.profileImage.public_id)
      }
      const profileImgUrl = await cloudinary.uploadToCloudinary(req.file.buffer, 'team/profile_images')
      updateData.profileImage = {
        public_id: profileImgUrl.public_id,
        url: profileImgUrl.url,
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
// Use this method if image is stored in public folder
// router.delete('/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const member = await Members.findById(id).lean();
//     if (!member) {
//       return res.status(404).json({ error: 'Member not found' });
//     }

//     if (member.profileImage?.path) {
//       const absolutePath = path.resolve(
//         process.cwd(),
//         'public',
//         'uploads',
//         member.profileImage.path
//       );
//       try {
//         await fs.unlink(absolutePath);
//       } catch (error) {
//         if (error.code !== 'ENOENT') {
//           throw error
//         }
//       }
//     }
//     await Members.findByIdAndDelete(id);
//     res.status(200).json({ message: `Member's details deleted Successfully!` });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete Member' });
//   }
// });

// DELETE route to remove a member by ID
// Use this method if image is stored in cloudinary
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const member = await Members.findById(id).lean();
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    if (member.profileImage?.public_id) {
      await cloudinary.deleteFromCloudinary(member.profileImage.public_id)
    }
    await Members.findByIdAndDelete(id);
    res.status(200).json({ message: `Member's details deleted Successfully!` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Member' });
  }
});

// DELETE route to remove all members details
// Use this method if image is stored in public folder
// router.delete('/', async (req, res) => {
//   try {
//     const members = await Members.find();

//     await Promise.all(
//       members.map(async(curMem)=>{
//         const absolutePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           curMem.profileImage.path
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
//     await Members.deleteMany();
//     res.status(200).json({ message: 'All Members details deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete All Members details' });
//   }
// });

// DELETE route to remove all members details
// Use this method if image is stored in cloudinary
router.delete('/', async (req, res) => {
  try {
    const members = await Members.find();
    const allPublicIds = [];
    members.forEach(curMem => {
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