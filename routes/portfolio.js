const express = require('express');
const multer = require('multer');
// const { gfsBucket } = require("../server");
// const fs = require("fs");
const router = express.Router();
const Portfolio = require("../models/Portfolio");

// Setup multer for handling file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const cloudinary = require("../config/cloudinary");

const multiUpload = upload.fields([
  {name: 'logo', maxCount: 1},
  {name: 'singleImage', maxCount: 1},
  {name: 'multipleImages', maxCount: 10}
])

// POST route to handle portfolio form submission
// router.post('/', upload.single('singleImage'), async (req, res) => {
//     try {
//         const { type, name, title, link, description } = req.body;
//         const parsedType = JSON.parse(type);
//         const parsedLink = JSON.parse(link);

//         // const newData = {
//         //   type: parsedType,
//         //   name,
//         //   title,
//         //   link: parsedLink,
//         //   description
//         // }

//         const singleImage = {
//           data: req.file.buffer,
//           contentType: req.file.mimetype,
//           filename: req.file.originalname
//         }

//         // if (req.file) {
//         //   newData.singleImage = {
//         //     data: req.file.buffer,
//         //     contentType: req.file.mimetype,
//         //     filename: req.file.originalname
//         //   }
//         // }

//         const portfolio = new Portfolio({
//           type: parsedType,
//           name,
//           title,
//           link: parsedLink,
//           description,
//           singleImage
//         });

//         await portfolio.save();
//         res.status(201).json({ message: "Project Posted" });
//     } catch (error) {
//         console.error('Upload error:', error);
//         res.status(500).json({ error: 'Failed to post project' });
//     }
// });

// POST route to handle portfolio form submission
router.post('/', multiUpload, async (req, res) => {
    try {
        const { service, title, url, summary, description } = req.body;
        const parsedService = JSON.parse(service);

        // const logo = req.files['logo']?.[0]
        // ? {
        //       data: req.files['logo'][0].buffer,
        //       contentType: req.files['logo'][0].mimetype,
        //       filename: req.files['logo'][0].originalname
        //   }
        // : null;

        // const singleImage = req.files['singleImage']?.[0]
        // ? {
        //       data: req.files['singleImage'][0].buffer,
        //       contentType: req.files['singleImage'][0].mimetype,
        //       filename: req.files['singleImage'][0].originalname
        //   }
        // : null;

        // const multipleImages = req.files['multipleImages']?.map(file => ({
        //     data: file.buffer,
        //     contentType: file.mimetype,
        //     filename: file.originalname
        // })) || [];



        const logoFile = req.files["logo"]?.[0];
        const logoUrl = logoFile
          ? await cloudinary.uploadToCloudinary(logoFile.buffer, "portfolio/logo")
          : null;

        const singleFile = req.files["singleImage"]?.[0];
        const singleImageUrl = singleFile
          ? await cloudinary.uploadToCloudinary(singleFile.buffer, "portfolio/single")
          : null;

        const multipleFiles = req.files["multipleImages"] || [];
        const multipleImageUrls = await Promise.all(
          multipleFiles.map((file) =>
            cloudinary.uploadToCloudinary(file.buffer, "portfolio/multiple")
          )
        );

        const logo = logoFile ? {
              public_id: logoUrl.public_id,
              url: logoUrl[cloudinary.urlType],
              contentType: req.files['logo'][0].mimetype,
              filename: req.files['logo'][0].originalname
        } : null;

        const singleImage = singleFile ? {
              public_id: singleImageUrl.public_id,
              url: singleImageUrl[cloudinary.urlType],
              contentType: req.files['singleImage'][0].mimetype,
              filename: req.files['singleImage'][0].originalname
        } : null;

        const multipleImages = multipleFiles.map((file, index) => ({
            public_id: multipleImageUrls[index].public_id,
            url: multipleImageUrls[index][cloudinary.urlType],
            contentType: file.mimetype,
            filename: file.originalname
        })) || [];

        // const logoFile = req.files["logo"]?.[0];
        // const logo = logoFile
        //   ? (async () => {
        //       const result = await cloudinary.uploadToCloudinary(logoFile.buffer, "portfolio/logo");
        //       return {
        //         public_id: result.public_id,
        //         url: result.secure_url,
        //         contentType: logoFile.mimetype,
        //         filename: logoFile.originalname
        //       };
        //     })()
        //   : null;

        // const singleFile = req.files["singleImage"]?.[0];
        // const singleImage = singleFile
        //   ? (async () => {
        //       const result = await cloudinary.uploadToCloudinary(singleFile.buffer, "portfolio/single");
        //       return {
        //         public_id: result.public_id,
        //         url: result.secure_url,
        //         contentType: singleFile.mimetype,
        //         filename: singleFile.originalname
        //       };
        //     })()
        //   : null;

        // const multipleFiles = req.files["multipleImages"] || [];
        // const multipleImages = await Promise.all(
        //   multipleFiles.map(async (file) => {
        //     const result = await cloudinary.uploadToCloudinary(file.buffer, "portfolio/multiple");
        //     return {
        //       public_id: result.public_id,
        //       url: result.secure_url,
        //       contentType: file.mimetype,
        //       filename: file.originalname
        //     };
        //   })
        // );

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
      // const portfolio = await Portfolio.findOne({ title: decodeURIComponent(title) }).select('service title description multipleImages').lean();
      res.status(200).json(portfolio);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch project details' });
    }
});

// GET route to fetch single image
// router.get('/:name', async (req, res) => {
//     try {
//       const { name } = req.params;
//       const portfolio = await Portfolio.findOne({ name: decodeURIComponent(name) });
//       res.status(200).json(portfolio);
//     } catch (error) {
//       res.status(500).json({ error: 'Failed to fetch project details' });
//     }
// });

// GET route to fetch the image from the portfolio
router.get('/logo/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const portfolio = await Portfolio.findById(id, 'logo');
        if (!portfolio || !portfolio.logo) {
            return res.status(404).send('Logo not found');
        }
        res.set('Content-Type', portfolio.logo.contentType);
        res.send(portfolio.logo.data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch logo' })
    }
});

// GET route to fetch the image from the portfolio
router.get('/image/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const portfolio = await Portfolio.findById(id, 'singleImage');
    if (!portfolio || !portfolio.singleImage) {
      return res.status(404).send('Image not found');
    }
    res.set('Content-Type', portfolio.singleImage.contentType);
    res.send(portfolio.singleImage.data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch image' })
  }
});

// GET route to fetch single image from multipleImages
router.get('/image/:id/:index', async (req, res) => {
  try {
    const { id, index } = req.params;
    const portfolio = await Portfolio.findById(id, 'multipleImages');
    if (!portfolio || !portfolio.multipleImages || !portfolio.multipleImages[index]) {
      return res.status(404).send('Image not found');
    }

    const image = portfolio.multipleImages[index];
    res.set('Content-Type', image.contentType);
    res.send(image.data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch image' });
  }
});

// PUT route to update project's details by ID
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
        url: logoUrl[cloudinary.urlType],
        // data: req.files['logo'][0].buffer,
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
        url: singleImageUrl[cloudinary.urlType],
        // data: req.files['singleImage'][0].buffer,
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
        url: multipleImageUrls[index][cloudinary.urlType],
        contentType: file.mimetype,
        filename: file.originalname
      }));
      // req.files['multipleImages'].map(file => ({
      //   data: file.buffer,
      //   contentType: file.mimetype,
      //   filename: file.originalname
      // }));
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
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedPort = await Portfolio.findByIdAndDelete(id);
    
    const deletions = [];

    if (deletedPort.logo?.public_id) {
      deletions.push(cloudinary.deleteFromCloudinary(deletedPort.logo.public_id))
    }
    if (deletedPort.singleImage?.public_id) {
      deletions.push(cloudinary.deleteFromCloudinary(deletedPort.singleImage.public_id))
    }
    if (deletedPort.multipleImages?.length) {
      deletions.push(
        ...deletedPort.multipleImages.map(img =>
          cloudinary.deleteFromCloudinary(img.public_id)
        )
      );
      // await Promise.all(
      //   deletedPort.multipleImages.map(img =>
      //     cloudinary.deleteFromCloudinary(img.public_id)
      //   )
      // );
    }

    await Promise.allSettled(deletions);
    if (!deletedPort) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.status(200).json({ message: 'Project deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Project' });
  }
});

// DELETE route to remove all projects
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
    res.status(200).json({
      message: `All ${projects.length} projects and ${allPublicIds.length} images deleted Successfully!`
    });
    // res.status(200).json({ message: 'All Projects in portfolio deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Projects' });
  }
});

module.exports = router;