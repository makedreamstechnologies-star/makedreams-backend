const express = require('express');
const router = express.Router();
const Portfolio = require("../models/Portfolio");

// Setup multerMultiFolderUpload for handling file uploads in the public folder
// const fs = require('fs/promises');
// const path = require('path');
// const createMultiUploader = require("../utils/multerMultiFolderUpload");
// const eventsUpload = createMultiUploader({
//   baseFolder: "projects",
//   fieldMap: {
//     logo: "logos",
//     singleImage: "single-image",
//     multipleImages: "multiple-images"
//   }
// });
// const multiUpload = eventsUpload.fields([
//   { name: "logo", maxCount: 1 },
//   { name: "singleImage", maxCount: 1 },
//   { name: "multipleImages", maxCount: 5 }
// ]);

// Setup multer for handling file uploads in the cloudinary
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
const multiUpload = upload.fields([
  {name: 'logo', maxCount: 1},
  {name: 'singleImage', maxCount: 1},
  {name: 'multipleImages', maxCount: 5}
])
const cloudinary = require("../config/cloudinary");

// POST route to handle portfolio form submission
// Use this method if you want to store images in public folder
// router.post('/', multiUpload, async (req, res) => {
//     try {
//         const { service, title, url, summary, description } = req.body;
//         const parsedService = JSON.parse(service);

//         const logoFile = req.files["logo"]?.[0];
//         const logo = logoFile ? {
//               path: `images/projects/logos/${logoFile.filename}`,
//               contentType: logoFile.mimetype,
//               filename: logoFile.originalname
//         } : null;

//         const singleFile = req.files["singleImage"]?.[0];
//         const singleImage = singleFile ? {
//               path: `images/projects/single-image/${singleFile.filename}`,
//               contentType: singleFile.mimetype,
//               filename: singleFile.originalname
//         } : null;

//         const multipleFiles = req.files["multipleImages"] || [];
//         const multipleImages = multipleFiles.map((file, index) => ({
//             path: `images/projects/multiple-images/${file.filename}`,
//             contentType: file.mimetype,
//             filename: file.originalname
//         })) || [];

//         const portfolio = new Portfolio({
//           service: parsedService,
//           title,
//           url,
//           summary,
//           description,
//           logo,
//           singleImage,
//           multipleImages
//         });

//         await portfolio.save();
//         res.status(201).json({ message: 'Project added Successfully!' });
//     } catch (error) {
//         console.error('Upload error:', error);
//         res.status(500).json({ error: 'Failed to post project' });
//     }
// });

// POST route to handle portfolio form submission
// Use this method if you want to store images in cloudinary
router.post('/', multiUpload, async (req, res) => {
    try {
        const { service, title, url, summary, description } = req.body;
        const parsedService = JSON.parse(service);

        const logoFile = req.files["logo"]?.[0];
        const logoUrl = logoFile
          ? await cloudinary.uploadToCloudinary(logoFile.buffer, "portfolio/logo")
          : null;
        const logo = logoFile ? {
              public_id: logoUrl.public_id,
              url: logoUrl.url,
              contentType: req.files['logo'][0].mimetype,
              filename: req.files['logo'][0].originalname
        } : null;

        const singleFile = req.files["singleImage"]?.[0];
        const singleImageUrl = singleFile
          ? await cloudinary.uploadToCloudinary(singleFile.buffer, "portfolio/single")
          : null;
        const singleImage = singleFile ? {
              public_id: singleImageUrl.public_id,
              url: singleImageUrl.url,
              contentType: req.files['singleImage'][0].mimetype,
              filename: req.files['singleImage'][0].originalname
        } : null;

        const multipleFiles = req.files["multipleImages"] || [];
        const multipleImageUrls = await Promise.all(
          multipleFiles.map((file) =>
            cloudinary.uploadToCloudinary(file.buffer, "portfolio/multiple")
          )
        );
        const multipleImages = multipleFiles.map((file, index) => ({
            public_id: multipleImageUrls[index].public_id,
            url: multipleImageUrls[index].url,
            contentType: file.mimetype,
            filename: file.originalname
        })) || [];

        const portfolio = new Portfolio({
          service: parsedService,
          title,
          url,
          summary,
          description,
          logo,
          singleImage,
          multipleImages
        });

        await portfolio.save();
        res.status(201).json({ message: 'Project added Successfully!' });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to post project' });
    }
});

// GET route to fetch portfolio
router.get('/', async (req, res) => {
    try {
        const portfolio = await Portfolio.find().select('service title url summary logo singleImage').lean();
        res.status(200).json(portfolio);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch Portfolio' })
    }
});

// GET route to fetch admin portfolio
router.get('/admin-portfolio', async (req, res) => {
    try {
        const portfolio = await Portfolio.find().lean();
        res.status(200).json(portfolio);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch Portfolio' })
    }
});

// GET route to fetch single portfolio details
router.get('/:title', async (req, res) => {
    try {
      const { title } = req.params;
      const normalized = title.replace(/\s+/g, '[- ]');
      const portfolio = await Portfolio.findOne({ title: { $regex: new RegExp(`^${normalized}$`, 'i') } }).select('service title description multipleImages').lean();
      res.status(200).json(portfolio);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch project details' });
    }
});

// PUT route to update project's details by ID
// Use this method if images are stored in public folder
// router.put('/:id', multiUpload, async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { service, title, url, summary, description } = req.body;
//     const parsedService = JSON.parse(service);

//     const existingPort = await Portfolio.findById(id).select('logo singleImage multipleImages').lean();
//     if (!existingPort) {
//       return res.status(404).json({ error: 'Project not found' })
//     }

//     const updateData = {
//       service: parsedService,
//       title,
//       url,
//       summary,
//       description,
//     };

//     const logoFile = req.files["logo"]?.[0];
//     if (logoFile) {
//       if (existingPort.logo?.path) {
//         const oldVideoPath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           existingPort.logo.path
//         );
//         try {
//           await fs.unlink(oldVideoPath);
//         } catch (error) {
//           if (error.code !== 'ENOENT') {
//             throw error
//           }
//         }
//       }
//       updateData.logo = {
//         path: `images/projects/logos/${logoFile.filename}`,
//         contentType: logoFile.mimetype,
//         filename: logoFile.originalname
//       };
//     }

//     const singleFile = req.files["singleImage"]?.[0];
//     if (singleFile) {
//       if (existingPort.singleImage?.path) {
//         const oldImagePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           existingPort.singleImage.path
//         );
//         try {
//           await fs.unlink(oldImagePath);
//         } catch (error) {
//           if (error.code !== 'ENOENT') {
//             throw error
//           }
//         }
//       }
//       updateData.singleImage = {
//         path: `images/projects/single-image/${singleFile.filename}`,
//         contentType: singleFile.mimetype,
//         filename: singleFile.originalname
//       };
//     }

//     const multipleFiles = req.files["multipleImages"];
//     if (multipleFiles) {
//       if (existingPort.multipleImages?.length) {
//         existingPort.multipleImages.map(async(curImg) => {
//           const oldImagePath = path.resolve(
//             process.cwd(),
//             'public',
//             'uploads',
//             curImg.path
//           );
//           try {
//             await fs.unlink(oldImagePath);
//           } catch (error) {
//             if (error.code !== 'ENOENT') {
//               throw error
//             }
//           }
//         })
//       }
//       updateData.multipleImages = multipleFiles.map((file, index) => ({
//         path: `images/projects/multiple-images/${file.filename}`,
//         contentType: file.mimetype,
//         filename: file.originalname
//       }));
//     }

//     const updatedPort = await Portfolio.findByIdAndUpdate(id, updateData, {
//       new: true, // return the updated document
//       runValidators: true // ensure it respects schema
//     });
//     if (!updatedPort) {
//       return res.status(404).json({ error: 'Project not found' });
//     }
//     res.status(200).json({ message: 'Project details updated Successfully!', portfolio: updatedPort });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ error: 'Failed to update project details' });
//   }
// });

// PUT route to update project's details by ID
// Use this method if images are stored in cloudinary
router.put('/:id', multiUpload, async (req, res) => {
  try {
    const { id } = req.params;
    const { service, title, url, summary, description } = req.body;
    const parsedService = JSON.parse(service);

    const existingPort = await Portfolio.findById(id).select('logo singleImage multipleImages').lean();
    if (!existingPort) {
      return res.status(404).json({ error: 'Project not found' })
    }

    const updateData = {
      service: parsedService,
      title,
      url,
      summary,
      description,
    };

    const logoFile = req.files["logo"]?.[0];
    if (logoFile) {
      if (existingPort.logo?.public_id) {
        await cloudinary.deleteFromCloudinary(existingPort.logo.public_id)
      }
      const logoUrl = logoFile
      ? await cloudinary.uploadToCloudinary(logoFile.buffer, "portfolio/logo")
      : null;
      updateData.logo = {
        public_id: logoUrl.public_id,
        url: logoUrl.url,
        contentType: req.files['logo'][0].mimetype,
        filename: req.files['logo'][0].originalname
      };
    }

    const singleFile = req.files["singleImage"]?.[0];
    if (singleFile) {
      if (existingPort.singleImage?.public_id) {
        await cloudinary.deleteFromCloudinary(existingPort.singleImage.public_id)
      }
      const singleImageUrl = singleFile
      ? await cloudinary.uploadToCloudinary(singleFile.buffer, "portfolio/single")
      : null;
      updateData.singleImage = {
        public_id: singleImageUrl.public_id,
        url: singleImageUrl.url,
        contentType: req.files['singleImage'][0].mimetype,
        filename: req.files['singleImage'][0].originalname
      };
    }

    const multipleFiles = req.files["multipleImages"];
    if (multipleFiles) {
      if (existingPort.multipleImages?.length) {
        await Promise.all(
          existingPort.multipleImages.map(img =>
            cloudinary.deleteFromCloudinary(img.public_id)
          )
        );
      }
      const multipleImageUrls = await Promise.all(
        multipleFiles.map((file) =>
          cloudinary.uploadToCloudinary(file.buffer, "portfolio/multiple")
        )
      );
      updateData.multipleImages = multipleFiles.map((file, index) => ({
        public_id: multipleImageUrls[index].public_id,
        url: multipleImageUrls[index].url,
        contentType: file.mimetype,
        filename: file.originalname
      }));
    }

    const updatedPort = await Portfolio.findByIdAndUpdate(id, updateData, {
      new: true, // return the updated document
      runValidators: true // ensure it respects schema
    });
    if (!updatedPort) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.status(200).json({ message: 'Project details updated Successfully!', portfolio: updatedPort });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update project details' });
  }
});

// DELETE route to remove project's by ID
// Use this method if images are stored in public folder
// router.delete('/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const port = await Portfolio.findById(id);
//     if (!port) {
//       return res.status(404).json({ error: 'Project not found' });
//     }
//     const deletions = [];
//     if (port.logo?.path) {
//       const absolutePath = path.resolve(
//         process.cwd(),
//         'public',
//         'uploads',
//         port.logo.path
//       );
//       deletions.push(
//         fs.unlink(absolutePath).catch(error => {
//           if (error.code !== 'ENOENT') throw error
//         })
//       )
//     }

//     if (port.singleImage?.path) {
//       const absolutePath = path.resolve(
//         process.cwd(),
//         'public',
//         'uploads',
//         port.singleImage.path
//       );
//       deletions.push(
//         fs.unlink(absolutePath).catch(error => {
//           if (error.code !== 'ENOENT') throw error
//         })
//       )
//     }

//     if (port.multipleImages?.length) {
//       port.multipleImages.forEach(curImg => {
//         if (!curImg.path) return;

//         const absolutePath = path.resolve(
//           process.cwd(),
//           "public",
//           "uploads",
//           curImg.path
//         );

//         deletions.push(
//           fs.unlink(absolutePath).catch(err => {
//             if (err.code !== "ENOENT") throw err;
//           })
//         );
//       });
//     }

//     await Promise.all(deletions);
//     await Portfolio.findByIdAndDelete(id);
//     res.status(200).json({ message: 'Project deleted Successfully!' });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ error: 'Failed to delete Project' });
//   }
// });

// DELETE route to remove project's by ID
// Use this method if images are stored in cloudinary
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const port = await Portfolio.findById(id);
    if (!port) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const deletions = [];

    if (port.logo?.public_id) {
      deletions.push(cloudinary.deleteFromCloudinary(port.logo.public_id))
    }
    if (port.singleImage?.public_id) {
      deletions.push(cloudinary.deleteFromCloudinary(port.singleImage.public_id))
    }
    if (port.multipleImages?.length) {
      deletions.push(
        ...port.multipleImages.map(img =>
          cloudinary.deleteFromCloudinary(img.public_id)
        )
      );
    }

    await Promise.allSettled(deletions);
    await Portfolio.findByIdAndDelete(id);
    res.status(200).json({ message: 'Project deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Project' });
  }
});

// DELETE route to remove all projects
// Use this method if images are stored in public folder
// router.delete('/', async (req, res) => {
//   try {
//     const portfolio = await Portfolio.find();
//     const deletions = [];

//     portfolio.forEach(curPort => {
//       if (curPort.logo?.path) {
//         const absolutePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           curPort.logo.path
//         );
//         deletions.push(
//           fs.unlink(absolutePath).catch(error => {
//             if (error.code !== 'ENOENT') throw error
//           })
//         )
//       }
//       if (curPort.singleImage?.path) {
//         const absolutePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           curPort.singleImage.path
//         );
//         deletions.push(
//           fs.unlink(absolutePath).catch(error => {
//             if (error.code !== 'ENOENT') throw error
//           })
//         )
//       }
//       if (curPort.multipleImages?.length) {
//         curPort.multipleImages.forEach(img => {
//           if (!img.path) return;

//           const absolutePath = path.resolve(
//             process.cwd(),
//             "public",
//             "uploads",
//             img.path
//           );

//           deletions.push(
//             fs.unlink(absolutePath).catch(err => {
//               if (err.code !== "ENOENT") throw err;
//             })
//           );
//         });
//       }
//     })
//     await Promise.all(deletions);
//     await Portfolio.deleteMany();
//     res.status(200).json({ message: 'All Projects deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete All Projects' });
//   }
// });

// DELETE route to remove all projects
// Use this method if images are stored in cloudinary
router.delete('/', async (req, res) => {
  try {
    const portfolio = await Portfolio.find();
    const allPublicIds = [];

    portfolio.forEach(project => {
      if (project.logo?.public_id) {
        allPublicIds.push(project.logo.public_id)
      }
      if (project.singleImage?.public_id) {
        allPublicIds.push(project.singleImage.public_id)
      }
      if (project.multipleImages?.length) {
        project.multipleImages.forEach(img => {
          if (img.public_id) allPublicIds.push(img.public_id)
        })
      }
    })

    await Promise.all(
      allPublicIds.map(pid => cloudinary.deleteFromCloudinary(pid))
    )
    await Portfolio.deleteMany();
    res.status(200).json({ message: 'All Projects deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Projects' });
  }
});

module.exports = router;