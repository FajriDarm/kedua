const pool = require('../config/database');

// ==================== EVENT MANAGEMENT ====================

// Create Event
exports.createEvent = async (req, res) => {
    try {
        const { name, slug, description, price_original, price_discount, start_date, end_date, status } = req.body;

        // Validation
        if (!name || !start_date || !end_date) {
            return res.status(400).json({
                success: false,
                message: 'Event name, start date, and end date are required'
            });
        }

        // Validate dates
        const startDate = new Date(start_date);
        const endDate = new Date(end_date);

        if (endDate <= startDate) {
            return res.status(400).json({
                success: false,
                message: 'End date must be after start date'
            });
        }

        // Validate prices
        if (price_original && price_discount && parseFloat(price_discount) > parseFloat(price_original)) {
            return res.status(400).json({
                success: false,
                message: 'Discount price cannot be higher than original price'
            });
        }

        // Generate slug if not provided
        const eventSlug = slug || name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w\-]+/g, '') + '-' + Date.now();

        // Create event
        const [result] = await pool.query(
            `INSERT INTO events (name, slug, description, price_original, price_discount, start_date, end_date, status, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                name,
                eventSlug,
                description || null,
                price_original || 0,
                price_discount || 0,
                startDate,
                endDate,
                status || 'draft',
                req.user.id
            ]
        );

        // Get created event
        const [events] = await pool.query('SELECT * FROM events WHERE id = ?', [result.insertId]);

        res.status(201).json({
            success: true,
            message: 'Event created successfully',
            data: events[0]
        });
    } catch (error) {
        console.error('Error creating event:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating event',
            error: error.message
        });
    }
};

// Get All Events
exports.getAllEvents = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        // Build query
        let query = 'SELECT * FROM events';
        let countQuery = 'SELECT COUNT(*) as total FROM events';
        const params = [];

        if (status) {
            query += ' WHERE status = ?';
            countQuery += ' WHERE status = ?';
            params.push(status);
        }

        // Add sorting and pagination
        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        // Execute queries
        const [events] = await pool.query(query, params);
        const [countResult] = await pool.query(countQuery, status ? [status] : []);
        const total = countResult[0].total;

        res.status(200).json({
            success: true,
            message: 'Events retrieved successfully',
            data: events,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total
            }
        });
    } catch (error) {
        console.error('Error getting events:', error);
        res.status(500).json({
            success: false,
            message: 'Error retrieving events',
            error: error.message
        });
    }
};

// Get Event by ID
exports.getEventById = async (req, res) => {
    try {
        const { id } = req.params;

        const [events] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);

        if (events.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        res.status(200).json({
            success: true,
            data: events[0]
        });
    } catch (error) {
        console.error('Error getting event:', error);
        res.status(500).json({
            success: false,
            message: 'Error retrieving event',
            error: error.message
        });
    }
};

// Update Event
exports.updateEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, slug, description, price_original, price_discount, start_date, end_date, status } = req.body;

        // Check if event exists
        const [events] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);

        if (events.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Validate dates if provided
        if (start_date && end_date) {
            const startDate = new Date(start_date);
            const endDate = new Date(end_date);

            if (endDate <= startDate) {
                return res.status(400).json({
                    success: false,
                    message: 'End date must be after start date'
                });
            }
        }

        // Validate prices if provided
        if (price_original && price_discount && parseFloat(price_discount) > parseFloat(price_original)) {
            return res.status(400).json({
                success: false,
                message: 'Discount price cannot be higher than original price'
            });
        }

        // Build update query dynamically
        const updates = [];
        const values = [];

        if (name) {
            updates.push('name = ?');
            values.push(name);
        }
        if (slug) {
            updates.push('slug = ?');
            values.push(slug);
        }
        if (description !== undefined) {
            updates.push('description = ?');
            values.push(description);
        }
        if (price_original !== undefined) {
            updates.push('price_original = ?');
            values.push(price_original);
        }
        if (price_discount !== undefined) {
            updates.push('price_discount = ?');
            values.push(price_discount);
        }
        if (start_date) {
            updates.push('start_date = ?');
            values.push(start_date);
        }
        if (end_date) {
            updates.push('end_date = ?');
            values.push(end_date);
        }
        if (status) {
            updates.push('status = ?');
            values.push(status);
        }

        updates.push('updated_at = NOW()');
        values.push(id);

        await pool.query(
            `UPDATE events SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        // Get updated event
        const [updatedEvents] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);

        res.status(200).json({
            success: true,
            message: 'Event updated successfully',
            data: updatedEvents[0]
        });
    } catch (error) {
        console.error('Error updating event:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating event',
            error: error.message
        });
    }
};

// Delete Event
exports.deleteEvent = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if event exists
        const [events] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);

        if (events.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Delete event
        await pool.query('DELETE FROM events WHERE id = ?', [id]);

        res.status(200).json({
            success: true,
            message: 'Event deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting event:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting event',
            error: error.message
        });
    }
};

// ==================== EVENT PRODUCT MANAGEMENT ====================

// Add Product to Event
exports.addEventProduct = async (req, res) => {
    try {
        const { event_id } = req.params;
        const {
            product_name,
            product_description,
            original_price,
            promo_price,
            commission_rate,
            commission_stages,
            image_url
        } = req.body;

        // Validation
        if (!product_name || !original_price || !promo_price) {
            return res.status(400).json({
                success: false,
                message: 'Product name, original price, and promo price are required'
            });
        }

        // Check if event exists
        const event = await Event.findById(event_id);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        // Validate prices
        if (promo_price > original_price) {
            return res.status(400).json({
                success: false,
                message: 'Promo price cannot be higher than original price'
            });
        }

        // Create product
        const product = await EventProduct.create({
            event_id,
            product_name,
            product_description: product_description || '',
            original_price,
            promo_price,
            commission_rate: commission_rate || 0,
            commission_stages: commission_stages || {
                stage1_rate: 0,
                stage2_rate: 0,
                stage3_rate: 0
            },
            image_url: image_url || '',
            status: 'active'
        });

        res.status(201).json({
            success: true,
            message: 'Product added to event successfully',
            data: product
        });
    } catch (error) {
        console.error('Error adding event product:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding product to event',
            error: error.message
        });
    }
};

// Get All Products for Event
exports.getEventProducts = async (req, res) => {
    try {
        const { event_id } = req.params;
        const { status } = req.query;

        const query = { event_id };
        if (status) query.status = status;

        const products = await EventProduct.find(query).sort({ created_at: -1 });

        res.status(200).json({
            success: true,
            data: products
        });
    } catch (error) {
        console.error('Error getting event products:', error);
        res.status(500).json({
            success: false,
            message: 'Error retrieving event products',
            error: error.message
        });
    }
};

// Update Event Product
exports.updateEventProduct = async (req, res) => {
    try {
        const { product_id } = req.params;
        const {
            product_name,
            product_description,
            original_price,
            promo_price,
            commission_rate,
            commission_stages,
            image_url,
            status
        } = req.body;

        const product = await EventProduct.findById(product_id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Validate prices if provided
        if (original_price && promo_price && promo_price > original_price) {
            return res.status(400).json({
                success: false,
                message: 'Promo price cannot be higher than original price'
            });
        }

        // Update fields
        if (product_name) product.product_name = product_name;
        if (product_description !== undefined) product.product_description = product_description;
        if (original_price) product.original_price = original_price;
        if (promo_price) product.promo_price = promo_price;
        if (commission_rate !== undefined) product.commission_rate = commission_rate;
        if (commission_stages) product.commission_stages = commission_stages;
        if (image_url !== undefined) product.image_url = image_url;
        if (status) product.status = status;
        product.updated_at = Date.now();

        await product.save();

        res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: product
        });
    } catch (error) {
        console.error('Error updating event product:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating product',
            error: error.message
        });
    }
};

// Delete Event Product
exports.deleteEventProduct = async (req, res) => {
    try {
        const { product_id } = req.params;

        const product = await EventProduct.findById(product_id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        await EventProduct.findByIdAndDelete(product_id);

        res.status(200).json({
            success: true,
            message: 'Product deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting event product:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting product',
            error: error.message
        });
    }
};

// ==================== PUBLIC API ====================

// Get Active Events for Landing Page
exports.getActiveEvents = async (req, res) => {
    try {
        const now = new Date();

        // Get active events
        const [events] = await pool.query(
            `SELECT * FROM events
             WHERE status = 'active'
             AND start_date <= ?
             AND end_date >= ?
             ORDER BY created_at DESC`,
            [now, now]
        );

        res.status(200).json({
            success: true,
            data: events
        });
    } catch (error) {
        console.error('Error getting active events:', error);
        res.status(500).json({
            success: false,
            message: 'Error retrieving active events',
            error: error.message
        });
    }
};

// Get Single Active Event for Landing Page
exports.getActiveEventBySlug = async (req, res) => {
    try {
        const { slug } = req.params;

        const [events] = await pool.query(
            `SELECT * FROM events
             WHERE slug = ? AND status = 'active'`,
            [slug]
        );

        if (events.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Event not found or not active'
            });
        }

        res.status(200).json({
            success: true,
            data: events[0]
        });
    } catch (error) {
        console.error('Error getting active event:', error);
        res.status(500).json({
            success: false,
            message: 'Error retrieving event',
            error: error.message
        });
    }
};
