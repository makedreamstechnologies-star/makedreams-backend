const express = require('express');
const router = express.Router();
const JobPosting = require('../models/JobPosting');

// POST route to handle job form submission
router.post('/', async (req, res) => {
  try {
    const job = new JobPosting(req.body);
    await job.save();
    res.status(201).json({ message: 'Job added Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit form' });
  }
});

// GET route to fetch job details
router.get('/', async (req, res) => {
    try {
      const jobs = await JobPosting.find().lean();
      res.status(200).json(jobs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch jobs' });
    }
});

// PUT route to update a job by ID
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updatedJob = await JobPosting.findByIdAndUpdate(id, req.body, {
      new: true, // return the updated document
      runValidators: true // ensure it respects schema
    });

    if (!updatedJob) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.status(200).json({ message: 'Job updated Successfully!', job: updatedJob });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update job' });
  }
});

// DELETE route to remove a job by ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedJob = await JobPosting.findByIdAndDelete(id);
    if (!deletedJob) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.status(200).json({ message: 'Job deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete job' });
  }
});

// DELETE route to remove all jobs
router.delete('/', async (req, res) => {
  try {
    await JobPosting.deleteMany();
    res.status(200).json({ message: 'All Jobs deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Jobs' });
  }
});

module.exports = router;