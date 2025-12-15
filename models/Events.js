const mongoose = require('mongoose');
const mongodb = require('mongodb');

const commentSchema = new mongoose.Schema({
  commenterName: String,
  commentEmail: String,
  commentText: String,
  createdOn: String,
  replies: [
    {
      replyBy: String,
      replierEmail: String,
      replyText: String,
      createdOn: String,
    }
  ]
});

const eveSchema = new mongoose.Schema({
    category: {
        // _id: String,
        key: String,
        label: String
    },
    // category: { type: mongoose.Schema.Types.ObjectId, ref: "EventsCategories" },
    title: String,
    createdOn: String,
    description: String,
    singleImage: {
        public_id: String,
        url: String,
        // data: Buffer,
        contentType: String,
        filename: String,
    },
    multipleImages: [
        {
            public_id: String,
            url: String,
            // data: Buffer,
            contentType: String,
            filename: String,
        }
    ],
    video: {
        public_id: String,
        url: String,
        // data: Buffer,
        contentType: String,
        filename: String,
    },
    // singleImage: { type: mongoose.Schema.Types.ObjectId, ref: `Event's images and videos.files` },
    // multipleImages: [{ type: mongoose.Schema.Types.ObjectId, ref: `Event's images and videos.files` }],
    // video: { type: mongoose.Schema.Types.ObjectId, ref: `Event's images and videos.files` },
    comments: [commentSchema],
    views: {type: Number, default: 0}
}, {
  collection: 'Events'
});

module.exports = mongoose.model('Event', eveSchema);