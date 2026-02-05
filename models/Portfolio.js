const mongoose = require('mongoose');

const portSchema = new mongoose.Schema({
    service: [
        {
            key: String,
            label: String,
        }
    ],
    title: String,
    url: String,
    summary: String,
    description: String,
    logo: {
        public_id: String,
        url: String,
        path: String,
        contentType: String,
        filename: String,
    },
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
}, {
  collection: 'Projects'
});

module.exports = mongoose.model('Portfolio', portSchema);