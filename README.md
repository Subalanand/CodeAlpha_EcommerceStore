NOVA — Full Stack E-Commerce Store
License Node.js Express.js MongoDB

NOVA is a modern, full-stack e-commerce web application built as Task 1 for the CodeAlpha Full Stack Development Internship. It features a clean editorial storefront, live search and category filtering, dynamic shopping cart management, JWT-based user authentication, and full order processing backed by MongoDB.

✨ Features

Editorial Storefront & Product Catalog: Browse curated products with clean responsive cards, pricing, and descriptions.

Category Filtering & Live Search: Filter products across multiple categories and search items in real time.

Product Details View: Inspect detailed product specifications, categories, and high-resolution imagery.

Dynamic Shopping Cart: Add or remove items, adjust quantities, persist cart state in localStorage, and view live subtotal calculations.

User Authentication: Secure user registration and login using bcryptjs password hashing and JSON Web Tokens (JWT).

Order Processing & History: Authenticated users can enter shipping details, place orders, and view past orders in the My Orders dashboard.

Auto-Seeding Database: Automatically populates sample products on initial startup if the MongoDB collection is empty.

🛠️ Tech Stack
Frontend: HTML5, CSS3, Vanilla JavaScript (ES6+)
Backend: Node.js, Express.js
Database: MongoDB & Mongoose ODM
Authentication & Security: JSON Web Tokens (jsonwebtoken), bcryptjs, dotenv, cors

📂 Project Structure

CodeAlpha_EcommerceStore/

├── models/

│   ├── User.js          # Mongoose schema for registered users

│   ├── Product.js       # Mongoose schema for store products

│   └── Order.js         # Mongoose schema for customer orders

├── public/

│   ├── index.html       # Main storefront UI & modals

│   ├── style.css        # Responsive editorial styling

│   └── app.js           # Client-side state, cart logic & API integration

├── .env                 # Environment variables (not tracked in Git)

├── .gitignore           # Ignored files and folders

├── package.json         # Project dependencies and scripts

└── server.js            # Express server, middleware & REST API routes

🚀 Step-by-Step Installation & Setup
1. Prerequisites
Make sure you have the following installed on your machine:

Node.js (v16 or higher)
MongoDB (Local MongoDB Community Server or a MongoDB Atlas cluster URI)
Git
2. Clone the Repository
git clone https://github.com/Subalanand/CodeAlpha_EcommerceStore.git
cd CodeAlpha_EcommerceStore
3. Install Dependencies
npm install
4. Configure Environment Variables
Create a .env file in the root directory and add the following configuration:

PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/codealpha_ecommerce
JWT_SECRET=your_super_secret_jwt_key
5. Start the Server
node server.js
You should see:

Server running at http://localhost:5000
MongoDB Connected
6. Open in Browser
Visit http://localhost:5000 in your browser to explore the storefront, register an account, add items to your cart, and place an order.

🔌 API Endpoints
Method	Endpoint	Description	Access
POST	/api/auth/register	Register a new user account	Public
POST	/api/auth/login	Authenticate user & return JWT	Public
GET	/api/products	Fetch all available products	Public
POST	/api/orders	Create a new order from cart items	Protected (JWT)
GET	/api/orders	Retrieve logged-in user's order history	Protected (JWT)
👨‍💻 Author
Subal Anand
Full Stack Development Intern @ CodeAlpha

GitHub: @Subalanand
📄 License
This project is open-source and available under the MIT L
