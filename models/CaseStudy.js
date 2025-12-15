const mongoose = require('mongoose');

const csSchema = new mongoose.Schema({
    title: String,
    createdOn: String,
    createdDate: String,
    createdMonth: String,
    summary: String,
    description: String,
    csImage: {
        public_id: String,
        url: String,
        // data: Buffer,
        contentType: String,
        filename: String,
    },
}, {
  collection: 'Case Studies'
});

module.exports = mongoose.model('CaseStudy', csSchema);