const mongoose = require('mongoose');

const portSchema = new mongoose.Schema({
    key: String,
    label: String
}, {
  collection: `Project's Services`
});

module.exports = mongoose.model('PortServices', portSchema);