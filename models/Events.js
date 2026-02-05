const mongoose = require('mongoose');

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
        key: String,
        label: String
    },
    title: String,
    createdOn: String,
    description: String,
    singleImage: {
        public_id: String,
        url: String,
        path: String,
        contentType: String,
        filename: String,
    },
    multipleImages: [
        {
            public_id: String,
            url: String,
            path: String,
            contentType: String,
            filename: String,
        }
    ],
    video: {
        public_id: String,
        url: String,
        path: String,
        contentType: String,
        filename: String,
    },
    comments: [commentSchema],
    views: {type: Number, default: 0}
}, {
  collection: 'Events'
});

module.exports = mongoose.model('Event', eveSchema);