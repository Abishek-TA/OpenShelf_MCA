const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// 1. Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/openshelfDB')
  .then(() => console.log('Backend connected to openshelfDB!'))
  .catch(err => console.error('Connection error:', err));

// 2. Resource Schema (Market Feed)
const resourceSchema = new mongoose.Schema({
    title: String,
    course_code: String,
    department: String,
    price: Number,
    owner_name: String,
    owner_email: String,
    owner_phone: String,
    condition: { type: String, default: 'Used' }
});

const Resource = mongoose.model('Resource', resourceSchema);

// 3. Purchase Schema (Buy History)
const purchaseSchema = new mongoose.Schema({
    buyer_email: String,
    items: Array,
    purchase_date: { type: Date, default: Date.now }
});

const Purchase = mongoose.model('Purchase', purchaseSchema);

// --- API ROUTES ---

// Market Feed: Get available books
app.get('/api/resources', async (req, res) => {
    try {
        const resources = await Resource.find();
        res.json(resources);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Sell Item: Post a new listing
app.post('/api/resources', async (req, res) => {
    const newResource = new Resource(req.body);
    try {
        const savedResource = await newResource.save();
        res.status(201).json(savedResource);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Checkout Logic: Transfer book from Market -> History
app.post('/api/purchases', async (req, res) => {
    try {
        const { buyer_email, items } = req.body;

        // Save to Purchase History
        const newPurchase = new Purchase({ buyer_email, items });
        await newPurchase.save();

        // Remove from Market Feed
        const itemIds = items.map(item => item._id);
        await Resource.deleteMany({ _id: { $in: itemIds } });

        res.status(201).json({ message: "Successfully purchased" });
    } catch (err) {
        res.status(500).json({ message: "Checkout failed: " + err.message });
    }
});

// History: Get purchased items by user email
app.get('/api/purchases', async (req, res) => {
    try {
        const history = await Purchase.find({ buyer_email: req.query.email });
        // Flatten the items array from all purchase documents
        const allBoughtBooks = history.reduce((acc, curr) => acc.concat(curr.items), []);
        res.json(allBoughtBooks);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});
const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));