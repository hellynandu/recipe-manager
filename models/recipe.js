import mongoose from 'mongoose';

const recipeSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },

    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: true
    },

    ingredients: [String],
    steps: [String],

    prepTime: Number,
    cookTime: Number,
    servings: { type: Number, default: 1 },

    difficulty: {
        type: String,
        enum: ['Easy', 'Medium', 'Hard'],
        default: 'Medium'
    },

    imageUrl: {
        type: String,
        required: true
    },

    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },

    isFavorite: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

export default mongoose.model('Recipe', recipeSchema);
