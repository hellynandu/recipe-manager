# Recipe Manager

## Description
A comprehensive recipe management web application to organize personal recipes, categorize them, upload images, rate recipes, and generate cooking statistics.

## Features
✅ **Recipe Management**
- Add/Edit/Delete recipes
- Upload recipe images
- Category-based organization
- Favorite recipes
- Rate recipes (1-5 stars)

✅ **Search & Filtering**
- Search by title or ingredients
- Filter by category, difficulty, or max cooking time
- Quick filters for favorites, easy recipes, and quick meals

✅ **Cooking Statistics**
- Total recipes count
- Categories used
- Average preparation and cooking times
- Category breakdown
- Difficulty distribution
- Top-rated recipes
- Newest recipes

✅ **Visual Analytics**
- Recipe counts by category
- Difficulty level distribution
- Top-rated recipe lists
- Recent additions

## Technologies Used
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Template Engine:** EJS
- **File Upload:** Multer
- **Frontend:** HTML, CSS, JavaScript

## Installation & Setup

1. Clone or download the project

2. Install dependencies:
```bash
   npm install
   ── models/
│ ├── category.js # Category data model
│ └── recipe.js # Recipe data model
├── views/
│ ├── home.ejs # Dashboard with recipes list
│ ├── addRecipe.ejs # Add recipe form
│ ├── editRecipe.ejs # Edit recipe form
│ ├── recipeview.ejs # Individual recipe view
│ ├── search.ejs # Search and filter page
│ ├── categories.ejs # Categories list
│ └── statisticRecipe.ejs # Statistics and analytics
├── public/
│ └── css/
│ └── style.css # All styles
├── uploads/
│ └── [image files] # Uploaded recipe images
├── app.js # Main server file
└── package.json # Project dependencies
