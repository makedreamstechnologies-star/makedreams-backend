const express = require('express');
const router = express.Router();
const CaseStudy = require('../models/CaseStudy');

// Setup multerUpload for handling file uploads in the public folder
// const fs = require('fs/promises');
// const path = require('path');
// const createUploader = require('../utils/multerUpload');
// const uploadCSImage = createUploader('case-studies');

// Setup multer for handling file uploads in cloudinary
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
const cloudinary = require("../config/cloudinary");

// POST route to handle caseStudy form submission
// Use this method if you want to store image in public folder
// router.post('/', uploadCSImage.single('csImage'), async (req, res) => {
//     try {
//       const { title, summary, description } = req.body;

//       const date = new Date();
//       const day = String(date.getDate()).padStart(2, '0');
//       const month = String(date.getMonth() + 1).padStart(2, '0');
//       const year = date.getFullYear();
//       const month_name = date.toLocaleString('default', { month: 'long' });

//       const csImage = req.file ? {
//         path: `images/case-studies/${req.file.filename}`,
//         contentType: req.file.mimetype,
//         filename: req.file.originalname
//       } : null;

//       const newData = {
//         title,
//         createdOn: `${day}.${month}.${year}`,
//         createdDate: day,
//         createdMonth: month_name,
//         summary,
//         csImage,
//         description
//       }      

//       const caseStudy = new CaseStudy(newData);
//       await caseStudy.save();
//       res.status(201).json({ message: "Case Study added Successfully!" });
//     } catch (error) {
//         console.error('Upload error:', error);
//         res.status(500).json({ error: 'Failed to post project' });
//     }
// });

// POST route to handle caseStudy form submission
// Use this method if you want to store image in cloudinary
router.post('/', upload.single('csImage'), async (req, res) => {
    try {
      const { title, summary, description } = req.body;

      const date = new Date();
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const month_name = date.toLocaleString('default', { month: 'long' });

      const csImgUrl = req.file
        ? await cloudinary.uploadToCloudinary(req.file.buffer, 'case_study/images')
        : null;

      const csImage = req.file ? {
        public_id: csImgUrl.public_id,
        url: csImgUrl.url,
        contentType: req.file.mimetype,
        filename: req.file.originalname
      } : null

      const newData = {
        title,
        createdOn: `${day}.${month}.${year}`,
        createdDate: day,
        createdMonth: month_name,
        summary,
        csImage,
        description
      }      

      const caseStudy = new CaseStudy(newData);
      await caseStudy.save();
      res.status(201).json({ message: "Case Study added Successfully!" });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to post project' });
    }
});

// GET route to fetch case studies details
router.get('/', async (req, res) => {
    try {
        const caseStudy = await CaseStudy.find().select('title summary createdDate createdMonth csImage').sort({ _id: -1 }).lean();
        res.status(200).json(caseStudy);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch Case Studies details' })
    }
});

// GET route to fetch admin case studies details
router.get('/admin-case-studies', async (req, res) => {
    try {
        const caseStudy = await CaseStudy.find().lean();
        res.status(200).json(caseStudy);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch Case Studies details' })
    }
});

// GET route to fetch single case study's details
router.get('/:title', async (req, res) => {
    try {
      const { title } = req.params;
      const caseStudy = await CaseStudy.findOne({ title: decodeURIComponent(title) }).select('title description createdOn csImage').lean();
      res.status(200).json(caseStudy);
    } catch (error) {
      res.status(500).json({ error: `Failed to fetch case study's details` });
    }
});

// PUT route to update a case study's details by ID
// Use this method if image is stored in public folder
// router.put('/:id', uploadCSImage.single('csImage'), async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { title, summary, description } = req.body;
    
//     const existingCS = await CaseStudy.findById(id).select('csImage').lean();
//     if (!existingCS) {
//       return res.status(404).json({ error: 'Case Study not found' })
//     }

//     const date = new Date();
//     const day = String(date.getDate()).padStart(2, '0');
//     const month = String(date.getMonth() + 1).padStart(2, '0');
//     const year = date.getFullYear();
//     const month_name = date.toLocaleString('default', { month: 'long' });

//     const updateData = {
//       title,
//       createdOn: `${day}.${month}.${year}`,
//       createdDate: day,
//       createdMonth: month_name,
//       summary,
//       description
//     }

//     if (req.file) {
//       if (existingCS.csImage?.path) {
//         const oldImagePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           existingCS.csImage.path
//         );
//         try {
//           await fs.unlink(oldImagePath);
//         } catch (error) {
//           if (error.code !== 'ENOENT') {
//             throw error
//           }
//         }
//       }
//       updateData.csImage = {
//         path: `images/case-studies/${req.file.filename}`,
//         contentType: req.file.mimetype,
//         filename: req.file.originalname
//       };
//     }

//     const updatedCS = await CaseStudy.findByIdAndUpdate(id, updateData, {
//       new: true, // return the updated document
//       runValidators: true // ensure it respects schema
//     });
//     if (!updatedCS) {
//       return res.status(404).json({ error: 'Case Study not found' });
//     }
//     res.status(200).json({ message: `Case Study updated Successfully!`, caseStudy: updatedCS });
//   } catch (error) {
//     res.status(500).json({ error: `Failed to update case study's details` });
//   }
// });

// PUT route to update a case study's details by ID
// Use this method if image is stored in cloudinary
router.put('/:id', upload.single('csImage'), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, summary, description } = req.body;
    
    const existingCS = await CaseStudy.findById(id).select('csImage').lean();
    if (!existingCS) {
      return res.status(404).json({ error: 'Case Study not found' })
    }

    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const month_name = date.toLocaleString('default', { month: 'long' });

    const updateData = {
      title,
      createdOn: `${day}.${month}.${year}`,
      createdDate: day,
      createdMonth: month_name,
      summary,
      description
    }

    if (req.file) {
      if (existingCS.csImage?.public_id) {
        await cloudinary.deleteFromCloudinary(existingCS.csImage.public_id)
      }
      const csImgUrl = await cloudinary.uploadToCloudinary(req.file.buffer, 'case_study/images')
      updateData.csImage = {
        public_id: csImgUrl.public_id,
        url: csImgUrl.url,
        contentType: req.file.mimetype,
        filename: req.file.originalname
      }
    }

    const updatedCS = await CaseStudy.findByIdAndUpdate(id, updateData, {
      new: true, // return the updated document
      runValidators: true // ensure it respects schema
    });
    if (!updatedCS) {
      return res.status(404).json({ error: 'Case Study not found' });
    }
    res.status(200).json({ message: `Case Study updated Successfully!`, caseStudy: updatedCS });
  } catch (error) {
    res.status(500).json({ error: `Failed to update case study's details` });
  }
});

// DELETE route to remove a caseStudy by ID
// Use this method if image is stored in public folder
// router.delete('/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const cs = await CaseStudy.findById(id).lean();
//     if (!cs) {
//       return res.status(404).json({ error: 'Case Study not found' });
//     }

//     if (cs.csImage?.path) {
//       const absolutePath = path.resolve(
//         process.cwd(),
//         'public',
//         'uploads',
//         cs.csImage.path
//       );
//       try {
//         await fs.unlink(absolutePath);
//       } catch (error) {
//         if (error.code !== 'ENOENT') {
//           throw error
//         }
//       }
//     }
//     await CaseStudy.findByIdAndDelete(id);
//     res.status(200).json({ message: 'Case Study deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete Case Study' });
//   }
// });

// DELETE route to remove a caseStudy by ID
// Use this method if image is stored in cloudinary
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const cs = await CaseStudy.findById(id).lean();
    if (!cs) {
      return res.status(404).json({ error: 'Case Study not found' });
    }

    if (cs.csImage?.public_id) {
      try {
        await cloudinary.deleteFromCloudinary(cs.csImage.public_id)
      } catch (error) {
        return res.status(500).json({ error: 'Failed to delete Case Study' });
      }
    }

    await CaseStudy.findByIdAndDelete(id);
    res.status(200).json({ message: 'Case Study deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Case Study' });
  }
});


// DELETE route to remove all case studies details
// Use this method if image is stored in public folder
// router.delete('/', async (req, res) => {
//   try {
//     const cs = await CaseStudy.find().select('csImage').lean();

//     await Promise.all(
//       cs.map(async(curCS)=>{
//         const absolutePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           curCS.csImage.path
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

//     await CaseStudy.deleteMany();
//     res.status(200).json({ message: 'All Case Studies deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete All Case Studies' });
//   }
// });

// DELETE route to remove all case studies details
// Use this method if image is stored in cloudinary
router.delete('/', async (req, res) => {
  try {
    const cs = await CaseStudy.find().select('csImage').lean();
    const allPublicIds = [];
    cs.forEach(curCS => {
      if (curCS.csImage?.public_id) {
        allPublicIds.push(curCS.csImage.public_id)
      }
    })

    await Promise.all(
      allPublicIds.map(pid => cloudinary.deleteFromCloudinary(pid))
    )
    await CaseStudy.deleteMany();
    res.status(200).json({ message: 'All Case Studies deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Case Studies' });
  }
});

module.exports = router;