const mongoose = require('mongoose');

const draftBlogSchema = new mongoose.Schema({
    title: String,
    full_name: String,
    createdOn: String,
    createdDate: String,
    createdMonth: String,
    summary: String,
    description: String,
    blog_image: {
        data: Buffer,
        contentType: String,
        filename: String,
    },
}, {
  collection: 'Draft Blogs'
});

module.exports = mongoose.model('DraftBlog', draftBlogSchema);