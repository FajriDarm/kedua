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

        let query = 'SELECT * FROM events WHERE 1=1';
        const params = [];

        if (status) {
            query += ' AND status = ?';
            params.push(status);
        }

        // Get total count
        const [countResult] = await pool.query(query.replace('SELECT *', 'SELECT COUNT(*) as total'), params);
        const total = countResult[0].total;

        // Get events with pagination
        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        const [events] = await pool.query(query, params);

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

        // Update event
        await pool.query(
            `UPDATE events
             SET name = COALESCE(?, name),
                 slug = COALESCE(?, slug),
                 description = COALESCE(?, description),
                 price_original = COALESCE(?, price_original),
                 price_discount = COALESCE(?, price_discount),
                 start_date = COALESCE(?, start_date),
                 end_date = COALESCE(?, end_date),
                 status = COALESCE(?, status)
             WHERE id = ?`,
            [
                name,
                slug,
                description,
                price_original,
                price_discount,
                start_date ? new Date(start_date) : null,
                end_date ? new Date(end_date) : null,
                status,
                id
            ]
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

        // Delete event (cascade will handle related records)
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

// ==================== PUBLIC API ====================

// Get Active Events for Landing Page
exports.getActiveEvents = async (req, res) => {
    try {
        const now = new Date();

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
        const now = new Date();

        const [events] = await pool.query(
            `SELECT * FROM events
             WHERE slug = ?
             AND status = 'active'
             AND start_date <= ?
             AND end_date >= ?`,
            [slug, now, now]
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
