const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
    url: { type: String, required: true },
    contentType: { type: String, required: true },
    filename: { type: String, required: true }
}, { _id: false });

const portSchema = new mongoose.Schema({
    // service: [
    //     {
    //         key: String,
    //         label: String,
    //     }
    // ],
    service: [
        {
            key: String,
            label: String,
        }
        // { type: mongoose.Schema.Types.ObjectId, ref: "PortServices" }
    ],
    title: String,
    url: String,
    summary: String,
    description: String,
    // logo: String,
    // singleImage: String,
    // multipleImages: [
    //     {
    //         type: String,
    //     },
    // ],
    // logo: fileSchema,
    // singleImage: fileSchema,
    // multipleImages: [
    //     fileSchema
    // ],
    logo: {
        // fileId: mongoose.Schema.Types.ObjectId,
        public_id: String,
        url: String,
        // data: Buffer,
        contentType: String,
        filename: String,
    },
    singleImage: {
        // fileId: mongoose.Schema.Types.ObjectId,
        public_id: String,
        url: String,
        // data: Buffer,
        contentType: String,
        filename: String,
    },
    multipleImages: [
        {
            // fileId: mongoose.Schema.Types.ObjectId,
            public_id: String,
            url: String,
            // data: Buffer,
            contentType: String,
            filename: String,
        }
    ],
}, {
  collection: 'Projects'
});

module.exports = mongoose.model('Portfolio', portSchema);