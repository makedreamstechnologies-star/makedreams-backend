const express = require('express');
const router = express.Router();
const Events = require('../models/Events');
const verifyCaptcha = require('../utils/verifyCaptcha');
const brevo = require('@getbrevo/brevo');

// Setup multerMultiFolderUpload for handling file uploads in the public folder
// const fs = require('fs/promises');
// const path = require('path');
// const createMultiUploader = require("../utils/multerMultiFolderUpload");
// const eventsUpload = createMultiUploader({
//   baseFolder: "events",
//   fieldMap: {
//     singleImage: "single-image",
//     multipleImages: "multiple-images",
//     video: "video"
//   }
// });
// const multiUpload = eventsUpload.fields([
//   { name: "singleImage", maxCount: 1 },
//   { name: "multipleImages", maxCount: 10 },
//   { name: "video", maxCount: 1 }
// ]);

// Setup multer for handling file uploads in the cloudinary
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
const multiUpload = upload.fields([
  {name: 'singleImage', maxCount: 1},
  {name: 'multipleImages', maxCount: 10},
  {name: 'video', maxCount: 1}
]);
const cloudinary = require("../config/cloudinary");

// POST route to handle event form submission
// Use this method if you want to store images and video in public folder
// router.post('/', multiUpload, async (req, res) => {
//     try {
//       const { category, title, description } = req.body;
//       const parsedCategory = JSON.parse(category);

//       const date = new Date();
//       const day = String(date.getDate()).padStart(2, '0');
//       const month = String(date.getMonth() + 1).padStart(2, '0');
//       const year = date.getFullYear();

//       const singleFile = req.files["singleImage"]?.[0];
//       const singleImage = singleFile ? {
//             path: `images/events/single-image/${singleFile.filename}`,
//             contentType: singleFile.mimetype,
//             filename: singleFile.originalname
//       } : null;

//       const multipleFiles = req.files["multipleImages"] || [];
//       const multipleImages = multipleFiles.map((file, index) => ({
//           path: `images/events/multiple-images/${file.filename}`,
//           contentType: file.mimetype,
//           filename: file.originalname
//       })) || [];

//       const videoFile = req.files["video"]?.[0];
//       const video = videoFile ? {
//             path: `images/events/video/${videoFile.filename}`,
//             contentType: videoFile.mimetype,
//             filename: videoFile.originalname
//       } : null;

//       const event = new Events({
//         category: parsedCategory,
//         title,
//         createdOn: `${day}.${month}.${year}`,
//         description,
//         singleImage,
//         multipleImages,
//         video
//       });

//       await event.save();
//       res.status(201).json({ message: "Event added Successfully!" });
//     } catch (error) {
//         console.error('Upload error:', error);
//         res.status(500).json({ error: 'Failed to post event' });
//     }
// });

// POST route to handle event form submission
// Use this method if you want to store images and video in cloudinary
router.post('/', multiUpload, async (req, res) => {
    try {
      const { category, title, description } = req.body;
      const parsedCategory = JSON.parse(category);

      const date = new Date();
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();

      const singleFile = req.files["singleImage"]?.[0];
      const singleImageUrl = singleFile
        ? await cloudinary.uploadToCloudinary(singleFile.buffer, "events/single_image")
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
          cloudinary.uploadToCloudinary(file.buffer, 'events/multiple_images')
        )
      );
      const multipleImages = multipleFiles.map((file, index) => ({
          public_id: multipleImageUrls[index].public_id,
          url: multipleImageUrls[index].url,
          contentType: file.mimetype,
          filename: file.originalname
      })) || [];


      const videoFile = req.files["video"]?.[0];
      const videoUrl = videoFile
        ? await cloudinary.uploadToCloudinary(videoFile.buffer, 'events/video', 'video')
        : null;
      const video = videoFile ? {
            public_id: videoUrl.public_id,
            url: videoUrl.url,
            contentType: req.files['video'][0].mimetype,
            filename: req.files['video'][0].originalname
      } : null;

      const event = new Events({
        category: parsedCategory,
        title,
        createdOn: `${day}.${month}.${year}`,
        description,
        singleImage,
        multipleImages,
        video
      });

      await event.save();
      res.status(201).json({ message: "Event added Successfully!" });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to post event' });
    }
});

// GET route to fetch event's details
router.get('/', async (req, res) => {
    try {
        const event = await Events.find().select('title createdOn description singleImage').populate('category', 'key').sort({ _id: -1 }).lean();
        res.status(200).json(event);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch Events' })
    }
});

// GET route to fetch admin event's details
router.get('/admin-events', async (req, res) => {
    try {
        const event = await Events.find().populate('category', 'label').lean();
        res.status(200).json(event);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch Events' })
    }
});

// GET route to fetch admin event's comments details
router.get('/admin-events-comm', async (req, res) => {
    try {
        const event = await Events.find().select('title comments').lean();
        res.status(200).json(event);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch Events comments' })
    }
});

// GET route to fetch events with highest views
router.get('/most-popular', async (req, res) => {
    try {
      const event = await Events.find().select('title createdOn singleImage').sort({ views: -1 }).limit(3).lean();
      res.status(200).json(event);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch events with highest views' });
    }
});

// GET route to fetch single event details
router.get('/:title', async (req, res) => {
    try {
      const { title } = req.params;
      const event = await Events.findOne({title: decodeURIComponent(title)}).select('title createdOn description singleImage multipleImages video comments').lean();
      res.status(200).json(event);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch event details' });
    }
});

// PUT route to update views
router.put('/:title/views', async (req, res) => {
  try {
    const { title } = req.params;
    const eventViews = await Events.findOneAndUpdate( {title: decodeURIComponent(title)}, {$inc: {views: 1}}, {new: true} ).select('views').lean();
    if (!eventViews) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.status(200).json(eventViews);
  } catch (error) {
    console.log('Error while updating views: ', error);
    res.status(500).json({ error: 'Failed to update views for the event' });
  }
});

// PUT route to update an event's details by ID
// Use this method if images and video are stored in public folder
// router.put('/:id', multiUpload, async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { category, title, description } = req.body;
//     const parsedCategory = JSON.parse(category);

//     const existingEvent = await Events.findById(id).select('singleImage multipleImages video').lean();
//     if (!existingEvent) {
//       return res.status(404).json({ error: `Event's details not found` })
//     }

//     const date = new Date();
//     const day = String(date.getDate()).padStart(2, '0');
//     const month = String(date.getMonth() + 1).padStart(2, '0');
//     const year = date.getFullYear();

//     const updateData = {
//       category: parsedCategory,
//       title,
//       createdOn: `${day}.${month}.${year}`,
//       description,
//     };

//     const singleFile = req.files["singleImage"]?.[0];
//     if (singleFile) {
//       if (existingEvent.singleImage?.path) {
//         const oldImagePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           existingEvent.singleImage.path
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
//         path: `images/events/single-image/${singleFile.filename}`,
//         contentType: req.file.mimetype,
//         filename: req.file.originalname
//       };
//     }

//     const multipleFiles = req.files["multipleImages"];
//     if (multipleFiles) {
//       if (existingEvent.multipleImages?.length) {
//         existingEvent.multipleImages.map(async(curImg) => {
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
//         path: `images/events/multiple-images/${file.filename}`,
//         contentType: file.mimetype,
//         filename: file.originalname
//       }));
//     }

//     const videoFile = req.files["video"]?.[0];
//     if (videoFile) {
//       if (existingEvent.video?.path) {
//         const oldVideoPath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           existingEvent.video.path
//         );
//         try {
//           await fs.unlink(oldVideoPath);
//         } catch (error) {
//           if (error.code !== 'ENOENT') {
//             throw error
//           }
//         }
//       }
//       updateData.video = {
//         path: `images/events/video/${videoFile.filename}`,
//         contentType: videoFile.mimetype,
//         filename: videoFile.originalname
//       };
//     }

//     const updatedPort = await Events.findByIdAndUpdate(id, updateData, {
//       new: true,
//       runValidators: true
//     });
//     if (!updatedPort) {
//       return res.status(404).json({ error: 'Event not found' });
//     }
//     res.status(200).json({ message: 'Event updated Successfully!', event: updatedPort });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to update event details' });
//   }
// });

// PUT route to update an event's details by ID
// Use this method if images and video are stored in cloudinary
router.put('/:id', multiUpload, async (req, res) => {
  try {
    const { id } = req.params;
    const { category, title, description } = req.body;
    const parsedCategory = JSON.parse(category);

    const existingEvent = await Events.findById(id).select('singleImage multipleImages video').lean();
    if (!existingEvent) {
      return res.status(404).json({ error: `Event's details not found` })
    }

    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    const updateData = {
      category: parsedCategory,
      title,
      createdOn: `${day}.${month}.${year}`,
      description,
    };

    const singleFile = req.files["singleImage"]?.[0];
    if (singleFile) {
      if (existingEvent.singleImage?.public_id) {
        await cloudinary.deleteFromCloudinary(existingEvent.singleImage.public_id)
      }
      const singleImageUrl = singleFile
      ? await cloudinary.uploadToCloudinary(singleFile.buffer, "events/single_image")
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
      if (existingEvent.multipleImages?.length) {
        await Promise.all(
          existingEvent.multipleImages.map(img =>
            cloudinary.deleteFromCloudinary(img.public_id)
          )
        );
      }
      const multipleImageUrls = await Promise.all(
        multipleFiles.map((file) =>
          cloudinary.uploadToCloudinary(file.buffer, "events/multiple_images")
        )
      );
      updateData.multipleImages = multipleFiles.map((file, index) => ({
        public_id: multipleImageUrls[index].public_id,
        url: multipleImageUrls[index].url,
        contentType: file.mimetype,
        filename: file.originalname
      }));
    }

    const videoFile = req.files["video"]?.[0];
    if (videoFile) {
      if (existingEvent.video?.public_id) {
        await cloudinary.deleteFromCloudinary(existingEvent.video.public_id)
      }
      const videoUrl = videoFile
      ? await cloudinary.uploadToCloudinary(videoFile.buffer, "events/video", 'video')
      : null;
      updateData.video = {
        public_id: videoUrl.public_id,
        url: videoUrl.url,
        contentType: req.files['video'][0].mimetype,
        filename: req.files['video'][0].originalname
      };
    }

    const updatedPort = await Events.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true
    });
    if (!updatedPort) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.status(200).json({ message: 'Event updated Successfully!', event: updatedPort });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update event details' });
  }
});

// DELETE route to remove an event by ID
// Use this method if images and video are stored in public folder
// router.delete('/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const event = await Events.findById(id);
//     if (!event) {
//       return res.status(404).json({ error: 'Event not found' });
//     }

//     const deletions = [];
//     if (event.singleImage?.path) {
//       const absolutePath = path.resolve(
//         process.cwd(),
//         'public',
//         'uploads',
//         event.singleImage.path
//       );
//       deletions.push(
//         fs.unlink(absolutePath).catch(error => {
//           if (error.code !== 'ENOENT') throw error
//         })
//       )
//     }

//     if (event.multipleImages?.length) {
//       event.multipleImages.forEach(curImg => {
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

//     if (event.video?.path) {
//       const absolutePath = path.resolve(
//         process.cwd(),
//         'public',
//         'uploads',
//         event.video.path
//       );
//       deletions.push(
//         fs.unlink(absolutePath).catch(error => {
//           if (error.code !== 'ENOENT') throw error
//         })
//       )
//     }

//     await Promise.all(deletions);
//     await Events.findByIdAndDelete(id);
//     res.status(200).json({ message: 'Event deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete Event' });
//   }
// });

// DELETE route to remove an event by ID
// Use this method if images and video are stored in cloudinary
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const event = await Events.findById(id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const deletions = [];
    if (event.singleImage?.public_id) {
      deletions.push(cloudinary.deleteFromCloudinary(event.singleImage.public_id))
    }
    if (event.multipleImages?.length) {
      deletions.push(
        ...event.multipleImages.map(img =>
          cloudinary.deleteFromCloudinary(img.public_id)
        )
      );
    }
    if (event.video?.public_id) {
      deletions.push(cloudinary.deleteFromCloudinary(event.video.public_id, 'video'))
    }

    await Promise.allSettled(deletions);
    await Events.findByIdAndDelete(id);
    res.status(200).json({ message: 'Event deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Event' });
  }
});

// DELETE route to remove all events
// Use this method if images and video are stored in public folder
// router.delete('/', async (req, res) => {
//   try {
//     const events = await Events.find().select('singleImage multipleImages video').lean();
//     const deletions = [];

//     events.forEach(event => {
//       if (event.singleImage?.path) {
//         const absolutePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           event.singleImage.path
//         );
//         deletions.push(
//           fs.unlink(absolutePath).catch(error => {
//             if (error.code !== 'ENOENT') throw error
//           })
//         )
//       }
//       if (event.multipleImages?.length) {
//         event.multipleImages.forEach(img => {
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
//       if (event.video?.path) {
//         const absolutePath = path.resolve(
//           process.cwd(),
//           'public',
//           'uploads',
//           event.video.path
//         );
//         deletions.push(
//           fs.unlink(absolutePath).catch(error => {
//             if (error.code !== 'ENOENT') throw error
//           })
//         )
//       }
//     })
//     await Promise.all(deletions);
//     await Events.deleteMany();
//     res.status(200).json({ message: 'All Events deleted Successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to delete All Events' });
//   }
// });

// DELETE route to remove all events
// Use this method if images and video are stored in cloudinary
router.delete('/', async (req, res) => {
  try {
    const events = await Events.find().select('singleImage multipleImages video').lean();
    const allPublicIds = [];
    const allVideos = [];
    events.forEach(event => {
      if (event.singleImage?.public_id) {
        allPublicIds.push(event.singleImage.public_id);
      }
      if (event.multipleImages?.length) {
        event.multipleImages.forEach(img => {
          if (img.public_id) allPublicIds.push(img.public_id)
        })
      }
      if (event.video?.public_id) {
        allVideos.push(event.video.public_id);
      }
    })

    await Promise.all(
      allPublicIds.map(pid => cloudinary.deleteFromCloudinary(pid))
    )
    await Promise.all(
      allVideos.map(pid => cloudinary.deleteFromCloudinary(pid, 'video'))
    )
    await Events.deleteMany();
    res.status(200).json({ message: 'All Events deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Events' });
  }
});

//POST route to post comment on the event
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

    const event = await Events.findById(id);

    if(!event){
      return res.status(404).json({ error: 'Event not found' });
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
    event.comments.push(newComment);
    await event.save();
    res.status(201).json({ message: 'Comment added Successfully!', comment: newComment });
  } catch (error) {
    console.error('Comment form error:', error);
    res.status(500).json({ error: 'Failed to add Comment' });
  }
});

//POST route to post replies on the comment
router.post('/:eventId/comments/:commentId/replies', async (req, res) => {
  try {
    const { eventId, commentId } = req.params;
    const { replyBy, replierEmail, replyText, spam_detect, captcha_token } = req.body;

    if (spam_detect) {
      return res.status(400).json({ error: 'Spam detected' });
    }

    const isHuman = await verifyCaptcha(captcha_token);

    if (!isHuman) {
      return res.status(400).json({ error: 'Captcha verification failed' });
    }

    const event = await Events.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const comment = event.comments.id(commentId);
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
    await event.save();
    res.status(201).json({ message: 'Reply added Successfully!', reply: newReply });
  } catch (error) {
    console.error('Comment form error:', error);
    res.status(500).json({ error: 'Failed to add Comment' });
  }
});

// Sending subscriber mail
router.post('/:eventId/comments/:commentId/sentEmail', async (req, res) => {
  const { eventId, commentId } = req.params;
  const event = await Events.findById(eventId);
  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }
  const comment = event.comments.id(commentId);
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
  sendSmtpEmail.htmlContent = `<p>Someone replied on your Comment <strong>"${comment.commentText}"</strong> under the blog titled <strong>"${event.title}"</strong> posted on <a href="makedreamsTechnologies.com">Makedreams Technologies</a></p>`;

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
    const event = await Events.findById(id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.status(200).json(event.comments);
  } catch (error) {
    res.status(500).json({ erroro: 'Failed to fetch comments' })
  }
})

// DELETE route to remove a comment by ID
router.delete('/:eventId/comments/:commentId', async (req, res) => {
  try {
    const { eventId, commentId } = req.params;
    const event = await Events.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    event.comments.pull(commentId);
    await event.save();
    res.status(200).json({ message: 'Comment deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

// DELETE route to remove all comments
router.delete('/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;
    const event = await Events.findById(id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    event.comments = [];
    await event.save();
    res.status(200).json({ message: 'All Comments deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete all comments' });
  }
});

// DELETE route to remove a reply by ID
router.delete('/:eventId/comments/:commentId/replies/:replyId', async (req, res) => {
  try {
    const { eventId, commentId, replyId } = req.params;
    const event = await Events.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const comment = event.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    comment.replies.pull(replyId);
    await event.save();
    res.status(200).json({ message: 'Reply deleted Successfully!' })
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete reply' })
  }
});

// DELETE route to remove all replies of a comment
router.delete('/:eventId/comments/:commentId/replies', async (req, res) => {
  try {
    const { eventId, commentId } = req.params;
    const event = await Events.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const comment = event.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    comment.replies = [];
    await event.save();
    res.status(200).json({ message: 'All Replies of the comment deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete all comments' });
  }
});

module.exports = router;