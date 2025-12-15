const express = require('express');
const router = express.Router();
const FunFacts = require("../models/FunFacts");

// POST route to handle fun fact form submission
router.post('/', async (req, res) => {
    try {
        const { label, count } = req.body;

        const funFact = new FunFacts({
            label,
            count,
        });

        await funFact.save();
        res.status(201).json({ message: `Fun fact added Successfully!` });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: `Failed to post Fun fact's data` });
    }
});

// GET route to fetch fun facts
router.get('/', async (req, res) => {
    try {
        const funFacts = await FunFacts.find().lean();
        res.status(200).json(funFacts);
    } catch (error) {
        res.status(500).json({ error: `Failed to fetch Fun facts data` })
    }
});

// GET route to fetch single fun fact details
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const funFact = await FunFacts.findById(id).lean();
        res.status(200).json(funFact);
    } catch (error) {
        res.status(500).json({ error: `Failed to fetch Fun fact's data` });
    }
});

// PUT route to update fun fact details by ID
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { count } = req.body;

        const updatedfunFact = await FunFacts.findByIdAndUpdate(id, { count }, {
        new: true, // return the updated document
        runValidators: true // ensure it respects schema
        });
        if (!updatedfunFact) {
        return res.status(404).json({ error: `Fun fact's data not found` });
        }
        res.status(200).json({ message: `Fun fact's data updated Successfully!`, funFact: updatedfunFact });
    } catch (error) {
        res.status(500).json({ error: `Failed to update Fun fact's data` });
    }
});

// DELETE route to remove fun fact by ID
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const deletedFunFact = await FunFacts.findByIdAndDelete(id);
        if (!deletedFunFact) {
        return res.status(404).json({ error: `Fun fact's data not found` });
        }
        res.status(200).json({ message: `Fun fact's data deleted Successfully!` });
    } catch (error) {
        res.status(500).json({ error: `Failed to delete Fun fact's data` });
    }
});

// DELETE route to remove all fun facts
router.delete('/', async (req, res) => {
    try {
        await FunFacts.deleteMany();
        res.status(200).json({ message: `All Fun fact's data deleted Successfully!` });
    } catch (error) {
        res.status(500).json({ error: `Failed to delete all Fun fact's data` });
    }
});

module.exports = router;