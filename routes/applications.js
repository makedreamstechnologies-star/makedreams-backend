const express = require('express');
const router = express.Router();
const Applications = require('../models/Applications');

// Setup multerUpload for handling file uploads in the google drive
const path = require('path');
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
const { drive, uploadToDrive } = require('../utils/uploadGoogleDrive');
// const fs = require('fs/promises');
// const createUploader = require('../utils/multerUploadResume');
// const uploadResume = createUploader();

// Setup multer for handling file uploads in mongodb atlas database
// const multer = require('multer');
// const storage = multer.memoryStorage();
// const upload = multer({ storage: storage });

// POST route to handle application form submission
// Use this method if you want to store resume in google drive
router.post('/', upload.single('resume'), async (req, res) => {
  try {
    const { full_name, email_address, phone_number, it_related, position } = req.body;

    const existingApplication = await Applications.findOne({ email_address, position }).lean();
    if (existingApplication) {
      return res.status(400).json({ error: 'You have already applied for this position.' });
    }

    const extension = path.extname(req.file.originalname);

    const newResumeName = `${full_name}_${position}_Resume${extension}`;

    const driveFileId = await uploadToDrive(req.file, newResumeName);

    const resume = {
      driveFileId,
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

// POST route to handle application form submission
// Use this method if you want to store resume in mongodb atlas database
// router.post('/', upload.single('resume'), async (req, res) => {
//   try {
//     const { full_name, email_address, phone_number, it_related, position } = req.body;

//     const existingApplication = await Applications.findOne({ email_address, position }).lean();
//     if (existingApplication) {
//       return res.status(400).json({ error: 'You have already applied for this position.' });
//     }

//     const resume = {
//       data: req.file.buffer,
//       contentType: req.file.mimetype,
//       filename: req.file.originalname
//     };

//     const application = new Applications({
//       full_name,
//       email_address,
//       phone_number,
//       it_related,
//       position,
//       resume
//     });

//     await application.save();
//     res.status(201).json({ message: 'Application Submitted Successfully!' });
//   } catch (error) {
//     console.error('Upload error:', error);
//     res.status(500).json({ error: 'Failed to submit form' });
//   }
// });

// GET route to fetch applications
router.get('/', async (req, res) => {
  try {
    const application = await Applications.find().lean();
    res.status(200).json(application);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// GET route to download/preview resume by ID
// Use this method if resumes are stored in google drive
router.get('/:id/resume', async (req, res) => {
  try {
    const application = await Applications.findById(req.params.id);
    if (!application || !application.resume || !application.resume.driveFileId) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    // Set headers before streaming
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${application.resume.filename}"`
    );
    res.setHeader('Content-Type', application.resume.contentType);

    const driveResponse = await drive.files.get(
      { fileId: application.resume.driveFileId, alt: 'media' },
      { responseType: 'stream' }
    );

    driveResponse.data.pipe(res);

    // For storing in the public folder
    // const absolutePath = path.join(
    //   process.cwd(),
    //   application.resume.path
    // );

    // res.download(
    //   absolutePath,
    //   application.resume.filename
    // );

  } catch (err) {
    console.error('Download error:', err);
    res.status(500).json({ error: 'Failed to download resume' });
  }
});

// GET route to download/preview resume by ID
// Use this method if resumes are stored in mongodb atlas database
// router.get('/:id/resume', async (req, res) => {
//   try {
//     const application = await Applications.findById(req.params.id);
//     if (!application || !application.resume || !application.resume.data) {
//       return res.status(404).json({ error: 'Resume not found' });
//     }

//     res.set({
//       'Content-Type': application.resume.contentType,
//       'Content-Disposition': `attachment; filename="${application.resume.filename}"`,
//     });

//     res.send(application.resume.data);

//   } catch (err) {
//     console.error('Download error:', err);
//     res.status(500).json({ error: 'Failed to download resume' });
//   }
// });

// DELETE route to remove a applicant by ID
// Use this method if resumes are stored in google drive
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const applicant = await Applications.findById(id);
    if (!applicant) {
      return res.status(404).json({ error: 'Applicant not found' });
    }

    if (applicant.resume?.driveFileId) {
      try {
        await drive.files.delete({
          fileId: applicant.resume.driveFileId
        });
      } catch (error) {
        if (error.code !== 404) {
          throw error;
        }
      }
    }

    await Applications.findByIdAndDelete(id);
    res.status(200).json({ message: `Applicant's Details deleted successfully` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Applicant Details' });
  }
});

// DELETE route to remove a applicant by ID
// Use this method if resumes are stored in mongodb atlas database
// router.delete('/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const deletedApplicant = await Applications.findByIdAndDelete(id);
//     if (!deletedApplicant) {
//       return res.status(404).json({ error: 'Applicant not found' });
//     }
//     res.status(200).json({ message: `Applicant's Details deleted successfully` });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete Applicant Details' });
//   }
// });

// DELETE route to remove all applicants
// Use this method if resumes are stored in google drive
router.delete('/', async (req, res) => {
  try {
    const applicants = await Applications.find();

    await Promise.all(
      applicants.map(async(applicant) =>{
        if (applicant.resume?.driveFileId) {
          try {
            await drive.files.delete({
              fileId: applicant.resume.driveFileId
            });
          } catch (error) {
            if (error.code !== 404) {
              throw error;
            }
          }
        }
      })
    );

    await Applications.deleteMany();
    res.status(200).json({ message: 'All Applicants Details deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Applicants Details' });
  }
});

// DELETE route to remove all applicants
// Use this method if resumes are stored in mongodb atlas database
// router.delete('/', async (req, res) => {
//   try {
//     await Applications.deleteMany();
//     res.status(200).json({ message: 'All Applicants Details deleted successfully' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete All Applicants Details' });
//   }
// });

module.exports = router;