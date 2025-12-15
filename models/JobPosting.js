const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    title: String,
    description: String,
    position: String,
    experience: String,
    qualification: String,
}, {
  collection: 'Job Posts'
});

module.exports = mongoose.model('JobPosting', jobSchema);