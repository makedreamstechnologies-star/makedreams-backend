const express = require('express');
const router = express.Router();
const BlogPosting = require('../models/BlogPosting');
const verifyCaptcha = require('../utils/verifyCaptcha');
const brevo = require('@getbrevo/brevo');

// Setup multerUpload for handling file uploads in the public folder
// const fs = require('fs/promises');
// const path = require('path');
// const createUploader = require('../utils/multerUpload');
// const uploadBlogImage = createUploader('blog');

// Setup multer for handling file uploads in cloudinary
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
const cloudinary = require("../config/cloudinary");

// POST route to handle blog form submission
// Use this method if you want to store image in public folder
// router.post('/', uploadBlogImage.single('blog_image'), async (req, res) => {
//   try {
//     const { title, full_name, summary, description, status } = req.body;

//     const date = new Date();
//     const day = String(date.getDate()).padStart(2, '0');
//     const month = String(date.getMonth() + 1).padStart(2, '0');
//     const year = date.getFullYear();
//     const month_name = date.toLocaleString('default', { month: 'long' });

//     const blog_image = req.file ? {
//       path: `/images/blog/${req.file.filename}`,
//       contentType: req.file.mimetype,
//       filename: req.file.originalname
//     } : null;

//     const newData = {
//       title,
//       full_name,
//       createdOn: `${day}.${month}.${year}`,
//       createdDate: day,
//       createdMonth: month_name,
//       summary,
//       description,
//       blog_image,
//       status,
//     }

//     const blog = new BlogPosting(newData);
//     await blog.save();
//     res.status(201).json({ message: 'Blog Added Successfully!' });
//   } catch (error) {
//     console.error('Upload error:', error);
//     res.status(500).json({ error: 'Failed to publish blog' });
//   }
// });

// POST route to handle blog form submission
// Use this method if you want to store image in cloudinary
// router.post('/', upload.single('blog_image'), async (req, res) => {
//   try {
//     const { title, full_name, summary, description, status } = req.body;

//     const date = new Date();
//     const day = String(date.getDate()).padStart(2, '0');
//     const month = String(date.getMonth() + 1).padStart(2, '0');
//     const year = date.getFullYear();
//     const month_name = date.toLocaleString('default', { month: 'long' });

//     const blogImageUrl = req.file
//       ? await cloudinary.uploadToCloudinary(req.file.buffer, "blog/images")
//       : null;

//     const blog_image = req.file ? {
//           public_id: blogImageUrl.public_id,
//           url: blogImageUrl.url,
//           contentType: req.file.mimetype,
//           filename: req.file.originalname
//     } : null;

//     const newData = {
//       title,
//       full_name,
//       createdOn: `${day}.${month}.${year}`,
//       createdDate: day,
//       createdMonth: month_name,
//       summary,
//       description,
//       blog_image,
//       status,
//     }

//     const blog = new BlogPosting(newData);
//     await blog.save();
//     res.status(201).json({ message: 'Blog Added Successfully!' });
//   } catch (error) {
//     console.error('Upload error:', error);
//     res.status(500).json({ error: 'Failed to publish blog' });
//   }
// });

// GET route to fetch blog details
router.get('/', async (req, res) => {
    try {
      const blogs = await BlogPosting.aggregate([
        { $match: { status: 1 } },
        {
          $project: {
            title: 1,
            full_name: 1,
            summary: 1,
            createdDate: 1,
            createdMonth: 1,
            blog_image: 1,
            commentsCount: { $size: "$comments" }
          }
        },
        { $sort: {_id: -1}},
      ]);
      res.status(200).json(blogs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch blogs' });
    }
});

// GET route to fetch admin blog details
router.get('/admin-blog', async (req, res) => {
    try {
      const blogs = await BlogPosting.find().lean();
      res.status(200).json(blogs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch blogs' });
    }
});

// GET route to fetch admin blog comments details
router.get('/admin-blog-comm', async (req, res) => {
    try {
      const blogs = await BlogPosting.find().select('title comments').lean();
      res.status(200).json(blogs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch blogs comments' });
    }
});

// GET route to fetch single blog details
router.get('/:title', async (req, res) => {
    try {
      const { title } = req.params;
      const blog = await BlogPosting.findOne({ title: decodeURIComponent(title) }).select('title full_name description createdOn blog_image').lean();
      res.status(200).json(blog);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch blog' });
    }
});

// GET route to fetch blog image
router.get('/image/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const blog = await BlogPosting.findById(id, 'blog_image');

    if (!blog || !blog.blog_image) return res.status(404).send("Image not found");

    res.set('Content-Type', blog.blog_image.contentType);
    res.send(blog.blog_image.data);
  } catch (err) {
    res.status(500).send(err);
  }
});

// PUT route to update a blog by ID
// Use this method if image is stored in public folder
// router.put('/:id', uploadBlogImage.single('blog_image'), async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { title, full_name, summary, description, status } = req.body;

//     const existingBlog = await BlogPosting.findById(id).select('blog_image').lean();
//     if (!existingBlog) {
//       return res.status(404).json({ error: 'Blog not found' })
//     }

//     const date = new Date();
//     const day = String(date.getDate()).padStart(2, '0');
//     const month = String(date.getMonth() + 1).padStart(2, '0');
//     const year = date.getFullYear();
//     const month_name = date.toLocaleString('default', { month: 'long' });

//     const updateData = {
//       title,
//       full_name,
//       createdOn: `${day}.${month}.${year}`,
//       createdDate: day,
//       createdMonth: month_name,
//       summary,
//       description,
//       status,
//     };

//     if (req.file) {
//       if (existingBlog.blog_image?.path) {
//         const oldImagePath = path.resolve(
//           process.cwd(),
//           'public',
//           existingBlog.blog_image.path.replace('/images/', 'images/')
//         );
//         try {
//           await fs.unlink(oldImagePath);
//         } catch (error) {
//           if (error.code !== 'ENOENT') {
//             throw error
//           }
//         }
//       }
//       updateData.blog_image = {
//         path: `/images/blog/${req.file.filename}`,
//         contentType: req.file.mimetype,
//         filename: req.file.originalname
//       };
//     }

//     const updatedBlog = await BlogPosting.findByIdAndUpdate(id, updateData, {
//       new: true, // return the updated document
//       runValidators: true // ensure it respects schema
//     });
//     if (!updatedBlog) {
//       return res.status(404).json({ error: 'Blog not found' });
//     }
//     res.status(200).json({ message: 'Blog updated Successfully!', blog: updatedBlog });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ error: 'Failed to update blog' });
//   }
// });

// PUT route to update a blog by ID
// Use this method if image is stored in cloudinary
router.put('/:id', upload.single('blog_image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, full_name, summary, description, status } = req.body;

    const existingBlog = await BlogPosting.findById(id).select('blog_image').lean();
    if (!existingBlog) {
      return res.status(404).json({ error: 'Blog not found' })
    }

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
      description,
      status,
    };

    if (req.file) {
      if (existingBlog.blog_image?.public_id) {
        await cloudinary.deleteFromCloudinary(existingBlog.blog_image.public_id)
      }
      const blogImageUrl = await cloudinary.uploadToCloudinary(req.file.buffer, 'blog/images')
      updateData.blog_image = {
        public_id: blogImageUrl.public_id,
        url: blogImageUrl.url,
        contentType: req.file.mimetype,
        filename: req.file.originalname
      };
    }

    const updatedBlog = await BlogPosting.findByIdAndUpdate(id, updateData, {
      new: true, // return the updated document
      runValidators: true // ensure it respects schema
    });
    if (!updatedBlog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    res.status(200).json({ message: 'Blog updated Successfully!', blog: updatedBlog });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update blog' });
  }
});

// PATCH route to update status for the blog by ID
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updatedData = req.body;
    const updatedBlog = await BlogPosting.findByIdAndUpdate(id, updatedData);
    if (!updatedBlog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    res.status(200).json({ message: 'Blog Status updated', blog: {$set:updatedBlog} });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update blog status' });
  }
});

// DELETE route to remove a blog by ID
// Use this method if image is stored in public folder
// router.delete('/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const blog = await BlogPosting.findById(id).lean();
//     if (!blog) {
//       return res.status(404).json({ error: 'Blog not found' });
//     }

//     if (blog.blog_image?.path) {
//       const absolutePath = path.resolve(
//         process.cwd(),
//         'public',
//         blog.blog_image.path.replace('/images/', 'images/')
//       );
//       try {
//         await fs.unlink(absolutePath);
//       } catch (error) {
//         if (error.code !== 'ENOENT') {
//           throw error
//         }
//       }
//     }
//     await BlogPosting.findByIdAndDelete(id);
//     res.status(200).json({ message: 'Blog deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete blog' });
//   }
// });

// DELETE route to remove a blog by ID
// Use this method if image is stored in cloudinary
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const blog = await BlogPosting.findById(id).lean();
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    if (blog.blog_image?.public_id) {
      try {
        await cloudinary.deleteFromCloudinary(blog.blog_image.public_id)
      } catch (error) {
        return res.status(500).json({ error: 'Failed to delete blog' });
      }
    }
    await BlogPosting.findByIdAndDelete(id);
    res.status(200).json({ message: 'Blog deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete blog' });
  }
});

// DELETE route to remove all blogs
// Use this method if images are stored in public folder
// router.delete('/', async (req, res) => {
//   try {
//     const blogs = await BlogPosting.find().select('blog_image').lean();

//     await Promise.all(
//       blogs.map(async(blog)=>{
//         const absolutePath = path.resolve(
//           process.cwd(),
//           'public',
//           blog.blog_image.path.replace('/images/', 'images/')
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

//     await BlogPosting.deleteMany();
//     res.status(200).json({ message: 'All Blogs deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete All Blogs' });
//   }
// });

// DELETE route to remove all blogs
// Use this method if images are stored in cloudinary
router.delete('/', async (req, res) => {
  try {
    const blog = await BlogPosting.find().select('blog_image').lean();
    const allPublicIds = [];
    blog.forEach(curBlog => {
      if (curBlog.blog_image?.public_id) {
        allPublicIds.push(curBlog.blog_image.public_id)
      }
    })

    await Promise.all(
      allPublicIds.map(pid => cloudinary.deleteFromCloudinary(pid))
    )

    await BlogPosting.deleteMany();
    res.status(200).json({ message: 'All Blogs deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Blogs' });
  }
});

//POST route to post comment on the blog
router.post('/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;
    const { commenterName, commentEmail, commentText, spam_detect, captcha_token } = req.body

    if (spam_detect) {
      return res.status(400).json({ error: 'Spam detected' });
    }

    const isHuman = await verifyCaptcha(captcha_token);

    if (!isHuman) {
      return res.status(400).json({ error: 'Captcha verification failed' });
    }

    const blog = await BlogPosting.findById(id);
    if(!blog){
      return res.status(404).json({ error: 'Blog not found' });
    }

    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const year = date.getFullYear();
    const month_name = date.toLocaleString('default', { month: 'long' });

    const newComment = {
      commenterName,
      commentEmail,
      commentText,
      createdOn: `${month_name} ${day}, ${year}`,
      replies: []
    }
    blog.comments.push(newComment);
    await blog.save();
    res.status(201).json({ message: 'Comment added successfully', comment: newComment });
  } catch (error) {
    console.error('Comment form error:', error);
    res.status(500).json({ error: 'Failed to add Comment' });
  }
});

//POST route to post replies on the comment
router.post('/:blogId/comments/:commentId/replies', async (req, res) => {
  try {
    const { blogId, commentId } = req.params;
    const { replyBy, replierEmail, replyText, spam_detect, captcha_token } = req.body;

    if (spam_detect) {
      return res.status(400).json({ error: 'Spam detected' });
    }

    const isHuman = await verifyCaptcha(captcha_token);

    if (!isHuman) {
      return res.status(400).json({ error: 'Captcha verification failed' });
    }

    const blog = await BlogPosting.findById(blogId);
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }

    const comment = blog.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const year = date.getFullYear();
    const month_name = date.toLocaleString('default', { month: 'long' });

    const newReply = {
      replyBy,
      replierEmail,
      replyText,
      createdOn: `${month_name} ${day}, ${year}`
    }
    comment.replies.push(newReply);
    await blog.save();
    res.status(201).json({ message: 'Reply added successfully', reply: newReply });
  } catch (error) {
    console.error('Comment form error:', error);
    res.status(500).json({ error: 'Failed to add Comment' });
  }
});

// Sending mail
router.post('/:blogId/comments/:commentId/sentEmail', async (req, res) => {
  const { blogId, commentId } = req.params;
  const blog = await BlogPosting.findById(blogId);
  if (!blog) {
    return res.status(404).json({ error: 'Blog not found' });
  }
  const comment = blog.comments.id(commentId);
  if (!comment) {
    return res.status(404).json({ error: 'Comment not found' });
  }

  // Email data
  const apiInstance = new brevo.TransactionalEmailsApi();
  apiInstance.authentications["apiKey"].apiKey = process.env.BREVO_API_KEY;

  const sendSmtpEmail = new brevo.SendSmtpEmail();

  sendSmtpEmail.sender = {
    name: process.env.SENDER_NAME,
    email: process.env.SENDER_EMAIL,
  };
  sendSmtpEmail.to = [{ email: comment.commentEmail }];
  sendSmtpEmail.subject = "Someone replied on your Comment";
  sendSmtpEmail.htmlContent = `<p>Someone replied on your Comment <strong>"${comment.commentText}"</strong> under the blog titled <strong>"${blog.title}"</strong> posted on <a href="makedreamsTechnologies.com">Makedreams Technologies</a></p>`;

  try {
    // Send the email
    await apiInstance.sendTransacEmail(sendSmtpEmail);
    res.status(200).send({ message: 'Email Send', sendEmail: comment.commentEmail });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: 'There was an error while sending email' });
  }
});

//GET route to fetch comments
router.get('/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;
    const blog = await BlogPosting.findById(id, 'comments');
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    res.status(200).json(blog.comments);
  } catch (error) {
    res.status(500).json({ erroro: 'Failed to fetch comments' })
  }
})

// DELETE route to remove a comment by ID
router.delete('/:blogId/comments/:commentId', async (req, res) => {
  try {
    const { blogId, commentId } = req.params;
    const blog = await BlogPosting.findById(blogId);
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    blog.comments.pull(commentId);
    await blog.save();
    res.status(200).json({ message: 'Comment deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

// DELETE route to remove all comments
router.delete('/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;
    const blog = await BlogPosting.findById(id);
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    blog.comments = [];
    await blog.save();
    res.status(200).json({ message: 'All Comments deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete all comments' });
  }
});

// DELETE route to remove a reply by ID
router.delete('/:blogId/comments/:commentId/replies/:replyId', async (req, res) => {
  try {
    const { blogId, commentId, replyId } = req.params;
    const blog = await BlogPosting.findById(blogId);
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    const comment = blog.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    comment.replies.pull(replyId);
    await blog.save();
    res.status(200).json({ message: 'Reply deleted Successfully!' })
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete reply' })
  }
});

// DELETE route to remove all replies of a comment
router.delete('/:blogId/comments/:commentId/replies/', async (req, res) => {
  try {
    const { blogId, commentId } = req.params;
    const blog = await BlogPosting.findById(blogId);
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    const comment = blog.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    comment.replies = [];
    await blog.save();
    res.status(200).json({ message: 'All Comments deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete all comments' });
  }
});

module.exports = router;