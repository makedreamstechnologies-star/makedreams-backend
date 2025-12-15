const mongoose = require('mongoose');

const funFactsSchema = new mongoose.Schema({
    label: String,
    count: Number,
}, {
  collection: `Fun Facts`
});

module.exports = mongoose.model('FunFacts', funFactsSchema);