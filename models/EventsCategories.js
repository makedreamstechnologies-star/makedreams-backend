const mongoose = require('mongoose');

const eveCategorySchema = new mongoose.Schema({
    key: String,
    label: String
}, {
  collection: 'Events Category'
});

module.exports = mongoose.model('EventsCategories', eveCategorySchema);