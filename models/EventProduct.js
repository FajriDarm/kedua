const mongoose = require('mongoose');

const eventProductSchema = new mongoose.Schema({
    event_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    product_name: {
        type: String,
        required: true,
        trim: true
    },
    product_description: {
        type: String,
        default: ''
    },
    original_price: {
        type: Number,
        required: true,
        min: 0
    },
    promo_price: {
        type: Number,
        required: true,
        min: 0
    },
    discount_percentage: {
        type: Number,
        default: 0
    },
    commission_rate: {
        type: Number,
        default: 0
    },
    commission_stages: {
        stage1_rate: { type: Number, default: 0 },
        stage2_rate: { type: Number, default: 0 },
        stage3_rate: { type: Number, default: 0 }
    },
    image_url: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    },
    created_at: {
        type: Date,
        default: Date.now
    },
    updated_at: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Hitung discount percentage otomatis sebelum save
eventProductSchema.pre('save', function(next) {
    if (this.original_price > 0 && this.promo_price >= 0) {
        this.discount_percentage = Math.round(((this.original_price - this.promo_price) / this.original_price) * 100);
    }
    next();
});

// Index
eventProductSchema.index({ event_id: 1 });
eventProductSchema.index({ status: 1 });

module.exports = mongoose.model('EventProduct', eventProductSchema);
