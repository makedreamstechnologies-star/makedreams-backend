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

const blogSchema = new mongoose.Schema({
  title: String,
  full_name: String,
  createdOn: String,
  createdDate: String,
  createdMonth: String,
  summary: String,
  description: String,
  blog_image: {
      public_id: String,
      url: String,
      // data: Buffer,
      contentType: String,
      filename: String,
  },
  status: Number,
  comments: [commentSchema]
}, {
  collection: 'Blogs'
});

module.exports = mongoose.model('BlogPosting', blogSchema);