const mongoose = require('mongoose');

const membSchema = new mongoose.Schema({
    name: String,
    designation: String,
    url: String,
    profileImage: {
        public_id: String,
        url: String,
        // data: Buffer,
        contentType: String,
        filename: String,
    },
}, {
  collection: 'Team details'
});

module.exports = mongoose.model('Members', membSchema);