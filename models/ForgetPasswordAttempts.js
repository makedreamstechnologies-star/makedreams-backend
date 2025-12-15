const mongoose = require('mongoose');

const attemptSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    count: {
        type: Number,
        default: 0
    },
    firstAttempt: {
        type: Date,
        default: Date.now
    },
    lastAttempt: {
        type: Date,
        default: Date.now
    }
}, {
    collection: 'Admin Forget Password Attempts'
});

// Optional: automatically delete after 7 days to clean up old data
attemptSchema.index({ firstAttempt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

module.exports = mongoose.model('ForgetPasswordAttempts', attemptSchema);