const express = require('express');
const router = express.Router();
const EventsCategories = require('../models/EventsCategories');

// POST route to handle event form submission
router.post('/', async (req, res) => {
    try {
      const { key, label } = req.body;

      const eventCategory = new EventsCategories({
        key,
        label
      });

      await eventCategory.save();
      res.status(201).json({ message: 'Events Category added Successfully!' });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to post Events Categories' });
    }
});

// GET route to fetch event's details
router.get('/', async (req, res) => {
    try {
        const event = await EventsCategories.find().lean();
        res.status(200).json(event);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch Events Categories' })
    }
});

// GET route to fetch event's details
router.get('/', async (req, res) => {
    try {
      const event = await EventsCategories.find().lean();
      res.status(200).json(event);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch Events Categories' })
    }
});

// GET route to fetch single category details
router.get('/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const category = await EventsCategories.findById(id).select('key').lean();
      // const category = await EventsCategories.findOne(id).select('key').lean();
      res.status(200).json(category);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch category' });
    }
});

// PUT route to update an event's details by ID
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const updatedPort = await EventsCategories.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });
    if (!updatedPort) {
      return res.status(404).json({ error: 'Events Category not found' });
    }
    res.status(200).json({ message: `Events Category's details updated Successfully!`, event: updatedPort });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update events category' });
  }
});

// DELETE route to remove an event's category by ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedGall = await EventsCategories.findByIdAndDelete(id);
    if (!deletedGall) {
      return res.status(404).json({ error: 'Events Category not found' });
    }
    res.status(200).json({ message: 'Events Category deleted Successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete Events Category' });
  }
});

// DELETE route to remove all event's categories
router.delete('/', async (req, res) => {
  try {
    await EventsCategories.deleteMany();
    res.status(200).json({ message: `All Event's Categories in event deleted Successfully!` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete All Events Categories' });
  }
});

module.exports = router;