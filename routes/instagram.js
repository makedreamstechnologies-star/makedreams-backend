const express = require("express");
// const fetch = require("node-fetch");
require("dotenv").config();

const router = express.Router();

// GET route to fetch Instagram stories
router.get("/post", async (req, res) => {
  try {
    const token = process.env.IG_ACCESS_TOKEN;
    if (!token) {
      return res.status(500).json({ error: "Instagram access token not configured" });
    }

    const url = `https://graph.instagram.com/me/stories?fields=id,media_url,permalink&access_token=${token}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      return res.status(400).json({ error: data.error });
    }

    res.json(data);
  } catch (err) {
    console.error("Error fetching Instagram stories:", err);
    res.status(500).json({ error: "Failed to fetch Instagram stories" });
  }
});

module.exports = router;
