const express = require('express');
const multer = require('multer');
const router = express.Router();
const DraftBlog = require('../models/DraftBlog');

// Setup multer for handling file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

//Setup for Santizing the code
const { JSDOM } = require('jsdom');
const createDOMPurify = require('dompurify');

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

// POST route to handle draftBlog form submission
router.post('/', upload.single('blog_image'), async (req, res) => {
  try {
    const { title, full_name, summary, description } = req.body;

    // Sanitize description before saving
    const cleanDescription = DOMPurify.sanitize(description);

    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const month_name = date.toLocaleString('default', { month: 'long' });

    const newData = {
      title,
      full_name,
      createdOn: `${day}.${month}.${year}`,
      createdDate: day,
      createdMonth: month_name,
      summary,
      description: cleanDescription,
    }

    if (req.file) {
      newData.blog_image = {
        data: req.file.buffer,
        contentType: req.file.mimetype,
        filename: req.file.originalname
      };
    }

    const draftBlog = new DraftBlog(newData);

    await draftBlog.save();
    res.status(201).json({ message: 'Draft Saved' , id: draftBlog._id});
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to save draft' });
  }
});

// GET route to fetch draftBlog details
router.get('/', async (req, res) => {
    try {
      const draftBlogs = await DraftBlog.find();
      res.status(200).json(draftBlogs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch draft blogs' });
    }
});

// GET route to fetch single draftBlog details
router.get('/:title', async (req, res) => {
    try {
      const { title } = req.params;
      const draftBlog = await DraftBlog.findOne({ title: decodeURIComponent(title) });
      res.status(200).json(draftBlog);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch draft blog' });
    }
});

// GET route to fetch draftBlog image
router.get('/image/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const draftBlog = await DraftBlog.findById(id);
    if (!draftBlog || !draftBlog.blog_image) return res.status(404).send("Image not found");

    res.set('Content-Type', draftBlog.blog_image.contentType);
    res.send(draftBlog.blog_image.data);
  } catch (err) {
    res.status(500).send(err);
  }
});

// PUT route to update a draft blog by ID
router.put('/:id', upload.single('blog_image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, full_name, summary, description } = req.body;
    
    // Sanitize description before saving
    const cleanDescription = DOMPurify.sanitize(description);

    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const month_name = date.toLocaleString('default', { month: 'long' });

    const updateData = {
      title,
      full_name,
      createdOn: `${day}.${month}.${year}`,
      createdDate: day,
      createdMonth: month_name,
      summary,
      description: cleanDescription,
    };

    // Only add blog_image if a file is uploaded
    if (req.file) {
      updateData.blog_image = {
        data: req.file.buffer,
        contentType: req.file.mimetype,
        filename: req.file.originalname,
      };
    }

    const updatedBlog = await DraftBlog.findByIdAndUpdate(id, updateData, {
      new: true, // return the updated document
      runValidators: true // ensure it respects schema
    });

    if (!updatedBlog) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    res.status(200).json({ message: 'Draft updated', draftBlog: updatedBlog });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update draft blog' });
  }
});

// DELETE route to remove a draft blog by ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedBlog = await DraftBlog.findByIdAndDelete(id);
    if (!deletedBlog) {
      return res.status(404).json({ error: 'Draft not found' });
    }
    res.status(200).json({ message: 'Draft deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete draft blog' });
  }
});

// DELETE route to remove all draft blogs
router.delete('/', async (req, res) => {
  try {
    await DraftBlog.deleteMany();
    res.status(200).json({ message: 'All Drafts deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Drafts' });
  }
});

module.exports = router;