const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const MongoStore = require('connect-mongo');
const compression = require('compression');
const path = require('path');
// const { fileURLToPath } = require('url');
require('dotenv').config();
const subscribeRoutes = require('./routes/subscribe');
const contactRoutes = require('./routes/contact');
const jobRoutes = require('./routes/jobPosting');
const applicationsRoutes = require('./routes/applications');
const blogRoutes = require('./routes/blogPosting');
const draftBlogRoutes = require('./routes/draftBlog');
const reviewRoutes = require('./routes/review');
const portRoutes = require('./routes/portfolio');
const portServicesRoutes = require('./routes/portServices');
const memRoutes = require('./routes/members');
const csRoutes = require('./routes/caseStudy');
const eveRoutes = require('./routes/events');
const eventsCategoriesRoutes = require('./routes/eventsCategories');
const adminUserInfoRoutes = require('./routes/adminUserInfo');
const instagramRoutes = require('./routes/instagram');
const funFactsRoutes = require('./routes/funFacts');

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

const app = express();
const CLIENT_API_KEY = process.env.CLIENT_API_KEY;
const PORT = process.env.PORT;

const allowedOrigins = [
  "http://localhost:5173",
  // "http://localhost:5174",
  "https://flourishing-cucurucho-1afbe7.netlify.app",
  // "https://45fdf68e3e87.ngrok-free.app",
  "http://localhost:4173"
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true
}));

// app.use(cors({
//   origin: "https://flourishing-cucurucho-1afbe7.netlify.app",
//   credentials: true
// }));

app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.COOKIE_SECRET));
app.use(session({
  name: 'admin_session',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_URI,
    ttl: 24 * 60 * 60
  }),
  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 1*24*60*60*1000
  }
}));

app.use('/api/subscribe', subscribeRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/job', jobRoutes);
app.use('/api/applications', applicationsRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/draftBlog', draftBlogRoutes);
app.use('/api/review', reviewRoutes);
app.use('/api/portfolio', portRoutes);
app.use('/api/portfolio-services', portServicesRoutes);
app.use('/api/member', memRoutes);
app.use('/api/caseStudy', csRoutes);
app.use('/api/events', eveRoutes);
app.use('/api/events-categories', eventsCategoriesRoutes);
app.use('/api/admin', adminUserInfoRoutes);
app.use('/api/instagram', instagramRoutes);
app.use('/api/fun-facts', funFactsRoutes);

// Prevent caching index.html (so bundle updates load)
app.get(/.*/, (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => app.listen(PORT, () => console.log(`Server running on ${CLIENT_API_KEY}:${PORT}`)))
  .catch(err => console.error('MongoDB connection error:', err));