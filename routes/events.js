const express = require('express');
const multer = require('multer');
const router = express.Router();
const mongoose = require('mongoose')
const Events = require('../models/Events');
const verifyCaptcha = require('../utils/verifyCaptcha');
const brevo = require('@getbrevo/brevo');

// Setup multer for handling file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const multiUpload = upload.fields([
  {name: 'singleImage', maxCount: 1},
  {name: 'multipleImages', maxCount: 5},
  {name: 'video', maxCount: 1}
]);

const cloudinary = require("../config/cloudinary");

// let gfs;
// mongoose.connection.once('open', () => {
//   gfs = new GridFSBucket(mongoose.connection.db, {
//     bucketName: `Event's images and videos`,
//     // chunkSizeBytes: 1048576
//   });
// });

// POST route to handle event form submission
router.post('/', multiUpload, async (req, res) => {
    try {
      const { category, title, description } = req.body;
      const parsedCategory = JSON.parse(category);

      console.log(parsedCategory);

      const date = new Date();
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const month_name = date.toLocaleString('default', { month: 'long' });

      // const gfs = getBucket(`Event's images and videos`);
      // Upload files to GridFS
      // const singleImageId = req.files['singleImage']
      //   ? await saveToGridFS(req.files['singleImage'][0], gfs)
      //   : null;

      // const multipleImageIds = req.files['multipleImages']
      //   ? await Promise.all(req.files['multipleImages'].map(file => saveToGridFS(file, gfs)))
      //   : [];

      // const videoId = req.files['video']
      //   ? await saveToGridFS(req.files['video'][0], gfs)
      //   : null;

      // const event = new Events({
      //   category: parsedCategory,
      //   title,
      //   createdOn: `${day}.${month}.${year}`,
      //   description,
      //   singleImage: singleImageId,
      //   multipleImages: multipleImageIds,
      //   video: videoId
      // });

      const singleFile = req.files["singleImage"]?.[0];
      const singleImageUrl = singleFile
        ? await cloudinary.uploadToCloudinary(singleFile.buffer, "events/single_image")
        : null;

      const multipleFiles = req.files["multipleImages"] || [];
      const multipleImageUrls = await Promise.all(
        multipleFiles.map((file) =>
          cloudinary.uploadToCloudinary(file.buffer, 'events/multiple_images')
        )
      );

      const videoFile = req.files["video"]?.[0];
      const videoUrl = videoFile
        ? await cloudinary.uploadToCloudinary(videoFile.buffer, 'events/video', 'video')
        : null;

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

      const video = videoFile ? {
            public_id: videoUrl.public_id,
            url: videoUrl[cloudinary.urlType],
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
      // const event = await Events.findOneAndUpdate( {title: decodeURIComponent(title)}, {$inc: {views: 1}}, {new: true} ).select('title createdOn description singleImage multipleImages video comments').lean();
      res.status(200).json(event);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch event details' });
    }
});

// // GET route to fetch the image from the event
// router.get('/image/:id', async (req, res) => {
//     try {
//         const { id } = req.params;
//         // const event = await Events.findById(id, 'singleImage');
//         // if (!event || !event.singleImage) {
//         //     return res.status(404).send('Image not found');
//         // }
//         // res.set('Content-Type', event.singleImage.contentType);
//         // res.send(event.singleImage.data);

//         const fileId = new mongoose.Types.ObjectId(id);
//         const downloadStream = gfs.openDownloadStream(fileId);

//         downloadStream.on('error', () => res.status(404).json({ error: 'File not found' }));
//         downloadStream.pipe(res);
//     } catch (error) {
//         res.status(500).json({ error: 'Failed to fetch image' })
//     }
// });

// // GET route to fetch the image data from the event
// router.get('/image/data/:id', async (req, res) => {
//     try {
//         const { id } = req.params;

//         const fileId = new mongoose.Types.ObjectId(id);

//         const imageData = await mongoose.connection.db.collection(`Event's images and videos.files`).findOne({ _id: fileId });
//         res.status(200).json(imageData)

//     } catch (error) {
//         res.status(500).json({ error: 'Failed to fetch image data' })
//     }
// });

// // GET route to fetch single image from multipleImages
// router.get('/images/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
// // router.get('/image/:id/:index', async (req, res) => {
// //   try {
// //     const { id, index } = req.params;
//     // const event = await Events.findById(id, 'multipleImages');
//     // if (!event || !event.multipleImages || !event.multipleImages[index]) {
//     //   return res.status(404).send('Image not found');
//     // }

//     // const image = event.multipleImages[index];
//     // res.set('Content-Type', image.contentType);
//     // res.send(image.data);

//     const fileId = new mongoose.Types.ObjectId(id);
//     const downloadStream = gfs.openDownloadStream(fileId);

//     downloadStream.on('error', () => res.status(404).json({ error: 'File not found' }));
//     downloadStream.pipe(res);
//   } catch (error) {
//     res.status(500).json({ error: 'Failed to fetch image' });
//   }
// });

// // GET route to fetch video from the event
// router.get("/video/:id", async (req, res) => {
//   try {
//     const { id } = req.params;
//     const event = await Events.findById(id, 'video');
//     if (!event || !event.video) {
//       return res.status(404).json({ error: "Video not found" });
//     }

//     res.set("Content-Type", event.video.contentType);
//     res.send(event.video.data);
//   } catch (err) {
//     res.status(500).json({ error: "Error fetching video" });
//   }
// });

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

    // if (req.files['singleImage']?.[0]) {
    //   updateData.singleImage = {
    //     data: req.files['singleImage'][0].buffer,
    //     contentType: req.files['singleImage'][0].mimetype,
    //     filename: req.files['singleImage'][0].originalname
    //   };
    // }

    // if (req.files['multipleImages']) {
    //   updateData.multipleImages = req.files['multipleImages'].map(file => ({
    //     data: file.buffer,
    //     contentType: file.mimetype,
    //     filename: file.originalname
    //   }));
    // }

    // if (req.files['video']?.[0]) {
    //   updateData.video = {
    //     data: req.files['video'][0].buffer,
    //     contentType: req.files['video'][0].mimetype,
    //     filename: req.files['video'][0].originalname
    //   };
    // }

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
        url: singleImageUrl[cloudinary.urlType],
        // data: req.files['singleImage'][0].buffer,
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
        url: videoUrl[cloudinary.urlType],
        // data: req.files['singleImage'][0].buffer,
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
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedEve = await Events.findByIdAndDelete(id);
    
    const deletions = [];
    if (deletedEve.singleImage?.public_id) {
      deletions.push(cloudinary.deleteFromCloudinary(deletedEve.singleImage.public_id))
    }
    if (deletedEve.multipleImages?.length) {
      deletions.push(
        ...deletedEve.multipleImages.map(img =>
          cloudinary.deleteFromCloudinary(img.public_id)
        )
      );
    }
    if (deletedEve.video?.public_id) {
      deletions.push(cloudinary.deleteFromCloudinary(deletedEve.video.public_id, 'video'))
    }

    await Promise.allSettled(deletions);
    if (!deletedEve) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.status(200).json({ message: 'Event deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Event' });
  }
});

// DELETE route to remove all events
router.delete('/', async (req, res) => {
  try {
    const events = await Events.find().select('singleImage multipleImages video').lean();
    console.log(events);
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
// Set SendGrid API key
// const sgMail = require('@sendgrid/mail');
// sgMail.setApiKey(process.env.SENDGRID_API_KEY);
// const sgClient = require('@sendgrid/client');
// sgClient.setApiKey(process.env.SENDGRID_API_KEY);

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

  // const msg = {
  //   to: `${comment.commentEmail}`,
  //   from: 'sumitmahale174@gmail.com',
  //   subject: 'Someone replied on your Comment',
  //   html: `<p>Someone replied on your Comment <strong>"${comment.commentText}"</strong> under the event titled <strong>"${event.title}"</strong> posted on makedreamsTechnologies.com</p>`,
  // };

  try {
    // Send the email
    await apiInstance.sendTransacEmail(sendSmtpEmail);
    // await sgMail.send(msg);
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