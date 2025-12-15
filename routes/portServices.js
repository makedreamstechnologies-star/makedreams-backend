const express = require('express');
const router = express.Router();
const PortServices = require("../models/PortServices");

// POST route to handle portfolio's service form submission
router.post('/', async (req, res) => {
    try {
        const { key, label } = req.body;

        const portService = new PortServices({
            key,
            label
        });

        await portService.save();
        res.status(201).json({ message: `Project's Service added Successfully!` });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: `Failed to post Portfolio's Service` });
    }
});

// GET route to fetch portfolio's services
router.get('/', async (req, res) => {
    try {
        const portServices = await PortServices.find().lean();
        res.status(200).json(portServices);
    } catch (error) {
        res.status(500).json({ error: `Failed to fetch Portfolio's Service` })
    }
});

// GET route to fetch single portfolio's service details
router.get('/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const portService = await PortServices.findById(id).select('key').lean();
      res.status(200).json(portService);
    } catch (error) {
      res.status(500).json({ error: `Failed to fetch Portfolio's Service` });
    }
});

// PUT route to update portfolio's service details by ID
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const updatedPortService = await PortServices.findByIdAndUpdate(id, req.body, {
      new: true, // return the updated document
      runValidators: true // ensure it respects schema
    });
    if (!updatedPortService) {
      return res.status(404).json({ error: `Project's Service not found` });
    }
    res.status(200).json({ message: `Project's Service updated Successfully!`, portService: updatedPortService });
  } catch (error) {
    res.status(500).json({ error: `Failed to update Portfolio's Service` });
  }
});

// DELETE route to remove portfolio's service by ID
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedPortService = await PortServices.findByIdAndDelete(id);
    if (!deletedPortService) {
      return res.status(404).json({ error: `Project's Service not found` });
    }
    res.status(200).json({ message: `Project's Service deleted Successfully!` });
  } catch (error) {
    res.status(500).json({ error: `Failed to delete Portfolio's Service` });
  }
});

// DELETE route to remove all portfolio's services
router.delete('/', async (req, res) => {
  try {
    await PortServices.deleteMany();
    res.status(200).json({ message: `All Project's Services deleted Successfully!` });
  } catch (error) {
    res.status(500).json({ error: `Failed to delete all Portfolio's Services` });
  }
});

module.exports = router;