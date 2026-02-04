const express = require('express');
// const multer = require('multer');
const router = express.Router();
const fs = require('fs/promises');
const path = require('path');
const Applications = require('../models/Applications');

// Setup multer for handling file uploads
// const storage = multer.memoryStorage();
// const upload = multer({ storage: storage });

const createUploader = require('../utils/multerUploadResume');

const uploadResume = createUploader();

// POST route to handle application form submission
// router.post('/', upload.single('resume'), async (req, res) => {
router.post('/', uploadResume.single('resume'), async (req, res) => {
  try {
    const { full_name, email_address, phone_number, it_related, position } = req.body;

    // Check for existing application with same email and position
    const existingApplication = await Applications.findOne({ email_address, position }).lean();
    if (existingApplication) {
      return res.status(400).json({ error: 'You have already applied for this position.' });
    }

    // const resume = {
    //   data: req.file.buffer,
    //   contentType: req.file.mimetype,
    //   filename: req.file.originalname
    // };

    const resume = {
      path: `/public/resumes/${req.file.filename}`,
      contentType: req.file.mimetype,
      filename: req.file.originalname
    };

    const application = new Applications({
      full_name,
      email_address,
      phone_number,
      it_related,
      position,
      resume
    });

    await application.save();
    res.status(201).json({ message: 'Application Submitted Successfully!' });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to submit form' });
  }
});

// GET route to fetch applications
router.get('/', async (req, res) => {
  try {
    const application = await Applications.find().lean();
    res.status(200).json(application);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// GET route to download resume by ID
router.get('/:id/resume', async (req, res) => {
  try {
    const application = await Applications.findById(req.params.id);
    if (!application || !application.resume || !application.resume.path) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    // Use this method if resume stored in database
    // res.set({
    //   'Content-Type': application.resume.contentType,
    //   'Content-Disposition': `attachment; filename="${application.resume.filename}"`,
    // });

    // res.send(application.resume.path);

    // Use this method if resume is stored in public folder
    const absolutePath = path.join(
      process.cwd(),
      application.resume.path
    );

    res.download(
      absolutePath,
      application.resume.filename
    );

    // const absoluteLink = `${process.env.CLIENT_API_KEY}:${process.env.PORT}` + application.resume.path;

    // res.download(
    //   absoluteLink,
    //   application.resume.filename
    // );
  } catch (err) {
    console.error('Download error:', err);
    res.status(500).json({ error: 'Failed to download resume' });
  }
});

// DELETE route to remove a applicant by ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Use this method if resumes are stored in public folder
    const applicant = await Applications.findById(id);
    if (!applicant) {
      return res.status(404).json({ error: 'Applicant not found' });
    }

    if (applicant.resume?.path) {
      const absolutePath = path.join(
        process.cwd(),
        applicant.resume.path
      );
      try {
        await fs.unlink(absolutePath);
      } catch (error) {
        if (error.code !== "ENOENT") {
          throw error;
        }
      }
    }

    await Applications.findByIdAndDelete(id);
    res.status(200).json({ message: `Applicant's Details deleted successfully` });

    // Use this method if resumes are stored in database
    // const deletedApplicant = await Applications.findByIdAndDelete(id);
    // if (!deletedApplicant) {
    //   return res.status(404).json({ error: 'Applicant not found' });
    // }
    // res.status(200).json({ message: `Applicant's Details deleted successfully` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Applicant Details' });
  }
});

// DELETE route to remove all applicants
router.delete('/', async (req, res) => {
  try {
    // Use this method if resumes are stored in public folder
    const applicants = await Applications.find();

    await Promise.all(
      applicants.map(async(applicant) =>{
        const absolutePath = path.join(
          process.cwd(),
          applicant.resume.path
        )
        try {
          await fs.unlink(absolutePath);
        } catch (error) {
          if (error.code !== 'ENOENT') {
            throw error;
          }
        }
      })
    );

    await Applications.deleteMany();
    res.status(200).json({ message: 'All Applicants Details deleted successfully' });

    // Use this method if resumes are stored in database
    // await Applications.deleteMany();
    // res.status(200).json({ message: 'All Applicants Details deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Applicants Details' });
  }
});

module.exports = router;