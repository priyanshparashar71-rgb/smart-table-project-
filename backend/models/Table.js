const mongoose = require('mongoose');

const TABLE_STATUSES = ['Available', 'Occupied', 'Reserved'];

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: Number,
      required: [true, 'Table number is required'],
      unique: true,
      min: [1, 'Table number must be at least 1'],
    },
    name: {
      type: String,
      trim: true,
      maxlength: [60, 'Table name cannot exceed 60 characters'],
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [30, 'Capacity cannot exceed 30'],
      default: 4,
    },
    location: {
      type: String,
      trim: true,
      default: 'Main Hall',
      maxlength: [60, 'Location cannot exceed 60 characters'],
    },
    status: {
      type: String,
      enum: {
        values: TABLE_STATUSES,
        message: 'Status must be Available, Occupied, or Reserved',
      },
      default: 'Available',
      index: true,
    },
    qrCodeUrl: {
      type: String,
      trim: true,
    },
    qrCodeDataUrl: {
      type: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

tableSchema.pre('save', function () {
  if (!this.name) {
    this.name = `Table ${this.tableNumber}`;
  }
});

module.exports = mongoose.model('Table', tableSchema);
module.exports.TABLE_STATUSES = TABLE_STATUSES;
