import express from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import path from 'path';
import ejs from 'ejs';
import methodOverride from 'method-override';

// Import models to register them
import './models/category.js';
import './models/recipe.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Add multer setup here
const upload = multer({ dest: 'uploads/' });

// Connect to MongoDB (simplified for Mongoose 8)
mongoose.connect('mongodb://localhost:27017/recipe-manager')
    .then(() => {
        console.log('Connected to MongoDB');
    })
    .catch(err => {
        console.error('Error connecting to MongoDB', err);
    });
// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));

// Static folder for images
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Static folder for CSS and other public files
app.use(express.static(path.join(process.cwd(), 'public')));

// Set view engine to EJS
app.set('view engine', 'ejs');

app.get('/setup-categories', async (req, res) => {
    const Category = mongoose.model('Category');
    const categories = [
        { name: 'Breakfast', description: 'Morning meals and brunches', icon: '🍳' },
        { name: 'Lunch', description: 'Midday meals', icon: '🥗' },
        { name: 'Dinner', description: 'Evening meals', icon: '🍽️' },
        { name: 'Dessert', description: 'Sweet treats and desserts', icon: '🍰' },
        { name: 'Appetizers', description: 'Starters and snacks', icon: '🥟' },
        { name: 'Beverages', description: 'Drinks and smoothies', icon: '🥤' },
        { name: 'Salads', description: 'Fresh salads', icon: '🥗' },
        { name: 'Soups', description: 'Soups and stews', icon: '🍲' },
        { name: 'Baking', description: 'Breads and baked goods', icon: '🥖' },
        { name: 'Quick Meals', description: '30 minutes or less', icon: '⚡' }
    ];
    try {
        await Category.insertMany(categories);
        res.send('Categories inserted successfully');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error setting up categories');
    }
});

app.get('/', (req, res) => {
    res.redirect('/home');
});

app.get('/recipes/new', async (req, res) => {
    try {
        const Category = mongoose.model('Category');
        const categories = await Category.find();
        res.render('addRecipe', { categories });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching categories');
    }
});

app.post('/recipes', upload.single('image'), async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const { title, description, category, ingredients, steps, prepTime, cookTime, servings, difficulty } = req.body;
        const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

        const newRecipe = new Recipe({
            title,
            description,
            category,
            ingredients: Array.isArray(ingredients) ? ingredients : [ingredients],
            steps: Array.isArray(steps) ? steps : [steps],
            prepTime: prepTime ? parseInt(prepTime) : undefined,
            cookTime: cookTime ? parseInt(cookTime) : undefined,
            servings: servings ? parseInt(servings) : 1,
            difficulty,
            imageUrl
        });
        await newRecipe.save();
        res.redirect('/home');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error adding recipe');
    }
});

// Add this route to show the edit form
app.get('/recipe/:id/edit', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const Category = mongoose.model('Category');
        const recipe = await Recipe.findById(req.params.id).populate('category');
        const categories = await Category.find();
        if (!recipe) {
            return res.status(404).send('Recipe not found');
        }
        res.render('editRecipe', { recipe, categories });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching recipe for edit');
    }
});

// Add this route to handle the update
app.put('/recipe/:id', upload.single('image'), async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const { title, description, category, ingredients, steps, prepTime, cookTime, servings, difficulty } = req.body;
        const updateData = {
            title,
            description,
            category,
            ingredients: Array.isArray(ingredients) ? ingredients : [ingredients],
            steps: Array.isArray(steps) ? steps : [steps],
            prepTime: prepTime ? parseInt(prepTime) : undefined,
            cookTime: cookTime ? parseInt(cookTime) : undefined,
            servings: servings ? parseInt(servings) : 1,
            difficulty
        };
        if (req.file) {
            updateData.imageUrl = `/uploads/${req.file.filename}`;
        }
        await Recipe.findByIdAndUpdate(req.params.id, updateData);
        res.redirect(`/recipe/${req.params.id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating recipe');
    }
});

app.get('/home', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        let query = {};
        if (req.query.category) {
            query.category = req.query.category;
        }
        if (req.query.search) {
            query.$or = [
                { title: new RegExp(req.query.search, 'i') },
                { description: new RegExp(req.query.search, 'i') }
            ];
        }
        let sortOption = {};
        switch (req.query.sort) {
            case 'oldest':
                sortOption = { createdAt: 1 };
                break;
            case 'title':
                sortOption = { title: 1 };
                break;
            case 'rating':
                sortOption = { rating: -1 };
                break;
            case 'time':
                sortOption = { $add: ['$prepTime', '$cookTime'] };
                break;
            default:
                sortOption = { createdAt: -1 }; // newest first
        }
        const recipes = await Recipe.find(query)
            .populate('category')
            .sort(sortOption);
        res.render('home.ejs', { recipes, search: req.query.search, sort: req.query.sort || 'newest' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching recipes');
    }
});

app.get('/categories', async (req, res) => {
    try {
        const Category = mongoose.model('Category');
        const categories = await Category.find()
            .sort({ createdAt: -1 });
        res.render('categories.ejs', { categories });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching categories');
    }
});

app.get('/recipes/search', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const Category = mongoose.model('Category');
        const categories = await Category.find();
        let recipes = [];
        let hasQuery = false;

        if (req.query.q || req.query.category || req.query.difficulty || req.query.maxTime) {
            hasQuery = true;
            let query = {};

            // Build the $and array
            let andConditions = [];

            if (req.query.q) {
                andConditions.push({
                    $or: [
                        { title: { $regex: req.query.q, $options: 'i' } },
                        { ingredients: { $regex: req.query.q, $options: 'i' } }
                    ]
                });
            }

            if (req.query.category) {
                andConditions.push({ category: req.query.category });
            }

            if (req.query.difficulty) {
                andConditions.push({ difficulty: req.query.difficulty });
            }

            if (req.query.maxTime) {
                andConditions.push({
                    $expr: {
                        $lte: [
                            { $add: ['$prepTime', '$cookTime'] },
                            parseInt(req.query.maxTime)
                        ]
                    }
                });
            }

            if (andConditions.length > 0) {
                query.$and = andConditions;
            }

            recipes = await Recipe.find(query).populate('category').sort({ createdAt: -1 });
        }

        res.render('search.ejs', { recipes, categories, hasQuery });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error searching recipes');
    }
});

// Add filter routes
app.get('/recipes/filter/favorites', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const recipes = await Recipe.find({ isFavorite: true }).populate('category').sort({ createdAt: -1 });
        res.render('home.ejs', { recipes });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching favorite recipes');
    }
});

app.get('/recipes/filter/easy', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const recipes = await Recipe.find({ difficulty: 'Easy' }).populate('category').sort({ createdAt: -1 });
        res.render('home.ejs', { recipes });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching easy recipes');
    }
});

app.get('/recipes/filter/quick', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const recipes = await Recipe.find({
            $expr: {
                $lte: [
                    { $add: ['$prepTime', '$cookTime'] },
                    30
                ]
            }
        }).populate('category').sort({ createdAt: -1 });
        res.render('home.ejs', { recipes });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching quick recipes');
    }
});

app.get('/recipe/:id', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const recipe = await Recipe.findById(req.params.id).populate('category');
        if (!recipe) {
            return res.status(404).send('Recipe not found');
        }
        res.render('recipeview', { recipe });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching recipe');
    }
});

app.post('/recipe/:id', upload.single('image'), async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const { title, description, category, ingredients, steps, prepTime, cookTime, servings, difficulty } = req.body;
        const updateData = {
title,
description,
category,
ingredients: Array.isArray(ingredients) ? ingredients : [ingredients],
steps: Array.isArray(steps) ? steps : [steps],
prepTime: prepTime ? parseInt(prepTime) : undefined,
cookTime: cookTime ? parseInt(cookTime) : undefined,
servings: servings ? parseInt(servings) : 1,
difficulty
        };
        if (req.file) {
            updateData.imageUrl = `/uploads/${req.file.filename}`;
        }
        await Recipe.findByIdAndUpdate(req.params.id, updateData);
        res.redirect(`/recipe/${req.params.id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating recipe');
    }
});

// Change the view route to GET /recipes/:id
app.get('/recipes/:id', async (req, res) => {
    try {
const Recipe = mongoose.model('Recipe');
const recipe = await Recipe.findById(req.params.id).populate('category');
if (!recipe) {
    return res.status(404).send('Recipe not found');
}
res.render('viewRecipe', { recipe });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching recipe');
    }
});

// Change the edit route to GET /recipes/:id/edit
app.get('/recipes/:id/edit', async (req, res) => {
    try {
const Recipe = mongoose.model('Recipe');
const Category = mongoose.model('Category');
const recipe = await Recipe.findById(req.params.id).populate('category');
const categories = await Category.find();
if (!recipe) {
    return res.status(404).send('Recipe not found');
}
        res.render('editRecipe', { recipe, categories });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching recipe for edit');
    }
});

// Change the update route to POST /recipes/:id/update
app.post('/recipes/:id/update', upload.single('image'), async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const { title, description, category, ingredients, steps, prepTime, cookTime, servings, difficulty } = req.body;
        const updateData = {
title,
description,
category,
ingredients: Array.isArray(ingredients) ? ingredients : [ingredients],
steps: Array.isArray(steps) ? steps : [steps],
prepTime: prepTime ? parseInt(prepTime) : undefined,
cookTime: cookTime ? parseInt(cookTime) : undefined,
servings: servings ? parseInt(servings) : 1,
difficulty
        };
        if (req.file) {
            updateData.imageUrl = `/uploads/${req.file.filename}`;
        }
        await Recipe.findByIdAndUpdate(req.params.id, updateData);
        res.redirect(`/recipes/${req.params.id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating recipe');
    }
});

// Add delete route
app.post('/recipes/:id/delete', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        await Recipe.findByIdAndDelete(req.params.id);
        res.redirect('/home');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error deleting recipe');
    }
});

// Add these routes before app.listen
app.post('/recipes/:id/favorite', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const recipe = await Recipe.findById(req.params.id);
        if (!recipe) {
            return res.status(404).send('Recipe not found');
        }
        recipe.isFavorite = !recipe.isFavorite;
        await recipe.save();
        res.redirect('back');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
});

app.post('/recipes/:id/rate', async (req, res) => {
    try {
const Recipe = mongoose.model('Recipe');
const { rating } = req.body;
const recipe = await Recipe.findById(req.params.id);
if (!recipe) {
    return res.status(404).send('Recipe not found');
}
const newRating = parseInt(rating);
const totalRating = recipe.rating * recipe.ratingCount + newRating;
recipe.ratingCount += 1;
recipe.rating = totalRating / recipe.ratingCount;
await recipe.save();
res.redirect('back');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
});

// ...existing code...

// Replace the existing app.post('/recipes', ...) with this validated version
app.post('/recipes', upload.single('image'), async (req, res) => {
    const errors = [];
    const { title, description, category, ingredients, steps, prepTime, cookTime, servings, difficulty } = req.body;

    if (!title || title.trim() === '') errors.push('Title is required');
    if (!description || description.trim() === '') errors.push('Description is required');
    if (!category) errors.push('Category is required');
    const ingArray = Array.isArray(ingredients) ? ingredients.filter(i => i && i.trim()) : (ingredients && ingredients.trim() ? [ingredients] : []);
    if (ingArray.length === 0) errors.push('At least one ingredient is required');
    const stepArray = Array.isArray(steps) ? steps.filter(s => s && s.trim()) : (steps && steps.trim() ? [steps] : []);
    if (stepArray.length === 0) errors.push('At least one step is required');
    if (!req.file) errors.push('Recipe image is required');
    const prep = parseInt(prepTime);
    if (isNaN(prep) || prep <= 0) errors.push('Prep time must be a positive number');
    const cook = parseInt(cookTime);
    if (isNaN(cook) || cook <= 0) errors.push('Cook time must be a positive number');
    const serv = parseInt(servings);
    if (isNaN(serv) || serv <= 0) errors.push('Servings must be a positive number');

    if (errors.length > 0) {
        const Category = mongoose.model('Category');
        const categories = await Category.find();
        return res.render('addRecipe', { categories, errors, formData: req.body });
    }

    try {
        const Recipe = mongoose.model('Recipe');
        const newRecipe = new Recipe({
            title: title.trim(),
            description: description.trim(),
            category,
            ingredients: ingArray,
            steps: stepArray,
            prepTime: prep,
            cookTime: cook,
            servings: serv,
            difficulty,
            imageUrl: `/uploads/${req.file.filename}`
        });
        await newRecipe.save();
        res.redirect('/home');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error adding recipe');
    }
});


app.post('/recipes/:id/update', upload.single('image'), async (req, res) => {
    const errors = [];
    const { title, description, category, ingredients, steps, prepTime, cookTime, servings, difficulty } = req.body;

    if (!title || title.trim() === '') errors.push('Title is required');
    if (!description || description.trim() === '') errors.push('Description is required');
    if (!category) errors.push('Category is required');
    const ingArray = Array.isArray(ingredients) ? ingredients.filter(i => i && i.trim()) : (ingredients && ingredients.trim() ? [ingredients] : []);
    if (ingArray.length === 0) errors.push('At least one ingredient is required');
    const stepArray = Array.isArray(steps) ? steps.filter(s => s && s.trim()) : (steps && steps.trim() ? [steps] : []);
    if (stepArray.length === 0) errors.push('At least one step is required');
    const prep = parseInt(prepTime);
    if (isNaN(prep) || prep <= 0) errors.push('Prep time must be a positive number');
    const cook = parseInt(cookTime);
    if (isNaN(cook) || cook <= 0) errors.push('Cook time must be a positive number');
    const serv = parseInt(servings);
    if (isNaN(serv) || serv <= 0) errors.push('Servings must be a positive number');

    if (errors.length > 0) {
        const Recipe = mongoose.model('Recipe');
        const Category = mongoose.model('Category');
        const recipe = await Recipe.findById(req.params.id);
        const categories = await Category.find();
        return res.render('editRecipe', { recipe, categories, errors, formData: req.body });
    }

    try {
        const Recipe = mongoose.model('Recipe');
        const updateData = {
            title: title.trim(),
            description: description.trim(),
            category,
            ingredients: ingArray,
            steps: stepArray,
            prepTime: prep,
            cookTime: cook,
            servings: serv,
            difficulty
        };
        if (req.file) {
            updateData.imageUrl = `/uploads/${req.file.filename}`;
        }
        await Recipe.findByIdAndUpdate(req.params.id, updateData);
        res.redirect(`/recipes/${req.params.id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating recipe');
    }
});


app.post('/recipes/:id/favorite', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const recipe = await Recipe.findById(req.params.id);
        if (!recipe) {
            return res.status(404).json({ error: 'Recipe not found' });
        }
        recipe.isFavorite = !recipe.isFavorite;
        await recipe.save();
        res.json({ isFavorite: recipe.isFavorite });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});


app.get('/recipes/stats', async (req, res) => {
    try {
        const Recipe = mongoose.model('Recipe');
        const Category = mongoose.model('Category');

        const recipes = await Recipe.find().populate('category');
        const categories = await Category.find();

        const totalRecipes = recipes.length;
        const usedCategories = new Set(recipes.map(r => r.category?._id.toString())).size;
        const avgPrep = recipes.length ? recipes.reduce((s, r) => s + (r.prepTime || 0), 0) / recipes.length : 0;
        const avgCook = recipes.length ? recipes.reduce((s, r) => s + (r.cookTime || 0), 0) / recipes.length : 0;

        const categoryCounts = {};
        recipes.forEach(r => {
            const catName = r.category?.name || 'Uncategorized';
            categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
        });

        const difficultyCounts = { Easy: 0, Medium: 0, Hard: 0 };
        recipes.forEach(r => {
            difficultyCounts[r.difficulty] = (difficultyCounts[r.difficulty] || 0) + 1;
        });

        const topRated = recipes.sort((a, b) => b.rating - a.rating).slice(0, 5);
        const newest = recipes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

        res.render('stats', {
            totalRecipes,
            usedCategories,
            avgPrep: Math.round(avgPrep),
            avgCook: Math.round(avgCook),
            categoryCounts,
            difficultyCounts,
            topRated,
            newest
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching stats');
    }
});


app.use((req, res) => {
    res.status(404).send('<h1>404 - Page Not Found</h1><a href="/home">Go Home</a>');
});


app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
export default app;
