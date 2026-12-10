// GeoJSON shapes shared by the models.
import mongoose from 'mongoose';
import { isValidCoordinates } from '../utils/validation.js';

export const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: {
      type: [Number],
      validate: {
        validator: (value) => isValidCoordinates([...value]),
        message: 'Coordinates must be [longitude, latitude]',
      },
    },
  },
  { _id: false }
);

export const lineStringSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['LineString'], required: true },
    coordinates: {
      type: [[Number]],
      validate: {
        validator: (points) =>
          points.length >= 2 && points.every((point) => isValidCoordinates([...point])),
        message: 'A route needs at least two points with valid coordinates',
      },
    },
  },
  { _id: false }
);
