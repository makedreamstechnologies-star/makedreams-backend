// Use this if using Service Account
// const { google } = require('googleapis');
// const { Readable } = require('stream');

// const auth = new google.auth.GoogleAuth({
//     keyFile: 'api/google-service-account.json',
//     scopes: ['https://www.googleapis.com/auth/drive']
// });

// const drive = google.drive({ version: 'v3', auth });

// function bufferToStream(buffer) {
//     const stream = new Readable();
//     stream.push(buffer);
//     stream.push(null);
//     return stream;
// }

// async function uploadToDrive (file, newResumeName) {
//     const response = await drive.files.create({
//         requestBody: {
//             name: newResumeName,
//             // name: file.originalname,
//             parents: [process.env.GOOGLE_DRIVE_FOLDER_ID]
//         },
//         media: {
//             mimeType: file.mimetype,
//             body: bufferToStream(file.buffer)
//         },
//         supportsAllDrives: true
//     });
//     console.log('response:- ', response);

//     return response.data.id;
// };

// module.exports = uploadToDrive;


// Use this if using OAuth 2.0 Client
const { google } = require('googleapis');
const { Readable } = require('stream');

const oAuth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
);

// One-Time: get this via browser login
oAuth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN
});

const drive = google.drive({
    version: 'v3',
    auth: oAuth2Client
});

function bufferToStream(buffer) {
    const stream = new Readable();
    stream.push(buffer);
    stream.push(null);
    return stream;
}

async function uploadToDrive (file, newResumeName) {
    const response = await drive.files.create({
        requestBody: {
            name: newResumeName,
            parents: [process.env.GOOGLE_DRIVE_FOLDER_ID]
        },
        media: {
            mimeType: file.mimetype,
            body: bufferToStream(file.buffer)
        },
    });

    return response.data.id;
};

module.exports = { drive, uploadToDrive };