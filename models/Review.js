const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  reviewBy: String,
  reviewText: String,
  profileImage: {
    public_id: String,
    url: String,
    path: String,
    contentType: String,
    filename: String,
  },
}, {
  collection: 'Testimonials'
});

module.exports = mongoose.model('Review', reviewSchema);